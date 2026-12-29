import { contentChanged } from '../cms/signal'
import { resetFiles } from './files'
import { channel, PARTNERS_KEY } from './live'
import type { Audit, AuditType, Db, Notice, Partner, Property, SubKind } from './model'
import { seedDb } from './seed'

/** Demo only: this browser's storage stands in for the database. The partner portal and the admin read the same records. */
const parse = (raw: string | null): Db | undefined => {
  try {
    const d = JSON.parse(raw ?? 'null') as Db | null
    return d && Array.isArray(d.partners) && Array.isArray(d.subs) && Array.isArray(d.talks) ? d : undefined
  } catch {
    return undefined
  }
}
const stored = () => { try { return localStorage.getItem(PARTNERS_KEY) } catch { return null } }
let last = stored()
let db = parse(last) ?? seedDb()
channel.listen((raw) => { last = raw; db = parse(raw) ?? seedDb(); contentChanged() })

/** Unfiltered records. Only portal.ts and access.ts may read them: screens receive a filtered view. */
export const rawDb = () => db
/** False when the change is refused, by a rule or by the browser's storage. Nothing is changed then. */
export function mutate(change: (d: Db) => void | false): boolean {
  // Another tab may have written just now
  const now = stored()
  if (now !== last) { last = now; db = parse(now) ?? db }
  const next = structuredClone(db)
  if (change(next) === false) return false
  next.audit = next.audit.slice(0, 1500)
  next.notices = next.notices.slice(0, 400)
  const raw = JSON.stringify(next)
  if (!channel.send(raw)) return false
  last = raw
  db = next
  contentChanged()
  return true
}
export function resetPartners() {
  try { localStorage.removeItem(PARTNERS_KEY) } catch { /* storage unavailable */ }
  resetFiles()
  last = null
  db = seedDb()
}

export const uid = (prefix: string) => `${prefix}-${Math.random().toString(36).slice(2, 10)}`
export const nextId = (prefix: string, list: { id: string }[]) => `${prefix}-${Math.max(1000, ...list.map((x) => parseInt(x.id.split('-')[1], 10) || 0)) + 1}`
export const nowISO = () => new Date().toISOString()
export const newest = <T extends { at: string }>(list: T[]) => [...list].sort((a, b) => b.at.localeCompare(a.at))
export const partnerName = (p?: Partner) => (p ? p.fields.companyName || p.fields.legalName || p.fields.fullName : '')
export const contentOf = (p?: Property) => p?.live ?? p?.draft
export const propertyTitle = (p?: Property) => contentOf(p)?.fields.name ?? ''
/** An approved category, or one that is still being written. */
export const unitOf = (p: Property | undefined, id?: string) => p?.live?.units.find((u) => u.id === id) ?? p?.draft?.units.find((u) => u.id === id)
/** A property can take prices, dates and requests once BHS has approved it. */
export const isUsable = (p: Property) => !!p.live && p.status !== 'suspended'

export function log(d: Db, a: Pick<Audit, 'partnerId' | 'type' | 'by'> & Partial<Audit>) {
  d.audit.unshift({ id: uid('A'), at: nowISO(), detail: '', ...a })
}
export function notify(d: Db, n: Pick<Notice, 'to' | 'partnerId' | 'type' | 'about' | 'ref'> & Partial<Notice>) {
  d.notices.unshift({ id: uid('N'), at: nowISO(), readBy: [], ...n })
}
/** Names of the history entries of each kind of submission. */
export const auditOf = (kind: SubKind, what: 'Submitted' | 'Approved' | 'Rejected' | 'Changes'): AuditType =>
  (kind === 'registration' ? ({ Submitted: 'registered', Approved: 'partnerApproved', Rejected: 'partnerRejected', Changes: 'partnerInfo' } as const)[what] : (`${kind}${what}` as AuditType))
