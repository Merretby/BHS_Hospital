import type { Role, Tier } from '../cms/model'
import type { RequestStatus } from '../utils/requests'

/*
 * Clients of BHS, their members, travellers, requests, quotes, bookings and invoices.
 * French is the source language of this module. Every text goes through tx(), so another
 * language can be added to admin/texts.*.ts with the French text as the key.
 */
export const CATEGORIES = ['company', 'embassy', 'patient', 'family'] as const
export type Category = (typeof CATEGORIES)[number]
export const CATEGORY_NAMES: Record<Category, string> = { company: 'Entreprises et organisations internationales', embassy: 'Ambassades et délégations diplomatiques', patient: 'Séjours médicaux et familles accompagnantes', family: 'Familles et voyageurs individuels' }
export const isOrg = (c: Category) => c === 'company' || c === 'embassy'
export type Kind = 'org' | 'person'
export const KIND_NAMES: Record<Kind, string> = { org: 'Organisation', person: 'Particulier' }
export const kindOf = (c: Category): Kind => (isOrg(c) ? 'org' : 'person')

export const ACCOUNT_STATUSES = ['active', 'invited', 'suspended'] as const
export type AccountStatus = (typeof ACCOUNT_STATUSES)[number]
export const ACCOUNT_NAMES: Record<AccountStatus, string> = { active: 'Actif', invited: 'Invité', suspended: 'Suspendu' }

export const ORG_ROLES = ['admin', 'travel', 'hr', 'finance', 'traveller'] as const
export type OrgRole = (typeof ORG_ROLES)[number]
export const ORG_ROLE_INFO: Record<OrgRole, { name: string; text: string }> = {
  admin: { name: 'Administrateur de l’organisation', text: 'Gère la fiche de l’organisation et ses membres' },
  travel: { name: 'Responsable voyages', text: 'Crée et suit les demandes pour les voyageurs' },
  hr: { name: 'Responsable RH', text: 'Gère les collaborateurs, les voyageurs et leurs demandes' },
  finance: { name: 'Contact financier', text: 'Consulte les factures et la facturation' },
  traveller: { name: 'Voyageur', text: 'Consulte uniquement ses propres séjours' },
}

export interface Client {
  id: string
  category: Category
  status: AccountStatus
  createdAt: string
  /** Values of the form fields, by key (see schema.ts) */
  fields: Record<string, string>
  logo?: string
  /** Organisations: the member who is the main contact */
  mainId?: string
  /** Not one of the samples: its people sign in with a password and are not in the demo list */
  own?: boolean
}
export interface Person { firstName: string; lastName: string; email: string; phone: string; jobTitle: string; department: string }
export interface Member extends Person { id: string; clientId: string; role: OrgRole; status: AccountStatus }
/** memberId: this traveller also has an account in the organisation. self: the private client. */
export interface Traveller extends Person { id: string; clientId: string; memberId?: string; self?: boolean; relation: string }
export interface Stay { property: string; tier: Tier; checkIn: string; checkOut: string; guests: number; rooms: number; travellerIds: string[]; /** Needs of the stay, shared with the property team */ ops: string }
export interface Request extends Stay { id: string; clientId: string; createdAt: string; /** Who asked. Not necessarily a traveller. Empty: entered by BHS */ requesterId?: string; status: RequestStatus; manager?: string }
export const QUOTE_STATUSES = ['draft', 'sent', 'accepted', 'declined', 'expired'] as const
export type QuoteStatus = (typeof QUOTE_STATUSES)[number]
export const QUOTE_NAMES: Record<QuoteStatus, string> = { draft: 'Brouillon', sent: 'Envoyé', accepted: 'Accepté', declined: 'Refusé', expired: 'Expiré' }
export interface Quote { id: string; requestId: string; date: string; validUntil: string; amount: number; status: QuoteStatus }
export const BOOKING_STATUSES = ['confirmed', 'staying', 'done', 'cancelled'] as const
export type BookingStatus = (typeof BOOKING_STATUSES)[number]
export const BOOKING_NAMES: Record<BookingStatus, string> = { confirmed: 'Confirmée', staying: 'Séjour en cours', done: 'Terminée', cancelled: 'Annulée' }
export interface Booking extends Stay { id: string; clientId: string; requestId: string; status: BookingStatus; /** Expected arrival time, rooms prepared */ arrival: string; unit: string }
export const INVOICE_STATUSES = ['pending', 'paid', 'cancelled'] as const
export type InvoiceStatus = (typeof INVOICE_STATUSES)[number]
export const INVOICE_NAMES: Record<InvoiceStatus | 'late', string> = { pending: 'À payer', paid: 'Payée', cancelled: 'Annulée', late: 'En retard' }
export interface Invoice { id: string; bookingId: string; amount: number; issued: string; due: string; status: InvoiceStatus }
export type NoteScope = 'general' | 'property'
export interface Note { id: string; clientId: string; scope: NoteScope; text: string; author: string; authorId: string; at: string; editedAt?: string }

/** French text for the history, English action for the admin activity log. */
export const EVENTS = {
  created: ['Fiche client créée', 'Client profile created'],
  signedUp: ['Compte créé dans l’espace client', 'Client account created in the portal'],
  updated: ['Fiche client modifiée', 'Client profile updated'],
  status: ['Statut du compte modifié', 'Client account status changed'],
  memberAdded: ['Membre ajouté', 'Client member added'],
  memberUpdated: ['Membre modifié', 'Client member updated'],
  memberRemoved: ['Membre retiré', 'Client member removed'],
  travellerAdded: ['Voyageur ajouté', 'Client traveller added'],
  travellerUpdated: ['Voyageur modifié', 'Client traveller updated'],
  requestCreated: ['Demande créée', 'Client request created'],
  requestUpdated: ['Demande modifiée', 'Client request updated'],
  quoteDraft: ['Devis préparé', 'Client quote prepared'],
  quoteSent: ['Devis envoyé', 'Client quote sent'],
  quoteUpdated: ['Devis modifié', 'Client quote updated'],
  quoteAccepted: ['Devis accepté par le client', 'Quote accepted by the client'],
  quoteDeclined: ['Devis refusé par le client', 'Quote declined by the client'],
  bookingConfirmed: ['Réservation confirmée', 'Client booking confirmed'],
  bookingUpdated: ['Réservation modifiée', 'Client booking updated'],
  invoiceCreated: ['Facture créée', 'Client invoice created'],
  invoiceUpdated: ['Facture modifiée', 'Client invoice updated'],
} as const
export type EventType = keyof typeof EVENTS
export interface Event { id: string; clientId: string; type: EventType; detail: string; by: string; at: string }

export interface Login { salt: string; hash: string }
export interface Db { /** By account id: a member, or a private client */ logins?: Record<string, Login>; clients: Client[]; members: Member[]; travellers: Traveller[]; requests: Request[]; quotes: Quote[]; bookings: Booking[]; invoices: Invoice[]; notes: Note[]; events: Event[] }

/** What one reader may see. A missing part was removed before it reached the page, not hidden on it. */
export interface View {
  id: string
  name: string
  category: Category
  status?: AccountStatus
  createdAt?: string
  logo?: string
  fields: Record<string, string>
  main?: Person
  mainId?: string
  members?: Member[]
  travellers?: Traveller[]
  requests?: Request[]
  quotes?: Quote[]
  bookings?: Booking[]
  invoices?: Invoice[]
  events?: Event[]
  notes?: Note[]
}

/* ---------- access of the BHS team ---------- */
export type Level = 'full' | 'limited' | 'none'
export const AREAS = ['name', 'personal', 'contact', 'members', 'travellers', 'prefs', 'requests', 'quotes', 'bookings', 'billing', 'invoices', 'history', 'notes', 'manage'] as const
export type Area = (typeof AREAS)[number]
export const AREA_NAMES: Record<Area, string> = {
  name: 'Nom du client / de l’organisation', personal: 'Informations de la fiche', contact: 'Coordonnées', members: 'Membres de l’organisation', travellers: 'Voyageurs', prefs: 'Préférences d’hébergement', requests: 'Demandes d’hébergement',
  quotes: 'Devis', bookings: 'Réservations', billing: 'Informations de facturation', invoices: 'Factures', history: 'Historique', notes: 'Notes internes', manage: 'Gestion de la fiche client',
}
const row = (reservations: Level, property: Level): Record<Role, Level> => ({ super: 'full', reservations, property, content: 'none' })
/** The matrix of the brief. Views, routes, tabs, search and actions all read it. */
export const ACCESS: Record<Area, Record<Role, Level>> = {
  name: row('full', 'limited'), personal: row('full', 'none'), contact: row('full', 'none'), members: row('full', 'none'), travellers: row('full', 'limited'), prefs: row('full', 'limited'), requests: row('full', 'limited'),
  quotes: row('full', 'none'), bookings: row('full', 'limited'), billing: row('limited', 'none'), invoices: row('limited', 'none'), history: row('full', 'none'), notes: row('full', 'limited'), manage: row('limited', 'none'),
}
export const LEVEL_NOTES: Partial<Record<Area, Partial<Record<Role, string>>>> = {
  name: { property: 'Clients liés à un hébergement' }, travellers: { property: 'Noms et séjours' }, prefs: { property: 'Besoins opérationnels' }, requests: { property: 'Hébergement, dates, statut' }, bookings: { property: 'Hébergement, dates, statut' },
  billing: { reservations: 'Sans numéro de TVA' }, invoices: { reservations: 'Consultation' }, notes: { property: 'Notes d’hébergement' }, manage: { reservations: 'Coordonnées et préférences' },
}
const STAFF: readonly Role[] = ['super', 'reservations']
export const RIGHTS = {
  create: ['super'], edit: ['super'], status: ['super'], remove: ['super'], members: ['super'], invoices: ['super'], matrix: ['super'],
  contact: STAFF, prefs: STAFF, travellers: STAFF, requests: STAFF, quotes: STAFF, bookings: STAFF,
  stay: ['super', 'reservations', 'property'], notes: ['super', 'reservations', 'property'],
} satisfies Record<string, readonly Role[]>
export type Right = keyof typeof RIGHTS
