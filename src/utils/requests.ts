import { addDays, subHours } from 'date-fns'
import { toISO } from './dates'
import { EMPTY_ENQUIRY, type Enquiry } from './enquiry'

/**
 * From an enquiry to a booking. Each step is set by a person, never by a form:
 * new = enquiry submitted, review = BHS is working on it, prepared = quote written but not sent, quote = quote sent,
 * accepted = the client chose the offer, confirmed = BHS sent its written confirmation.
 */
export const STATUSES = ['new', 'review', 'prepared', 'quote', 'accepted', 'confirmed', 'cancelled'] as const
export type RequestStatus = (typeof STATUSES)[number]
/** Opened by BHS, not yet a booking */
export const PENDING: RequestStatus[] = ['review', 'prepared', 'quote', 'accepted']
/** A quote must exist before it is sent, a client can only accept a quote that was sent, and BHS confirms only what the client accepted. */
export function canBecome(r: { status: RequestStatus; quote?: unknown }, to: RequestStatus) {
  const done = STATUSES.indexOf(r.status)
  const past = (s: RequestStatus) => r.status !== 'cancelled' && done >= STATUSES.indexOf(s)
  if (to === r.status) return true
  if (to === 'prepared' || to === 'quote') return !!r.quote || past('prepared')
  if (to === 'accepted') return past('quote')
  if (to === 'confirmed') return r.status === 'accepted'
  return true
}
/** Written by the BHS team. Only the admin reads these: no public page loads them. */
export interface Note { id: string; text: string; user: string; at: string }
/** Typed by hand for the demonstration. Nothing is calculated, sent or charged. */
export interface Quote { amount: string; per: 'total' | 'night' | 'week' | 'month'; validUntil: string; included: string; conditions: string; savedAt: string; savedBy: string }

export interface GuestRequest {
  reference: string
  receivedAt: string
  data: Enquiry
  sample?: boolean
  status: RequestStatus
  notes: Note[]
  quote?: Quote
  history: { status: RequestStatus; at: string; user?: string }[]
}
type Edit = Pick<GuestRequest, 'status' | 'notes' | 'quote' | 'history'>
interface Stored { own: GuestRequest[]; edits: Record<string, Edit> }

/** Demo only. localStorage stands in for the server: a sent request can be opened in the admin page of the same browser. */
export const REQUESTS_KEY = 'bhs.demo-requests'

/** Requests saved by the first version of the admin page */
const OLD: Record<string, RequestStatus> = { progress: 'review', offer: 'quote', closed: 'cancelled' }
function upgrade<T extends Edit>(r: T): T {
  const { note, ...rest } = r as T & { note?: string }
  const fix = (s: RequestStatus) => OLD[s] ?? s
  return { ...rest, status: fix(r.status), notes: r.notes ?? (note ? [{ id: 'n0', text: note, user: 'BHS team', at: r.history.at(-1)?.at ?? '' }] : []), history: r.history.map((h) => ({ ...h, status: fix(h.status) })) } as unknown as T
}

function read(): Stored {
  try {
    const raw = JSON.parse(localStorage.getItem(REQUESTS_KEY) ?? 'null') as Partial<Stored> | null
    return { own: (Array.isArray(raw?.own) ? raw.own : []).map(upgrade), edits: Object.fromEntries(Object.entries(raw?.edits ?? {}).map(([k, v]) => [k, upgrade(v)])) }
  } catch {
    return { own: [], edits: {} }
  }
}
function write(s: Stored) {
  try {
    localStorage.setItem(REQUESTS_KEY, JSON.stringify(s))
  } catch {
    /* storage unavailable: the confirmation page still shows the request */
  }
}

export function addRequest(reference: string, data: Enquiry) {
  const s = read()
  const at = new Date().toISOString()
  write({ ...s, own: [{ reference, receivedAt: at, data, status: 'new' as const, notes: [], history: [{ status: 'new' as const, at }] }, ...s.own].slice(0, 50) })
}
export function editRequest(r: GuestRequest, change: Partial<Edit>) {
  const s = read()
  const edit: Edit = { status: r.status, notes: r.notes, quote: r.quote, history: r.history, ...change }
  if (r.sample) s.edits[r.reference] = edit
  else s.own = s.own.map((x) => (x.reference === r.reference ? { ...x, ...edit } : x))
  write(s)
}
export function deleteRequest(reference: string) {
  const s = read()
  write({ ...s, own: s.own.filter((x) => x.reference !== reference) })
}
export function resetRequests() {
  try {
    localStorage.removeItem(REQUESTS_KEY)
  } catch {
    /* storage unavailable */
  }
}

/** Invented guests. Email addresses use example.com; phone numbers are from ranges reserved for fiction. */
const SAMPLES: { hours: number; status: RequestStatus; from: number; nights: number; data: Partial<Enquiry> }[] = [
  { hours: 3, status: 'new', from: 12, nights: 45, data: { profile: 'companies', kind: 'apartment', property: 'thon-residence-florence', category: 'one-bedroom', bedrooms: 1, adults: 1, fullName: 'Claire Exemple', email: 'claire@example.com', phoneCountry: 'FR', phone: '06 39 98 00 12', language: 'fr', organisation: 'Société Exemple', flexible: true, notes: 'Je commence une mission à Bruxelles. Un bureau et un bon Wi-Fi sont importants.' } },
  { hours: 9, status: 'new', from: 25, nights: 4, data: { profile: 'embassies', kind: 'hotel', property: 'thon-hotel-bristol-stephanie', category: 'classic-double', bed: 'twin', group: true, adults: 12, rooms: 8, staggered: true, arrivals: '4 guests on Monday at 10:00, 5 at 15:30, 3 on Tuesday morning', allocation: 'Two floors at most, the head of delegation in a larger room', breakfast: 'yes', vip: true, billing: 'split', billingNotes: 'One invoice for the rooms', meeting: true, transport: true, fullName: 'Delegation Office (sample)', email: 'delegation@example.com', language: 'en', organisation: 'Sample Embassy', notes: 'Guests arrive on three different flights. We need one meeting room on the second day.' } },
  { hours: 28, status: 'review', from: 18, nights: 14, data: { profile: 'families', kind: 'apartment', property: 'thon-residence-florence', category: 'three-bedroom', bedrooms: 3, adults: 2, children: 3, cot: true, sameFloor: true, fullName: 'سارة مثال', email: 'sara@example.com', language: 'ar', notes: 'نفضّل أن تكون كل غرف النوم في مستوى واحد.' } },
  { hours: 52, status: 'quote', from: 30, nights: 3, data: { profile: 'companies', kind: 'hotel', property: 'thon-hotel-bristol-stephanie', category: 'superior', bed: 'double', adults: 2, fullName: 'James Sample', phoneCountry: 'GB', phone: '07700 900123', language: 'en' } },
  { hours: 96, status: 'confirmed', from: 9, nights: 30, data: { profile: 'patients', kind: 'apartment', area: 'louise', bedrooms: 2, adults: 2, fullName: 'Marc Modèle', email: 'marc@example.com', language: 'fr', stepFree: true, relativeRoom: true, access: 'Douche de plain-pied.' } },
  { hours: 190, status: 'cancelled', from: 40, nights: 7, data: { profile: 'families', kind: 'apartment', area: 'sablon', bedrooms: 1, adults: 2, fullName: 'Anna Sample', email: 'anna@example.com', language: 'en' } },
  { hours: 70, status: 'accepted', from: 21, nights: 60, data: { profile: 'companies', kind: 'apartment', area: 'european-quarter', bedrooms: 1, adults: 1, longStay: true, billing: 'organisation', officeAddress: 'Rue de l’Exemple 1, 1000 Bruxelles', fullName: 'Paul Exemple', email: 'paul@example.com', language: 'fr', organisation: 'Organisation Exemple' } },
  { hours: 40, status: 'prepared', from: 35, nights: 5, data: { profile: 'families', kind: 'apartment', property: 'thon-residence-florence', category: 'two-bedroom', bedrooms: 2, adults: 2, children: 2, separateBeds: true, kitchen: true, parking: true, fullName: 'Emma Sample', email: 'emma@example.com', language: 'en' } },
]

function samples(edits: Stored['edits']): GuestRequest[] {
  const now = new Date()
  return SAMPLES.map((s, i) => {
    const reference = `BHS-DEMO-SAMPLE${i + 1}`
    const path: RequestStatus[] = s.status === 'cancelled' ? ['new', 'review', 'cancelled'] : STATUSES.slice(0, STATUSES.indexOf(s.status) + 1)
    const at = (step: number) => subHours(now, s.hours * (1 - step / (path.length + 1))).toISOString()
    return {
      reference, sample: true, receivedAt: at(0), status: s.status, notes: s.status === 'review' ? [{ id: 'n1', text: 'Sample note: check which apartment has all bedrooms on one level.', user: 'Rita Reservations', at: at(1) }] : [], history: path.map((status, k) => ({ status, at: at(k) })),
      data: { ...EMPTY_ENQUIRY, ...s.data, checkIn: toISO(addDays(now, s.from)), checkOut: toISO(addDays(now, s.from + s.nights)) },
      ...(edits[reference] as Edit | undefined),
    }
  })
}

/** Newest first. */
export function loadRequests(): GuestRequest[] {
  const s = read()
  return [...s.own.map((r) => ({ ...r, data: { ...EMPTY_ENQUIRY, ...r.data } })), ...samples(s.edits)].sort((a, b) => b.receivedAt.localeCompare(a.receivedAt))
}
