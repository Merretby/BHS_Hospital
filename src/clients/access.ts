import type { Role, User } from '../cms/model'
import { addLog, currentUser } from '../admin/core'
import { ACCESS, EVENTS, RIGHTS, type Area, type Category, type Client, type Db, type EventType, type Level, type Right, type View } from './model'
import { keysOf } from './schema'
import { addEvent, mainOf, mutate, nameOf, newClient, newest, pick, rawDb } from './store'

/*
 * What the BHS team may read and do. Data is removed here, before any screen receives it, and every
 * action checks the right again. In a browser this is still only a demonstration, not real security.
 */
const hasModule = (u?: User) => !!u?.perms.includes('clients')
export const levelFor = (role: Role, area: Area): Level => ACCESS[area][role]
export const level = (area: Area, u = currentUser()): Level => (u && hasModule(u) ? levelFor(u.role, area) : 'none')
export const canSeeClients = (u = currentUser()) => level('name', u) !== 'none'
export const may = (right: Right, u = currentUser()) => !!u && canSeeClients(u) && (RIGHTS[right] as readonly Role[]).includes(u.role)

const PROPERTY_FIELDS = ['stayType', 'tier', 'bedrooms', 'ops']
function view(d: Db, c: Client, u: User): View | undefined {
  const at = (a: Area) => level(a, u)
  const requests = d.requests.filter((r) => r.clientId === c.id)
  const bookings = d.bookings.filter((b) => b.clientId === c.id)
  // The property team only meets clients who have a stay to prepare
  if (at('name') === 'none' || (at('name') === 'limited' && !requests.length && !bookings.length)) return
  const base: View = { id: c.id, name: nameOf(c), category: c.category, fields: {} }
  const guests = new Set([...requests, ...bookings].flatMap((s) => s.travellerIds))
  if (at('personal') === 'full') Object.assign(base, { status: c.status, createdAt: c.createdAt, logo: c.logo })
  const keys = [
    ...(at('personal') === 'full' ? keysOf('org', 'mission', 'person') : []),
    ...(at('contact') === 'full' ? keysOf('reach') : []),
    ...(at('prefs') === 'full' ? keysOf('orgPrefs', 'personPrefs', 'hospital') : at('prefs') === 'limited' ? PROPERTY_FIELDS : []),
    ...(at('billing') === 'none' ? [] : keysOf('billing').filter((k) => k !== 'vat' || at('billing') === 'full')),
  ]
  base.fields = pick(c.fields, keys)
  if (at('contact') === 'full') { base.main = mainOf(d, c); base.mainId = c.mainId }
  if (at('members') === 'full') base.members = d.members.filter((m) => m.clientId === c.id)
  if (at('travellers') !== 'none') {
    const own = d.travellers.filter((t) => t.clientId === c.id)
    base.travellers = at('travellers') === 'full' ? own : own.filter((t) => guests.has(t.id)).map((t) => ({ id: t.id, clientId: t.clientId, firstName: t.firstName, lastName: t.lastName, email: '', phone: '', jobTitle: '', department: '', relation: '' }))
  }
  if (at('requests') !== 'none') base.requests = at('requests') === 'full' ? requests : requests.map((r) => ({ ...r, requesterId: undefined, manager: undefined }))
  if (at('quotes') === 'full') base.quotes = d.quotes.filter((q) => requests.some((r) => r.id === q.requestId))
  if (at('bookings') !== 'none') base.bookings = bookings
  if (at('invoices') !== 'none') base.invoices = d.invoices.filter((f) => bookings.some((b) => b.id === f.bookingId))
  if (at('history') === 'full') base.events = newest(d.events.filter((e) => e.clientId === c.id))
  if (at('notes') !== 'none') base.notes = newest(d.notes.filter((n) => n.clientId === c.id && (at('notes') === 'full' || n.scope === 'property')))
  return base
}
export function staffView(id?: string): View | undefined {
  const u = currentUser()
  const c = rawDb().clients.find((x) => x.id === id)
  return u && c && view(rawDb(), c, u)
}
export function staffViews(): View[] {
  const u = currentUser()
  return u && canSeeClients(u) ? rawDb().clients.map((c) => view(rawDb(), c, u)).filter((v) => !!v) : []
}
/** Search only looks at what the person can see, so a hidden email cannot be guessed. */
export const searchText = (v: View) => [v.id, v.name, v.main?.firstName, v.main?.lastName, v.main?.email, v.fields.billingEmail, ...(v.members ?? []).map((m) => `${m.firstName} ${m.lastName} ${m.email}`), ...(v.requests ?? []).map((r) => r.id), ...(v.bookings ?? []).map((b) => b.id), ...(v.quotes ?? []).map((q) => q.id), ...(v.invoices ?? []).map((f) => f.id)].filter(Boolean).join(' ').toLowerCase()

/** One staff action: checks the right, saves, and writes the client history and the admin log. */
export function staffDo(right: Right, clientId: string, type: EventType | null, detail: string, change: (d: Db, c: Client) => string | void): boolean {
  const u = currentUser()
  if (!u || !may(right, u) || !staffView(clientId)) return false
  const ok = mutate((d) => {
    const c = d.clients.find((x) => x.id === clientId)!
    // A new record gets its number while it is saved
    detail = change(d, c) || detail
    if (type) addEvent(d, clientId, type, u.name, detail)
  })
  const c = rawDb().clients.find((x) => x.id === clientId)
  if (ok && type && c) addLog(EVENTS[type][1], 'Clients', `${nameOf(c)}${detail ? `, ${detail}` : ''}`)
  return ok
}
/** Returns the new client's number, or nothing when it was refused. */
export function createClient(category: Category, values: Record<string, string>): string | undefined {
  const u = currentUser()
  if (!u || !may('create', u)) return
  let id = ''
  const ok = mutate((d) => { id = newClient(d, category, values).client.id; addEvent(d, id, 'created', u.name) })
  if (!ok) return
  addLog(EVENTS.created[1], 'Clients', nameOf(rawDb().clients.find((c) => c.id === id)!))
  return id
}
export function deleteClient(id: string): boolean {
  if (!may('remove')) return false
  const c = rawDb().clients.find((x) => x.id === id)
  const ok = !!c && mutate((d) => {
    const requests = new Set(d.requests.filter((r) => r.clientId === id).map((r) => r.id))
    const bookings = new Set(d.bookings.filter((b) => b.clientId === id).map((b) => b.id))
    d.quotes = d.quotes.filter((q) => !requests.has(q.requestId))
    d.invoices = d.invoices.filter((f) => !bookings.has(f.bookingId))
    d.clients = d.clients.filter((x) => x.id !== id)
    for (const k of ['members', 'travellers', 'requests', 'bookings', 'notes', 'events'] as const) (d[k] as { clientId: string }[]) = d[k].filter((x) => x.clientId !== id)
  })
  if (ok) addLog('Client profile deleted', 'Clients', nameOf(c))
  return ok
}
