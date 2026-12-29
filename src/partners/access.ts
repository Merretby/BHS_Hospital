import type { User } from '../cms/model'
import { addLog, currentUser } from '../admin/core'
import { rawDb as clientsDb } from '../clients/store'
import { today } from '../clients/schema'
import { loadRequests } from '../utils/requests'
import { AUDIT_NAMES, RIGHTS, SUB_KIND_NAMES, type Agreement, type AskFor, type Content, type Db, type Decision, type FileRef, type Notice, type Partner, type Property, type Right, type StayRequest, type Submission, type Talk, type Topic } from './model'
import { approvedNow, changesOf, diffContent, diffPrice, segments } from './rules'
import { auditOf, log, mutate, newest, nextId, notify, nowISO, partnerName, propertyTitle, rawDb, uid, unitOf } from './store'
import { putOnSite, takeOffSite, type SiteChoice } from './site'

/*
 * What the BHS team may read and do with partners. Data is removed here, before any screen receives it, and every
 * action checks the right again. In a browser this is still only a demonstration, not real security.
 */
/** "Approve partner submissions" can be given to someone else than the usual roles. A Content Manager never receives it. */
const extra = (u: User, right: Right) => u.role !== 'content' && u.perms.includes('partnerReview') && (['review', 'history', 'talks'] as Right[]).includes(right)
export function may(right: Right, u = currentUser()) {
  if (!u?.perms.includes('partners')) return false
  if (right === 'review' && !u.perms.includes('partnerReview')) return false
  return (RIGHTS[right] as readonly string[]).includes(u.role) || extra(u, right)
}

/** Contact fields, without the registration number, for those who coordinate stays. */
const REACH = ['fullName', 'email', 'phone', 'language', 'companyName', 'legalName', 'contactPerson', 'businessEmail', 'contactInfo']
const seesTalk = (t: Talk) => may('talks') || (may('bookingTalks') && t.topic === 'booking')
/** The part of the records this person may read. */
export function staffDb(): Omit<Db, 'logins'> {
  const d = rawDb()
  const [all, basic, history] = [may('review'), may('partners'), may('history')]
  return {
    partners: !basic ? [] : all ? d.partners : d.partners.filter((p) => p.status === 'approved' || p.status === 'suspended').map((p) => ({ ...p, reason: undefined, fields: Object.fromEntries(Object.entries(p.fields).filter(([k]) => REACH.includes(k))) })),
    properties: !basic ? [] : all ? d.properties : d.properties.filter((p) => p.live).map((p) => ({ ...p, draft: undefined, reason: undefined })),
    subs: all ? [...d.subs].filter((s) => s.status !== 'draft').sort((a, b) => (b.submittedAt ?? '').localeCompare(a.submittedAt ?? '')) : [],
    prices: basic ? d.prices : [], calendar: basic ? d.calendar : [],
    docs: all ? newest(d.docs) : [], agreements: may('agreements') ? newest(d.agreements) : [],
    requests: may('requests') ? newest(d.requests) : [],
    talks: d.talks.filter(seesTalk), notices: notices(),
    audit: history ? newest(d.audit) : [], notes: may('notes') ? newest(d.notes) : [],
  }
}
const PRIVATE = ['contactName', 'contactPhone', 'contactEmail']
/** For website content: approved texts and photos, without the owner, contacts, prices or dates. */
export const approvedProperties = (): { id: string; status: Property['status']; slug?: string; live: Content }[] => (may('approved') ? rawDb().properties.filter((p) => p.live).map((p) => ({ id: p.id, status: p.status, slug: p.slug, live: { ...p.live!, fields: Object.fromEntries(Object.entries(p.live!.fields).filter(([k]) => !PRIVATE.includes(k))) } })) : [])

/* ---------- notifications ---------- */
function notices(): Notice[] {
  const d = rawDb()
  return newest(d.notices.filter((n) => n.to === 'bhs' && (n.type === 'message' ? d.talks.some((t) => t.id === n.ref && seesTalk(t)) : n.type === 'answered' ? may('requests') : may('review'))))
}
export const isRead = (n: Notice, u = currentUser()) => !!u && n.readBy.includes(u.id)
export const unreadNotices = () => notices().filter((n) => !isRead(n)).length
export const readNotices = (ids?: string[]) => {
  const u = currentUser()
  const list = new Set(notices().filter((n) => (!ids || ids.includes(n.id)) && !isRead(n, u)).map((n) => n.id))
  return !!u && list.size > 0 && mutate((d) => { for (const n of d.notices) if (list.has(n.id)) n.readBy.push(u.id) })
}
export const noticePath = (n: Notice) => `/admin/partners/${n.type === 'message' ? `messages/${n.ref}` : n.type === 'answered' ? `requests/${n.ref}` : `approvals/${n.ref}`}`

/* ---------- actions ---------- */
/** Checks the right, saves, and writes the log of the admin. The history of the partner is written by the change itself. */
function act(right: Right, change: (d: Db, u: User) => { log: keyof typeof AUDIT_NAMES; about: string } | void | false): boolean {
  const u = currentUser()
  if (!u || !may(right, u)) return false
  let line: { log: keyof typeof AUDIT_NAMES; about: string } | void | false
  const ok = mutate((d) => { line = change(d, u); return line === false ? false : undefined })
  if (ok && line!) addLog(AUDIT_NAMES[line.log], 'Partners', line.about)
  return ok
}
const partner = (d: Db, id: string) => d.partners.find((p) => p.id === id)
const property = (d: Db, id?: string) => d.properties.find((p) => p.id === id)
const place = (p?: Property, unitId?: string) => [propertyTitle(p), unitOf(p, unitId)?.name].filter(Boolean).join(', ')
export const subTitle = (d: Pick<Db, 'partners' | 'properties' | 'docs'>, s: Submission) => (s.kind === 'registration' ? partnerName(d.partners.find((p) => p.id === s.partnerId)) : s.kind === 'document' ? (d.docs.find((x) => x.id === s.proposed.docId)?.file.name ?? '') : s.proposed.content?.fields.name ?? place(d.properties.find((p) => p.id === s.propertyId), s.unitId))

/** A request for changes also opens the discussion about it, so the partner can answer in the same place. */
function ask(d: Db, u: User, s: Submission, title: string, text: string) {
  const at = nowISO()
  let t = d.talks.find((x) => x.subId === s.id)
  if (!t) {
    const topic: Topic = s.kind === 'registration' ? 'registration' : s.kind === 'document' ? 'documents' : s.kind === 'change' || s.kind === 'property' ? 'property' : s.kind
    t = { id: uid('T'), partnerId: s.partnerId, topic, title, propertyId: s.propertyId, subId: s.id, status: 'open', owner: u.id, messages: [], readPartner: '', readBhs: at }
    d.talks.push(t)
  }
  t.status = 'open'
  t.messages.push({ id: uid('M'), bhs: true, by: u.name, at, text, files: [], ask: true })
}
/** The decision on any submission. Only an approval changes what is active. */
export function decide(id: string, what: Decision, text: string): boolean {
  let site: Property | undefined
  const ok = act('review', (d, u) => {
    const s = d.subs.find((x) => x.id === id)
    const who = s && partner(d, s.partnerId)
    if (!s || !who || s.status !== 'pending' || (what !== 'approved' && !text.trim())) return false
    if (what === 'approved' && ['property', 'change', 'price', 'availability'].includes(s.kind) && who.status !== 'approved') return false
    const p = property(d, s.propertyId)
    const title = subTitle(d, s)
    const at = nowISO()
    const base = approvedNow(d, s, today())
    let changes = s.kind === 'change' || s.kind === 'property' ? changesOf(diffContent(base?.content, s.proposed.content!)) : s.kind === 'price' ? changesOf(diffPrice(base?.price, s.proposed.price!)) : undefined
    if (s.kind === 'availability') {
      s.segments = segments(d.calendar, s.unitId!, s.proposed.ranges!)
      changes = s.segments.slice(0, 20).map((x) => ({ label: `${x.from} – ${x.to}`, before: x.before === undefined ? '' : String(x.before), after: String(x.after) }))
    }
    s.before = base
    s.status = what
    s.steps.push({ at, by: u.name, bhs: true, action: what, text: text.trim() })
    if (s.kind === 'registration') { who.status = what === 'changes' ? 'info' : what; who.reason = what === 'approved' ? undefined : text.trim() }
    if (s.kind === 'property' && p) {
      p.status = what
      p.reason = what === 'approved' ? undefined : text.trim()
      if (what === 'approved') { p.live = s.proposed.content; p.draft = undefined }
    }
    if (s.kind === 'change' && p && what === 'approved') { p.live = s.proposed.content; p.draft = undefined; if (p.status === 'published') site = p }
    if (s.kind === 'price' && what === 'approved') d.prices.push({ propertyId: s.propertyId!, unitId: s.unitId!, price: s.proposed.price!, from: s.proposed.from! < today() ? today() : s.proposed.from!, at, subId: s.id })
    if (s.kind === 'availability' && what === 'approved') d.calendar.push(...s.proposed.ranges!.map((r) => ({ ...r, unitId: s.unitId!, at, subId: s.id })))
    const type = auditOf(s.kind, what === 'approved' ? 'Approved' : what === 'rejected' ? 'Rejected' : 'Changes')
    log(d, { partnerId: s.partnerId, propertyId: s.propertyId, type, by: u.name, bhs: true, detail: [unitOf(p, s.unitId)?.name, text.trim()].filter(Boolean).join('. '), changes })
    notify(d, { to: 'partner', partnerId: s.partnerId, type: what, kind: s.kind, about: title, ref: s.id })
    // The team member who decides has seen the item
    for (const n of d.notices) if (n.to === 'bhs' && n.ref === s.id && !n.readBy.includes(u.id)) n.readBy.push(u.id)
    if (what === 'changes') ask(d, u, s, title, text.trim())
    return { log: type, about: title }
  })
  if (ok && site) putOnSite(site)
  return ok
}
export const setPartner = (id: string, to: 'suspended' | 'approved' | 'pending', reason: string, offline = false): boolean => {
  const slugs: string[] = []
  const ok = act(to === 'pending' ? 'review' : 'suspend', (d, u) => {
    const p = partner(d, id)
    if (!p || (to === 'suspended' && (p.status !== 'approved' || !reason.trim())) || (to === 'approved' && p.status !== 'suspended') || (to === 'pending' && p.status !== 'rejected')) return false
    p.status = to
    p.reason = to === 'suspended' ? reason.trim() : undefined
    const type = to === 'suspended' ? 'partnerSuspended' : to === 'approved' ? 'partnerReactivated' : 'partnerReopened'
    if (to === 'pending') { const s = d.subs.find((x) => x.partnerId === id && x.kind === 'registration'); if (s) s.status = 'pending' }
    log(d, { partnerId: id, type, by: u.name, bhs: true, detail: reason.trim() })
    if (to !== 'pending') notify(d, { to: 'partner', partnerId: id, type: to === 'suspended' ? 'suspended' : 'reactivated', about: partnerName(p), ref: id })
    if (offline) for (const x of d.properties) if (x.partnerId === id && x.status === 'published') { x.status = 'unpublished'; if (x.slug) slugs.push(x.slug); log(d, { partnerId: id, propertyId: x.id, type: 'propertyUnpublished', by: u.name, bhs: true }) }
    return { log: type, about: partnerName(p) }
  })
  if (ok) slugs.forEach(takeOffSite)
  return ok
}
export function publishProperty(id: string, choice: SiteChoice): boolean {
  const p = rawDb().properties.find((x) => x.id === id)
  if (!may('review') || !p?.live || (p.status !== 'approved' && p.status !== 'unpublished') || rawDb().partners.find((x) => x.id === p.partnerId)?.status !== 'approved') return false
  const slug = putOnSite(p, choice)
  return !!slug && move(id, 'published', '', slug)
}
/** unpublished: leaves the website. suspended: also closed to prices, dates and requests. approved: suspension lifted. */
export function move(id: string, to: 'published' | 'unpublished' | 'suspended' | 'approved', reason: string, slug?: string): boolean {
  let old: string | undefined
  const ok = act('review', (d, u) => {
    const p = property(d, id)
    if (!p?.live || (to === 'published' && !slug) || (to === 'suspended' && !reason.trim()) || (to === 'approved' && p.status !== 'suspended') || (to === 'unpublished' && p.status !== 'published')) return false
    old = p.slug
    p.status = to
    p.reason = to === 'suspended' ? reason.trim() : undefined
    if (slug) p.slug = slug
    const type = ({ published: 'propertyPublished', unpublished: 'propertyUnpublished', suspended: 'propertySuspended', approved: 'propertyRestored' } as const)[to]
    log(d, { partnerId: p.partnerId, propertyId: id, type, by: u.name, bhs: true, detail: reason.trim() })
    notify(d, { to: 'partner', partnerId: p.partnerId, type: ({ published: 'published', unpublished: 'unpublished', suspended: 'suspended', approved: 'reactivated' } as const)[to], kind: 'property', about: p.live.fields.name, ref: id })
    return { log: type, about: p.live.fields.name }
  })
  if (ok && to !== 'published' && to !== 'approved') takeOffSite(old)
  return ok
}
export const addNote = (partnerId: string, text: string, propertyId?: string) => act('notes', (d, u) => {
  if (!text.trim() || !partner(d, partnerId)) return false
  d.notes.unshift({ id: uid('NO'), partnerId, propertyId, text: text.trim(), by: u.name, at: nowISO() })
  log(d, { partnerId, propertyId, type: 'note', by: u.name, bhs: true, inside: true })
  return { log: 'note', about: partnerName(partner(d, partnerId)) }
})
export const saveAgreement = (a: Omit<Agreement, 'id' | 'at'> & { id?: string }) => act('editAgreements', (d, u) => {
  if (!a.title.trim() || !partner(d, a.partnerId)) return false
  const old = d.agreements.find((x) => x.id === a.id)
  const next: Agreement = { ...a, id: old?.id ?? nextId('AG', d.agreements), at: nowISO() }
  if (old) Object.assign(old, next)
  else d.agreements.push(next)
  log(d, { partnerId: a.partnerId, type: 'agreement', by: u.name, bhs: true, detail: a.title, inside: a.status === 'preparing' })
  if (a.status !== 'preparing') notify(d, { to: 'partner', partnerId: a.partnerId, type: 'agreement', about: a.title, ref: next.id })
  return { log: 'agreement', about: partnerName(partner(d, a.partnerId)) }
})

/* ---------- stay requests ---------- */
/** True only when BHS has already confirmed the stay to its client. */
export function clientConfirmed(s: NonNullable<StayRequest['source']>): boolean {
  return s.kind === 'enquiry' ? loadRequests().some((r) => r.reference === s.id && r.status === 'confirmed') : clientsDb().bookings.some((b) => b.requestId === s.id && b.status !== 'cancelled')
}
export function askPartner(a: { propertyId: string; unitId: string; checkIn: string; checkOut: string; guests: number; units: number; needs: string; asks: AskFor[]; text: string; source?: StayRequest['source'] }): string | undefined {
  let id = ''
  const ok = act('coordinate', (d, u) => {
    const p = property(d, a.propertyId)
    const who = p && partner(d, p.partnerId)
    if (!p?.live?.units.some((x) => x.id === a.unitId) || p.status === 'suspended' || who?.status !== 'approved' || !(a.checkIn < a.checkOut) || !a.asks.length) return false
    id = nextId('REQ', d.requests)
    d.requests.push({ ...a, id, partnerId: p.partnerId, at: nowISO(), by: u.name, status: 'asked', answers: [] })
    log(d, { partnerId: p.partnerId, propertyId: p.id, type: 'asked', by: u.name, bhs: true, detail: id })
    notify(d, { to: 'partner', partnerId: p.partnerId, type: 'asked', about: place(p, a.unitId), ref: id })
    return { log: 'asked', about: `${id}, ${partnerName(who)}` }
  })
  return ok ? id : undefined
}
export const closeRequest = (id: string) => act('coordinate', (d, u) => {
  const r = d.requests.find((x) => x.id === id)
  if (!r || r.status === 'closed' || r.status === 'booked') return false
  r.status = 'closed'
  log(d, { partnerId: r.partnerId, propertyId: r.propertyId, type: 'requestClosed', by: u.name, bhs: true, detail: id })
  return { log: 'requestClosed', about: id }
})
/** The partner offered another category: the request now concerns that one. */
export const takeAlternative = (id: string) => act('coordinate', (d, u) => {
  const r = d.requests.find((x) => x.id === id)
  const a = r?.answers.at(-1)
  if (!r || r.status !== 'answered' || a?.kind !== 'alternative' || !a.unitId || !a.propertyId) return false
  r.propertyId = a.propertyId
  r.unitId = a.unitId
  log(d, { partnerId: r.partnerId, propertyId: r.propertyId, type: 'asked', by: u.name, bhs: true, detail: id })
  return { log: 'asked', about: id }
})
export const canConfirm = (r: StayRequest) => { const a = r.answers.at(-1); return r.status === 'answered' && (a?.kind === 'available' || (a?.kind === 'alternative' && a.unitId === r.unitId)) && (!r.source || clientConfirmed(r.source)) }
/** Records that BHS has sent its written confirmation. An enquiry never gets here on its own. */
export const confirmBooking = (id: string, arrival: string) => act('coordinate', (d, u) => {
  const r = d.requests.find((x) => x.id === id)
  if (!r || !canConfirm(r)) return false
  r.status = 'booked'
  r.booking = { id: nextId('PB', d.requests.flatMap((x) => (x.booking ? [x.booking] : []))), at: nowISO(), status: 'confirmed', arrival }
  log(d, { partnerId: r.partnerId, propertyId: r.propertyId, type: 'booked', by: u.name, bhs: true, detail: r.booking.id })
  notify(d, { to: 'partner', partnerId: r.partnerId, type: 'booked', about: `${r.booking.id}, ${place(property(d, r.propertyId), r.unitId)}`, ref: r.id })
  return { log: 'booked', about: r.booking.id }
})
export const cancelBooking = (id: string) => act('coordinate', (d, u) => {
  const r = d.requests.find((x) => x.id === id)
  if (r?.booking?.status !== 'confirmed') return false
  r.booking.status = 'cancelled'
  log(d, { partnerId: r.partnerId, propertyId: r.propertyId, type: 'bookingCancelled', by: u.name, bhs: true, detail: r.booking.id })
  notify(d, { to: 'partner', partnerId: r.partnerId, type: 'bookingCancelled', about: r.booking.id, ref: r.id })
  return { log: 'bookingCancelled', about: r.booking.id }
})

/* ---------- messages ---------- */
export const unreadIn = (t: Talk) => t.messages.filter((m) => !m.bhs && m.at > t.readBhs).length
export const unreadTalks = () => rawDb().talks.filter((t) => seesTalk(t) && unreadIn(t)).length
export function startTalk(a: { partnerId: string; topic: Topic; title: string; text: string; files: FileRef[]; ask?: boolean; propertyId?: string; subId?: string; requestId?: string }): string | undefined {
  const id = uid('T')
  const ok = act('bookingTalks', (d, u) => {
    const p = partner(d, a.partnerId)
    // A Reservations Manager writes to partners about bookings only
    if (!p || (!may('talks', u) && a.topic !== 'booking') || !a.title.trim() || !(a.text.trim() || a.files.length)) return false
    const at = nowISO()
    d.talks.push({ id, partnerId: p.id, topic: a.topic, title: a.title.trim(), propertyId: a.propertyId, subId: a.subId, requestId: a.requestId, status: 'open', owner: u.id, readPartner: '', readBhs: at, messages: [{ id: uid('M'), bhs: true, by: u.name, at, text: a.text.trim(), files: a.files, ask: a.ask }] })
    log(d, { partnerId: p.id, propertyId: a.propertyId, type: 'talkOpened', by: u.name, bhs: true, detail: a.title })
    notify(d, { to: 'partner', partnerId: p.id, type: 'message', topic: a.topic, about: a.title, ref: id })
    return { log: 'talkOpened', about: partnerName(p) }
  })
  return ok ? id : undefined
}
const onTalk = (id: string, right: Right, change: (d: Db, t: Talk, u: User) => { log: keyof typeof AUDIT_NAMES; about: string } | void | false) => act(right, (d, u) => { const t = d.talks.find((x) => x.id === id); return t && seesTalk(t) ? change(d, t, u) : false })
export const replyTalk = (id: string, text: string, files: FileRef[], asks?: boolean) => onTalk(id, 'bookingTalks', (d, t, u) => {
  if (!text.trim() && !files.length) return false
  const at = nowISO()
  t.messages.push({ id: uid('M'), bhs: true, by: u.name, at, text: text.trim(), files, ask: asks })
  t.readBhs = at
  t.status = 'open'
  log(d, { partnerId: t.partnerId, propertyId: t.propertyId, type: 'message', by: u.name, bhs: true, detail: t.title })
  notify(d, { to: 'partner', partnerId: t.partnerId, type: 'message', topic: t.topic, about: t.title, ref: t.id })
})
export const readTalk = (id: string) => onTalk(id, 'bookingTalks', (d, t, u) => {
  if (!unreadIn(t)) return false
  t.readBhs = nowISO()
  for (const n of d.notices) if (n.to === 'bhs' && n.ref === id && !n.readBy.includes(u.id)) n.readBy.push(u.id)
})
export const assignTalk = (id: string, owner: string, name: string) => onTalk(id, 'assign', (d, t, u) => {
  t.owner = owner || undefined
  log(d, { partnerId: t.partnerId, type: 'talkAssigned', by: u.name, bhs: true, inside: true, detail: [t.title, name].filter(Boolean).join(', ') })
})
export const settleTalk = (id: string, status: Talk['status']) => onTalk(id, 'bookingTalks', (d, t, u) => {
  if (t.status === status) return false
  t.status = status
  const type = status === 'resolved' ? 'talkResolved' : 'talkReopened'
  log(d, { partnerId: t.partnerId, type, by: u.name, bhs: true, detail: t.title })
  return { log: type, about: t.title }
})
/** Accounts that can take charge of a conversation. */
export const canOwn = (u: User) => u.active && (u.role === 'super' || u.role === 'property' || u.role === 'reservations')
export const kindName = (s: Submission) => SUB_KIND_NAMES[s.kind]
export type { Partner }
