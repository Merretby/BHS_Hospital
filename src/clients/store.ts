import { contentChanged } from '../cms/signal'
import { isOrg, type Quote, type Request, type Category, type Client, type Db, type EventType, type Person, type View } from './model'
import { fullName } from './schema'
import { seedDb } from './seed'

/** Demo only: this browser's storage stands in for the database. The admin and the client portal read the same records. */
export const CLIENTS_KEY = 'bhs.clients'
function read(): Db {
  try {
    const raw = JSON.parse(localStorage.getItem(CLIENTS_KEY) ?? 'null') as Db | null
    if (raw && Array.isArray(raw.clients) && Array.isArray(raw.events)) {
      // Requests saved before "quote prepared" and "accepted by the client" had a status of their own
      for (const r of raw.requests) { const q = raw.quotes.filter((x) => x.requestId === r.id).at(-1); if (q && (q.status === 'draft' || q.status === 'accepted')) followQuote(r, q) }
      return raw
    }
  } catch {
    /* unreadable: start again from the samples */
  }
  return seedDb()
}
let db = read()
window.addEventListener('storage', (e) => { if (e.key === CLIENTS_KEY || e.key === null) { db = read(); contentChanged() } })

/** Unfiltered records. Only access.ts and portal.ts may read them: screens receive a View. */
export const rawDb = () => db
/** False when the browser refuses to store the change. Nothing is changed then. */
export function mutate(change: (d: Db) => void): boolean {
  const next = structuredClone(db)
  change(next)
  // A removed account takes its password with it, because its number can be used again
  for (const id of Object.keys(next.logins ?? {})) if (![...next.members, ...next.clients].some((x) => x.id === id)) delete next.logins![id]
  try {
    localStorage.setItem(CLIENTS_KEY, JSON.stringify(next))
  } catch {
    return false
  }
  db = next
  contentChanged()
  return true
}
export function resetClients() {
  localStorage.removeItem(CLIENTS_KEY)
  db = seedDb()
}

export const nextId = (prefix: string, list: { id: string }[]) => `${prefix}-${Math.max(1000, ...list.map((x) => parseInt(x.id.split('-')[1], 10) || 0)) + 1}`
export const nameOf = (c: Client) => c.fields.orgName ?? fullName({ firstName: c.fields.firstName ?? '', lastName: c.fields.lastName ?? '' })
export const mainOf = (d: Db, c: Client): Person | undefined => {
  const m = d.members.find((x) => x.id === c.mainId)
  if (m) return { firstName: m.firstName, lastName: m.lastName, email: m.email, phone: m.phone, jobTitle: m.jobTitle, department: m.department }
  const f = c.fields
  return f.orgName === undefined ? { firstName: f.firstName ?? '', lastName: f.lastName ?? '', email: f.email ?? '', phone: f.phone ?? '', jobTitle: '', department: '' } : undefined
}
/** The request follows its quote. A booking, or a cancelled request, is never changed by a quote. */
export function followQuote(r: Request, q: Quote) {
  if (r.status === 'confirmed' || r.status === 'cancelled') return
  r.status = ({ draft: 'prepared', sent: 'quote', accepted: 'accepted', declined: 'review', expired: 'review' } as const)[q.status]
}
/** Adds a client with its first person: the organisation's administrator, or the private client as traveller. */
export function newClient(d: Db, category: Category, v: Record<string, string>) {
  const org = isOrg(category)
  const id = nextId('CLI', d.clients)
  const mid = nextId('M', d.members)
  const p: Person = { firstName: v.firstName, lastName: v.lastName, email: v.email, phone: v.phone, jobTitle: v.jobTitle ?? '', department: '' }
  const client: Client = { id, category, status: 'active', own: true, createdAt: new Date().toISOString(), fields: org ? { orgName: v.orgName, orgType: v.orgType, country: v.country, language: v.language, contactWay: v.contactWay } : v, mainId: org ? mid : undefined }
  d.clients.push(client)
  if (org) d.members.push({ id: mid, clientId: id, role: 'admin', status: 'active', ...p })
  else d.travellers.push({ id: nextId('V', d.travellers), clientId: id, self: true, relation: '', ...p })
  return { client }
}
export const addEvent = (d: Db, clientId: string, type: EventType, by: string, detail = '') => void d.events.push({ id: `H-${Date.now()}-${d.events.length}`, clientId, type, detail, by, at: new Date().toISOString() })

/** One person, one set of details: member, traveller and private client stay in step. */
export function syncPerson(d: Db, from: { member?: string; traveller?: string; client?: string }, p: Partial<Person>) {
  const t = d.travellers.find((x) => (from.traveller ? x.id === from.traveller : from.member ? x.memberId === from.member : x.self && x.clientId === from.client))
  if (t) Object.assign(t, p)
  const m = d.members.find((x) => x.id === (from.member ?? t?.memberId))
  if (m) Object.assign(m, p)
  const c = t?.self ? d.clients.find((x) => x.id === t.clientId) : undefined
  if (c) for (const k of ['firstName', 'lastName', 'email', 'phone'] as const) if (p[k] !== undefined) c.fields[k] = p[k]
}
/** Saves form values to the place they belong to. */
export function putFields(d: Db, c: Client, values: Record<string, string>, contact: boolean) {
  const { firstName, lastName, email, phone, jobTitle, ...rest } = values
  const p = Object.fromEntries(Object.entries({ firstName, lastName, email, phone, jobTitle }).filter(([, v]) => v !== undefined)) as Partial<Person>
  if (contact && c.mainId) syncPerson(d, { member: c.mainId }, p)
  else { Object.assign(c.fields, p); syncPerson(d, { client: c.id }, p) }
  Object.assign(c.fields, rest)
}
export const newest = <T extends { at: string }>(list: T[]) => [...list].sort((a, b) => b.at.localeCompare(a.at))
export const pick = (o: Record<string, string>, keys: string[]) => Object.fromEntries(keys.filter((k) => o[k] !== undefined).map((k) => [k, o[k]]))
/** Upcoming: confirmed and not started. Active: confirmed or under way. */
export const isUpcoming = (b: NonNullable<View['bookings']>[number], now: string) => b.status === 'confirmed' && b.checkIn >= now
export const isActive = (b: NonNullable<View['bookings']>[number]) => b.status === 'confirmed' || b.status === 'staying'
