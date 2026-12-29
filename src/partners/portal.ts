import { contentChanged } from '../cms/signal'
import { fits, makeLogin } from '../clients/logins'
import { today } from '../clients/schema'
import type { Agreement, Answer, Audit, Content, Db, Doc, DocKind, FileRef, Notice, OfficialPrice, OfficialRange, Partner, Price, Property, Range, StayRequest, SubKind, Submission, Talk, Topic } from './model'
import { approvedNow, changesOf, diffContent, diffFields, segments } from './rules'
import { contactFields, fieldsOf } from './schema'
import { auditOf, contentOf, isUsable, log, mutate, newest, nextId, notify, nowISO, partnerName, propertyTitle, rawDb, uid, unitOf } from './store'

/*
 * What a partner may read and do. Records of others, internal notes, and anything about a client are removed here,
 * before a screen receives them, and every action checks the account again. In a browser this is a demonstration, not real security.
 */
const SESSION = 'bhs.partner-session'
/** Read again each time, so a decision or a suspension by BHS applies at once. */
export function currentPartner(): Partner | undefined {
  const id = sessionStorage.getItem(SESSION)
  return id ? rawDb().partners.find((p) => p.id === id) : undefined
}
export function enter(id: string | null) {
  if (id) sessionStorage.setItem(SESSION, id)
  else sessionStorage.removeItem(SESSION)
  contentChanged()
}
/** Samples only: accounts that people create here are never listed. */
export const samplePartners = () => rawDb().partners.filter((p) => !p.own).map((p) => ({ id: p.id, name: partnerName(p), type: p.type, status: p.status }))

export interface PartnerView {
  me: Partner; name: string; properties: Property[]; subs: Submission[]; prices: OfficialPrice[]; calendar: OfficialRange[]; docs: Doc[]; agreements: Agreement[]
  requests: Omit<StayRequest, 'source'>[]; talks: Talk[]; notices: Notice[]; audit: Audit[]
}
export const BHS = 'BHS Hospitality'
export function partnerView(): PartnerView | undefined {
  const me = currentPartner()
  if (!me || me.status === 'suspended') return
  const d = rawDb()
  const mine = <T extends { partnerId: string }>(list: T[]) => list.filter((x) => x.partnerId === me.id)
  const properties = mine(d.properties)
  const units = new Set(properties.flatMap((p) => [...(p.live?.units ?? []), ...(p.draft?.units ?? [])].map((u) => u.id)))
  return {
    me, name: partnerName(me), properties,
    subs: mine(d.subs).map((s) => ({ ...s, steps: s.steps.map((x) => (x.bhs ? { ...x, by: BHS } : x)) })).sort((a, b) => (b.submittedAt ?? b.createdAt).localeCompare(a.submittedAt ?? a.createdAt)),
    prices: d.prices.filter((x) => units.has(x.unitId)), calendar: d.calendar.filter((x) => units.has(x.unitId)),
    docs: newest(mine(d.docs)), agreements: mine(d.agreements).filter((a) => a.status !== 'preparing'),
    // The client file or enquiry behind a request never leaves BHS
    // oxlint-disable-next-line no-unused-vars
    requests: newest(mine(d.requests)).map(({ source: _, ...r }) => ({ ...r, by: BHS })),
    talks: mine(d.talks).map((t) => ({ ...t, owner: undefined, messages: t.messages.map((m) => (m.bhs ? { ...m, by: BHS } : m)) })), notices: newest(mine(d.notices).filter((n) => n.to === 'partner')),
    audit: newest(mine(d.audit).filter((a) => !a.inside)).map((a) => (a.bhs ? { ...a, by: BHS } : a)),
  }
}

/** member: any account that is not suspended. approved: accepted by BHS, the only one that manages accommodation. */
function act(level: 'member' | 'approved', change: (d: Db, me: Partner) => void | false): boolean {
  const me = currentPartner()
  if (!me) return false
  return mutate((d) => {
    const now = d.partners.find((p) => p.id === me.id)
    if (!now || now.status === 'suspended' || (level === 'approved' && now.status !== 'approved')) return false
    return change(d, now)
  })
}
const about = (p: Property | undefined, unitId?: string) => [propertyTitle(p), unitOf(p, unitId)?.name].filter(Boolean).join(', ')
const own = (d: Db, me: Partner, id?: string) => d.properties.find((p) => p.id === id && p.partnerId === me.id)
const mySub = (d: Db, me: Partner, id?: string) => d.subs.find((s) => s.id === id && s.partnerId === me.id)

/* ---------- account ---------- */
const byEmail = (email: string) => rawDb().partners.filter((p) => p.fields.email.toLowerCase() === email.trim().toLowerCase())
export const emailTaken = (email: string, except?: string) => byEmail(email).some((p) => p.id !== except)
export async function signIn(email: string, password: string): Promise<'ok' | 'wrong' | 'demo'> {
  const p = byEmail(email)[0]
  if (p && (await fits(rawDb().logins[p.id], password))) { enter(p.id); return 'ok' }
  return p && !p.own ? 'demo' : 'wrong'
}
export async function register(type: Partner['type'], fields: Record<string, string>, password: string, files: { kind: DocKind; file: FileRef }[]): Promise<'ok' | 'taken' | 'full'> {
  const login = await makeLogin(password)
  if (emailTaken(fields.email)) return 'taken'
  let id = ''
  const ok = mutate((d) => {
    id = nextId('PAR', d.partners)
    const me: Partner = { id, type, status: 'pending', createdAt: nowISO(), fields, own: true }
    d.partners.push(me)
    d.logins[id] = login
    const sub = nextId('S', d.subs)
    d.subs.push({ id: sub, kind: 'registration', partnerId: id, status: 'pending', createdAt: nowISO(), submittedAt: nowISO(), note: '', proposed: { fields }, steps: [{ at: nowISO(), by: fields.fullName, action: 'submitted', text: '' }] })
    log(d, { partnerId: id, type: 'registered', by: fields.fullName })
    notify(d, { to: 'bhs', partnerId: id, type: 'registered', kind: 'registration', about: partnerName(me), ref: sub })
    for (const f of files) putDoc(d, me, f.kind, f.file, true)
  })
  if (ok) enter(id)
  return ok ? 'ok' : 'full'
}
export async function changePassword(old: string, next: string): Promise<'ok' | 'wrong' | 'full'> {
  const me = currentPartner()
  if (!me || !(await fits(rawDb().logins[me.id], old))) return 'wrong'
  const login = await makeLogin(next)
  return act('member', (d, now) => { d.logins[now.id] = login; log(d, { partnerId: now.id, type: 'password', by: now.fields.fullName }) }) ? 'ok' : 'full'
}
/** The legal identity was checked by BHS, so only the contact details can be changed here. */
export const saveProfile = (values: Record<string, string>) => act('member', (d, me) => {
  const keys = contactFields(me.type).map((f) => f.key)
  const next = { ...me.fields, ...Object.fromEntries(Object.entries(values).filter(([k]) => keys.includes(k))) }
  if (d.partners.some((p) => p.id !== me.id && p.fields.email.toLowerCase() === next.email.toLowerCase())) return false
  log(d, { partnerId: me.id, type: 'profile', by: next.fullName, changes: changesOf(diffFields(me.type, me.fields, next)) })
  me.fields = next
})
/** After BHS asked for more: corrected details go back to BHS. */
export const sendAgain = (values: Record<string, string>, note: string) => act('member', (d, me) => {
  if (me.status !== 'info') return false
  const s = d.subs.find((x) => x.partnerId === me.id && x.kind === 'registration')
  if (!s) return false
  const keys = fieldsOf(me.type).map((f) => f.key)
  me.fields = { ...me.fields, ...Object.fromEntries(Object.entries(values).filter(([k]) => keys.includes(k))) }
  me.status = 'pending'
  me.reason = undefined
  s.proposed = { fields: me.fields }
  submit(d, me, s, note, partnerName(me))
})

/* ---------- submissions ---------- */
/** Puts a submission in front of BHS. What is approved stays in force until BHS decides. */
function submit(d: Db, me: Partner, s: Submission, note: string, what: string) {
  const again = s.steps.some((x) => x.action !== 'cancelled' && x.action !== 'submitted')
  s.status = 'pending'
  s.note = note
  s.submittedAt = nowISO()
  s.before = undefined
  s.segments = undefined
  s.steps.push({ at: nowISO(), by: me.fields.fullName, action: s.steps.length ? 'resubmitted' : 'submitted', text: note })
  const base = approvedNow(d, s, today())
  const changes = s.kind === 'change' ? changesOf(diffContent(base?.content, s.proposed.content!)) : undefined
  log(d, { partnerId: me.id, propertyId: s.propertyId, type: s.kind === 'registration' ? 'profile' : auditOf(s.kind, 'Submitted'), by: me.fields.fullName, detail: unitOf(d.properties.find((p) => p.id === s.propertyId), s.unitId)?.name ?? '', changes })
  notify(d, { to: 'bhs', partnerId: me.id, type: again ? 'resubmitted' : 'submitted', kind: s.kind, about: what, ref: s.id })
}
const blank = (d: Db, me: Partner, kind: SubKind, rest: Partial<Submission>): Submission => {
  const s: Submission = { id: nextId('S', d.subs), kind, partnerId: me.id, status: 'draft', createdAt: nowISO(), note: '', proposed: {}, steps: [], ...rest }
  d.subs.push(s)
  return s
}
/** Stops a review. Nothing approved changes. */
export const cancelSub = (id: string) => act('approved', (d, me) => {
  const s = mySub(d, me, id)
  if (!s || s.status !== 'pending' || s.kind === 'registration') return false
  if (s.kind === 'availability') s.segments = segments(d.calendar, s.unitId!, s.proposed.ranges!)
  else s.before = approvedNow(d, s, today())
  s.status = 'cancelled'
  s.steps.push({ at: nowISO(), by: me.fields.fullName, action: 'cancelled', text: '' })
  const p = own(d, me, s.propertyId)
  if (p && s.kind === 'property') p.status = 'draft'
  log(d, { partnerId: me.id, propertyId: s.propertyId, type: 'cancelled', by: me.fields.fullName, detail: s.id })
})

/* ---------- properties ---------- */
const openChange = (subs: Submission[], id: string) => subs.findLast((s) => s.propertyId === id && (s.kind === 'property' || s.kind === 'change'))
/** The partner cannot edit while BHS is reading. */
export const isLocked = (p: Property, subs: Submission[]) => p.status === 'suspended' || openChange(subs, p.id)?.status === 'pending'
export function saveDraft(id: string | undefined, content: Content): string | undefined {
  let made = id
  const ok = act('approved', (d, me) => {
    const p = own(d, me, id)
    if (id && (!p || isLocked(p, d.subs))) return false
    if (p) {
      log(d, { partnerId: me.id, propertyId: p.id, type: 'propertyUpdated', by: me.fields.fullName, changes: changesOf(diffContent(contentOf({ ...p, live: p.draft ?? p.live }), content)) })
      p.draft = content
    } else {
      made = nextId('PRO', d.properties)
      d.properties.push({ id: made, partnerId: me.id, status: 'draft', createdAt: nowISO(), draft: content })
      log(d, { partnerId: me.id, propertyId: made, type: 'propertyCreated', by: me.fields.fullName })
    }
  })
  return ok ? made : undefined
}
export const submitProperty = (id: string, note: string) => act('approved', (d, me) => {
  const p = own(d, me, id)
  if (!p?.draft || isLocked(p, d.subs)) return false
  const kind = p.live ? 'change' : 'property'
  // A returned submission keeps its history. After a decision a new one starts.
  const last = openChange(d.subs, id)
  const s = last && last.kind === kind && last.status !== 'approved' ? last : blank(d, me, kind, { propertyId: id })
  s.proposed = { content: p.draft }
  if (kind === 'property') { p.status = 'pending'; p.reason = undefined }
  submit(d, me, s, note, p.draft.fields.name)
})
/** Throws away what was not approved. A property that was never approved disappears. */
export const dropDraft = (id: string) => act('approved', (d, me) => {
  const p = own(d, me, id)
  if (!p?.draft || isLocked(p, d.subs)) return false
  log(d, { partnerId: me.id, propertyId: id, type: 'propertyDeleted', by: me.fields.fullName, detail: p.draft.fields.name })
  if (p.live) p.draft = undefined
  else d.properties = d.properties.filter((x) => x !== p)
})

/* ---------- prices and availability ---------- */
export type SendResult = 'ok' | 'waiting' | 'refused'
function send(kind: 'price' | 'availability', a: { id?: string; propertyId: string; unitId: string; note: string; proposed: Submission['proposed'] }, now: boolean): SendResult {
  let result: SendResult = 'refused'
  const ok = act('approved', (d, me) => {
    const p = own(d, me, a.propertyId)
    if (!p || !isUsable(p) || !p.live!.units.some((u) => u.id === a.unitId)) return false
    const old = mySub(d, me, a.id)
    if (a.id && (!old || old.kind !== kind || old.unitId !== a.unitId || !['draft', 'changes', 'rejected', 'cancelled'].includes(old.status))) return false
    if (now && d.subs.some((s) => s.kind === kind && s.unitId === a.unitId && s.status === 'pending')) { result = 'waiting'; return false }
    const s = old ?? blank(d, me, kind, { propertyId: p.id, unitId: a.unitId })
    s.proposed = a.proposed
    s.note = a.note
    if (now) submit(d, me, s, a.note, about(p, a.unitId))
  })
  return ok ? 'ok' : result
}
export const sendPrice = (a: { id?: string; propertyId: string; unitId: string; note: string; price: Price; from: string }, now: boolean) => send('price', { ...a, proposed: { price: a.price, from: a.from } }, now)
export const sendRanges = (a: { id?: string; propertyId: string; unitId: string; note: string; ranges: Range[] }, now: boolean) => send('availability', { ...a, proposed: { ranges: a.ranges } }, now)
export const dropSub = (id: string) => act('approved', (d, me) => {
  const s = mySub(d, me, id)
  if (s?.status !== 'draft') return false
  d.subs = d.subs.filter((x) => x !== s)
})

/* ---------- documents ---------- */
function putDoc(d: Db, me: Partner, kind: DocKind, file: FileRef, quiet?: boolean) {
  const id = uid('DOC')
  const s = blank(d, me, 'document', { proposed: { docId: id } })
  d.docs.push({ id, partnerId: me.id, kind, file, at: nowISO(), subId: s.id })
  s.status = 'pending'
  s.submittedAt = nowISO()
  s.steps.push({ at: nowISO(), by: me.fields.fullName, action: 'submitted', text: '' })
  log(d, { partnerId: me.id, type: 'documentSubmitted', by: me.fields.fullName, detail: file.name })
  // The registration already told BHS
  if (!quiet) notify(d, { to: 'bhs', partnerId: me.id, type: 'submitted', kind: 'document', about: file.name, ref: s.id })
}
export const addDoc = (kind: DocKind, file: FileRef) => act('member', (d, me) => putDoc(d, me, kind, file))

/* ---------- stay requests ---------- */
export const answer = (id: string, a: Pick<Answer, 'kind' | 'text' | 'price' | 'propertyId' | 'unitId'>) => act('approved', (d, me) => {
  const r = d.requests.find((x) => x.id === id && x.partnerId === me.id)
  if (!r || (r.status !== 'asked' && r.status !== 'answered')) return false
  if (a.kind === 'alternative' && !(own(d, me, a.propertyId)?.live?.units.some((u) => u.id === a.unitId))) return false
  r.answers.push({ ...a, at: nowISO(), by: me.fields.fullName })
  r.status = 'answered'
  log(d, { partnerId: me.id, propertyId: r.propertyId, type: 'answered', by: me.fields.fullName, detail: r.id })
  notify(d, { to: 'bhs', partnerId: me.id, type: 'answered', about: r.id, ref: r.id })
})

/* ---------- messages: only ever with BHS ---------- */
export function openTalk(a: { topic: Topic; title: string; text: string; files: FileRef[]; propertyId?: string; subId?: string; requestId?: string }): string | undefined {
  const id = uid('T')
  const ok = act('member', (d, me) => {
    if ((a.subId && !mySub(d, me, a.subId)) || (a.propertyId && !own(d, me, a.propertyId)) || (a.requestId && !d.requests.some((r) => r.id === a.requestId && r.partnerId === me.id))) return false
    const at = nowISO()
    d.talks.push({ id, partnerId: me.id, topic: a.topic, title: a.title, propertyId: a.propertyId, subId: a.subId, requestId: a.requestId, status: 'open', readPartner: at, readBhs: '', messages: [{ id: uid('M'), by: me.fields.fullName, at, text: a.text, files: a.files }] })
    log(d, { partnerId: me.id, propertyId: a.propertyId, type: 'talkOpened', by: me.fields.fullName, detail: a.title })
    notify(d, { to: 'bhs', partnerId: me.id, type: 'message', topic: a.topic, about: a.title, ref: id })
  })
  return ok ? id : undefined
}
export const reply = (id: string, text: string, files: FileRef[]) => act('member', (d, me) => {
  const t = d.talks.find((x) => x.id === id && x.partnerId === me.id)
  if (!t) return false
  const at = nowISO()
  t.messages.push({ id: uid('M'), by: me.fields.fullName, at, text, files })
  t.readPartner = at
  t.status = 'open'
  log(d, { partnerId: me.id, propertyId: t.propertyId, type: 'message', by: me.fields.fullName, detail: t.title })
  notify(d, { to: 'bhs', partnerId: me.id, type: 'message', topic: t.topic, about: t.title, ref: t.id })
})
export const unreadIn = (t: Talk) => t.messages.filter((m) => m.bhs && m.at > t.readPartner).length
export const readTalk = (id: string) => act('member', (d, me) => {
  const t = d.talks.find((x) => x.id === id && x.partnerId === me.id)
  if (!t || !unreadIn(t)) return false
  t.readPartner = nowISO()
  for (const n of d.notices) if (n.to === 'partner' && n.ref === id && !n.readBy.includes(me.id)) n.readBy.push(me.id)
})
export const readNotices = (ids: string[]) => act('member', (d, me) => {
  const open = d.notices.filter((n) => n.to === 'partner' && n.partnerId === me.id && ids.includes(n.id) && !n.readBy.includes(me.id))
  if (!open.length) return false
  for (const n of open) n.readBy.push(me.id)
})
