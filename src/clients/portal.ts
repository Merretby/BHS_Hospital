import { contentChanged } from '../cms/signal'
import { ORG_ROLE_INFO, isOrg, type Client, type Db, type EventType, type Member, type OrgRole, type View } from './model'
import { fullName, keysOf } from './schema'
import { addEvent, mainOf, mutate, nameOf, newest, pick, rawDb } from './store'

/** Who is signed in to the client portal: a member of an organisation, or a private client. */
export interface Account { id: string; client: Client; member?: Member; name: string; role: OrgRole | 'self' }
const SESSION = 'bhs.portal-session'
export const roleName = (a: Account) => (a.role === 'self' ? 'Client particulier' : ORG_ROLE_INFO[a.role].name)

export function accounts(): Account[] {
  const d = rawDb()
  return d.clients.flatMap((client): Account[] => (isOrg(client.category)
    ? d.members.filter((m) => m.clientId === client.id).map((member) => ({ id: member.id, client, member, name: fullName(member), role: member.role }))
    : [{ id: client.id, client, name: nameOf(client), role: 'self' as const }]))
}
export const accountEmail = (a: Account) => a.member?.email ?? a.client.fields.email ?? ''
export const accountStatus = (a: Account) => (a.client.status === 'active' ? (a.member?.status ?? 'active') : a.client.status)
/** The account as it is now, so a suspension by BHS applies at once. */
export function currentAccount(): Account | undefined {
  const id = sessionStorage.getItem(SESSION)
  return id ? accounts().find((a) => a.id === id) : undefined
}
export function enter(id: string | null) {
  if (id) sessionStorage.setItem(SESSION, id)
  else sessionStorage.removeItem(SESSION)
  contentChanged()
}

export const PORTAL_RIGHTS = {
  profile: ['admin', 'self'], members: ['admin'], seeMembers: ['admin', 'travel', 'hr'], travellers: ['admin', 'travel', 'hr', 'self'], prefs: ['admin', 'travel', 'self'], seePrefs: ['admin', 'travel', 'hr', 'self'],
  billing: ['admin'], seeBilling: ['admin', 'finance'], invoices: ['admin', 'finance', 'self'], quotes: ['admin', 'travel', 'finance', 'self'], requests: ['admin', 'travel', 'hr', 'self'], seeStays: ['admin', 'travel', 'hr', 'finance', 'traveller', 'self'], history: ['admin', 'travel', 'hr', 'self'],
} satisfies Record<string, readonly Account['role'][]>
export type PortalRight = keyof typeof PORTAL_RIGHTS
export const allowed = (a: Account, right: PortalRight) => (PORTAL_RIGHTS[right] as readonly string[]).includes(a.role)

/** Internal notes, quote drafts and BHS staff names are never part of it. */
export function portalView(a: Account): View {
  const d = rawDb()
  const c = a.client
  const is = (r: PortalRight) => allowed(a, r)
  const own = d.travellers.find((t) => t.clientId === c.id && !!a.member && t.memberId === a.member.id)
  const single = a.role === 'traveller'
  const mine = <T extends { clientId: string; travellerIds: string[] }>(list: T[]) => list.filter((x) => x.clientId === c.id && (!single || (!!own && x.travellerIds.includes(own.id)))).map((x) => (single ? { ...x, travellerIds: [own!.id] } : a.role === 'finance' ? { ...x, travellerIds: [], ops: '' } : x))
  const requests = mine(d.requests).map((r) => ({ ...r, manager: undefined }))
  const bookings = mine(d.bookings).map((b) => ({ ...b, unit: '' }))
  const ids = new Set(requests.map((r) => r.id))
  const hidden = new Set<EventType>(['quoteDraft', 'quoteUpdated', ...(is('invoices') ? [] : (['invoiceCreated', 'invoiceUpdated'] as EventType[])), ...(is('quotes') ? [] : (['quoteSent'] as EventType[]))])
  return {
    id: c.id, name: nameOf(c), category: c.category, status: c.status, createdAt: c.createdAt, logo: c.logo,
    fields: pick(c.fields, [...keysOf('org', 'mission', 'person').filter((k) => k !== 'regNo' || is('profile') || is('seeBilling')), ...(a.role === 'self' ? keysOf('reach') : ['contactWay']), ...(is('seePrefs') ? keysOf('orgPrefs', 'personPrefs', 'hospital') : []), ...(is('seeBilling') ? keysOf('billing') : [])]),
    main: mainOf(d, c), mainId: c.mainId,
    members: is('seeMembers') ? d.members.filter((m) => m.clientId === c.id) : undefined,
    travellers: is('travellers') ? d.travellers.filter((t) => t.clientId === c.id) : own ? [own] : undefined,
    requests: a.role === 'finance' ? undefined : requests,
    bookings,
    quotes: is('quotes') ? d.quotes.filter((q) => q.status !== 'draft' && ids.has(q.requestId)) : undefined,
    invoices: is('invoices') ? d.invoices.filter((f) => bookings.some((b) => b.id === f.bookingId)) : undefined,
    events: is('history') ? newest(d.events.filter((e) => e.clientId === c.id && !hidden.has(e.type))).map((e) => ({ ...e, by: d.members.some((m) => m.clientId === c.id && fullName(m) === e.by) || e.by === nameOf(c) ? e.by : 'BHS Hospitality' })) : undefined,
  }
}
/** Name of the person who asked, for a traveller who cannot open the member list. */
export const requesterName = (a: Account, id?: string) => { const m = rawDb().members.find((x) => x.id === id && x.clientId === a.client.id); return m && fullName(m) }

export function portalDo(a: Account, right: PortalRight | 'own', type: EventType, detail: string, change: (d: Db, c: Client) => string | void): boolean {
  const now = currentAccount()
  if (!now || now.id !== a.id || accountStatus(now) !== 'active' || (right !== 'own' && !allowed(now, right))) return false
  return mutate((d) => {
    const made = change(d, d.clients.find((x) => x.id === a.client.id)!)
    addEvent(d, a.client.id, type, now.name, made || detail)
  })
}
