import type { Tier } from '../cms/model'

/**
 * Accommodation partners. Partners provide accommodation. BHS manages the client relationship, the commercial
 * process, quality control and booking coordination. A partner never talks to a client.
 */
export const PARTNER_TYPES = ['individual', 'company'] as const
export type PartnerType = (typeof PARTNER_TYPES)[number]
/** pending: waiting for BHS. info: BHS asked for more. Only an approved partner manages accommodation. */
export const PARTNER_STATUSES = ['pending', 'info', 'approved', 'rejected', 'suspended'] as const
export type PartnerStatus = (typeof PARTNER_STATUSES)[number]
export interface Partner { id: string; type: PartnerType; status: PartnerStatus; createdAt: string; /** Reason given by BHS for the present status */ reason?: string; fields: Record<string, string>; /** Created on this site, not a sample */ own?: boolean }

/** What the partner is, not which building they manage: a company may own hotels, residences and apartments. */
export const PROPERTY_KINDS = ['hotel', 'aparthotel', 'residence', 'apartment', 'studio', 'furnished', 'other'] as const
export type PropertyKind = (typeof PROPERTY_KINDS)[number]
export const PROPERTY_STATUSES = ['draft', 'pending', 'changes', 'rejected', 'approved', 'published', 'unpublished', 'suspended'] as const
export type PropertyStatus = (typeof PROPERTY_STATUSES)[number]
/** place: '' for the building, otherwise the id of a unit */
export interface PPhoto { id: string; place: string; text: string }
/** A room or apartment category. Several identical units share one category. */
export interface Unit { id: string; name: string; tier: Tier; count: string; guests: string; bedrooms: string; bathrooms: string; size: string; beds: string; text: string }
export interface Content { fields: Record<string, string>; units: Unit[]; photos: PPhoto[]; cover: string }
export interface Property {
  id: string; partnerId: string; status: PropertyStatus; createdAt: string
  /** What the partner is writing. BHS sees it once it is submitted. */
  draft?: Content
  /** Approved by BHS. Only this version is active. */
  live?: Content
  reason?: string
  /** Page of the public website, once BHS has published it */
  slug?: string
}

export interface Season { name: string; from: string; to: string; nightly: string }
/** Amounts are typed by the partner. Nothing is added or calculated: no commission or markup is defined yet. */
export interface Price { nightly: string; weekly: string; monthly: string; longStay: string; longFrom: string; seasons: Season[]; cleaning: string; extras: string; taxes: string; cancellation: string }
export interface OfficialPrice { propertyId: string; unitId: string; price: Price; from: string; at: string; subId: string }
/** Number of units that can be booked on each day from `from` to `to`, both included. 0 means unavailable. */
export interface Range { from: string; to: string; free: number }
/** The official calendar: approved ranges, in the order of their approval. The last one wins. */
export interface OfficialRange extends Range { unitId: string; at: string; subId: string }

/** Everything BHS decides goes through a submission, with one history. */
export const SUB_KINDS = ['registration', 'property', 'change', 'price', 'availability', 'document'] as const
export type SubKind = (typeof SUB_KINDS)[number]
export const SUB_STATUSES = ['draft', 'pending', 'approved', 'rejected', 'changes', 'cancelled'] as const
export type SubStatus = (typeof SUB_STATUSES)[number]
export type Decision = 'approved' | 'rejected' | 'changes'
export interface Step { at: string; by: string; bhs?: boolean; action: 'submitted' | 'resubmitted' | 'cancelled' | Decision; text: string }
export interface Proposal { fields?: Record<string, string>; content?: Content; price?: Price; from?: string; ranges?: Range[]; docId?: string }
export interface Submission {
  id: string; kind: SubKind; partnerId: string; propertyId?: string; unitId?: string
  status: SubStatus; createdAt: string; submittedAt?: string; note: string
  proposed: Proposal
  /** What was approved at the time of the decision. Before the decision it is read live. */
  before?: Proposal
  /** Availability only: old and new values, kept when BHS decides */
  segments?: { from: string; to: string; before?: number; after: number }[]
  steps: Step[]
}

export const DOC_KINDS = ['ownership', 'mandate', 'registration', 'insurance', 'licence', 'other'] as const
export type DocKind = (typeof DOC_KINDS)[number]
export interface FileRef { id: string; name: string; type: string; size: number }
export interface Doc { id: string; partnerId: string; kind: DocKind; file: FileRef; at: string; subId: string }
/** Commercial terms are free text, so BHS decides the model with each partner. An empty term reads "To be defined by BHS". */
export const TERMS = ['model', 'payment', 'cancellation', 'duration', 'other'] as const
export interface Agreement { id: string; partnerId: string; title: string; status: 'preparing' | 'shared' | 'active' | 'ended'; from: string; to: string; terms: Record<string, string>; file?: FileRef; at: string }

export const ASKS = ['availability', 'price', 'category', 'ops', 'conditions'] as const
export type AskFor = (typeof ASKS)[number]
export const ANSWERS = ['available', 'unavailable', 'alternative', 'info'] as const
export type AnswerKind = (typeof ANSWERS)[number]
export interface Answer { at: string; by: string; kind: AnswerKind; text: string; price: string; propertyId?: string; unitId?: string }
/** BHS asks a partner about a stay. It holds no name, address, e-mail or phone number of a client. */
export interface StayRequest {
  id: string; partnerId: string; propertyId: string; unitId: string; checkIn: string; checkOut: string; guests: number; units: number
  needs: string; asks: AskFor[]; text: string; at: string; by: string
  status: 'asked' | 'answered' | 'closed' | 'booked'
  answers: Answer[]
  /** BHS only: the enquiry or client request behind it. Never part of a partner's view. */
  source?: { kind: 'enquiry' | 'client'; id: string; clientId?: string }
  booking?: { id: string; at: string; status: 'confirmed' | 'cancelled'; arrival: string }
}

export const TOPICS = ['general', 'registration', 'property', 'documents', 'price', 'availability', 'booking'] as const
export type Topic = (typeof TOPICS)[number]
export interface Message { id: string; bhs?: boolean; by: string; at: string; text: string; files: FileRef[]; /** BHS waits for a clarification */ ask?: boolean }
export interface Talk {
  id: string; partnerId: string; topic: Topic; title: string
  propertyId?: string; subId?: string; requestId?: string
  status: 'open' | 'resolved'
  /** Id of the BHS account in charge */
  owner?: string
  messages: Message[]
  /** Time up to which each side has read */
  readPartner: string; readBhs: string
}

export type NoticeType =
  | 'registered' | 'submitted' | 'resubmitted' | 'message' | 'answered'
  | 'approved' | 'rejected' | 'changes' | 'suspended' | 'reactivated' | 'published' | 'unpublished' | 'asked' | 'booked' | 'bookingCancelled' | 'agreement'
export interface Notice { id: string; to: 'bhs' | 'partner'; partnerId: string; type: NoticeType; kind?: SubKind; topic?: Topic; about: string; ref: string; at: string; readBy: string[] }

export interface Change { label: string; before: string; after: string }
export interface Audit { id: string; partnerId: string; propertyId?: string; type: AuditType; by: string; bhs?: boolean; at: string; detail: string; changes?: Change[]; /** Hidden from the partner */ inside?: boolean }
export interface Note { id: string; partnerId: string; propertyId?: string; text: string; by: string; at: string }
export interface Login { salt: string; hash: string }

export interface Db {
  partners: Partner[]; properties: Property[]; subs: Submission[]; prices: OfficialPrice[]; calendar: OfficialRange[]
  docs: Doc[]; agreements: Agreement[]; requests: StayRequest[]; talks: Talk[]; notices: Notice[]; audit: Audit[]; notes: Note[]
  logins: Record<string, Login>
}

/* ---------- names ---------- */
export const TYPE_NAMES: Record<PartnerType, string> = { individual: 'Individual', company: 'Company' }
export const PARTNER_STATUS_NAMES: Record<PartnerStatus, string> = { pending: 'Pending review', info: 'Information requested', approved: 'Approved', rejected: 'Rejected', suspended: 'Suspended' }
export const PROPERTY_STATUS_NAMES: Record<PropertyStatus, string> = { draft: 'Draft', pending: 'Pending review', changes: 'Changes required', rejected: 'Rejected', approved: 'Approved', published: 'Published', unpublished: 'Unpublished', suspended: 'Suspended' }
export const KIND_NAMES: Record<PropertyKind, string> = { hotel: 'Hotel', aparthotel: 'Aparthotel', residence: 'Serviced residence', apartment: 'Apartment', studio: 'Studio', furnished: 'Furnished apartment', other: 'Other type' }
export const SUB_KIND_NAMES: Record<SubKind, string> = { registration: 'New partner', property: 'New property', change: 'Property modification', price: 'Price update', availability: 'Availability update', document: 'Verification document' }
export const SUB_STATUS_NAMES: Record<SubStatus, string> = { draft: 'Draft', pending: 'Pending approval', approved: 'Approved', rejected: 'Rejected', changes: 'Changes requested', cancelled: 'Cancelled by partner' }
export const DOC_KIND_NAMES: Record<DocKind, string> = { ownership: 'Proof of ownership', mandate: 'Management authorisation', registration: 'Business registration', insurance: 'Insurance', licence: 'Operating licence', other: 'Other document' }
export const TERM_NAMES: Record<string, string> = { model: 'Commercial model', payment: 'Payment terms', cancellation: 'Cancellation terms', duration: 'Duration and notice', other: 'Other terms' }
export const AGREEMENT_NAMES: Record<Agreement['status'], string> = { preparing: 'In preparation', shared: 'Shared with the partner', active: 'Active', ended: 'Ended' }
export const ASK_NAMES: Record<AskFor, string> = { availability: 'Availability', price: 'Applicable price', category: 'Accommodation category', ops: 'Operational requirements', conditions: 'Booking conditions' }
export const ANSWER_NAMES: Record<AnswerKind, string> = { available: 'Availability confirmed', unavailable: 'Not available', alternative: 'Alternative proposed', info: 'More information required' }
export const REQUEST_NAMES: Record<StayRequest['status'], string> = { asked: 'Waiting for the partner', answered: 'Answered', closed: 'Closed', booked: 'Booking confirmed by BHS' }
export const TOPIC_NAMES: Record<Topic, string> = { general: 'General question', registration: 'Registration', property: 'Property', documents: 'Documents', price: 'Prices', availability: 'Availability', booking: 'Booking request' }
export const STEP_NAMES: Record<Step['action'], string> = { submitted: 'Submitted', resubmitted: 'Submitted again', cancelled: 'Cancelled by partner', approved: 'Approved', rejected: 'Rejected', changes: 'Changes requested' }

export const AUDIT_NAMES = {
  registered: 'Partner registered', partnerApproved: 'Partner approved', partnerRejected: 'Partner rejected', partnerInfo: 'Information requested from the partner', partnerSuspended: 'Partner suspended', partnerReactivated: 'Partner reactivated', partnerReopened: 'Application reopened',
  profile: 'Profile updated', password: 'Password changed',
  propertyCreated: 'Property created', propertyUpdated: 'Property draft updated', propertyDeleted: 'Property draft deleted', propertySubmitted: 'Property submitted', propertyApproved: 'Property approved', propertyRejected: 'Property rejected', propertyChanges: 'Property corrections requested', propertyPublished: 'Property published', propertyUnpublished: 'Property unpublished', propertySuspended: 'Property suspended', propertyRestored: 'Property suspension lifted',
  changeSubmitted: 'Property modification submitted', changeApproved: 'Property modification approved', changeRejected: 'Property modification rejected', changeChanges: 'Corrections requested on a modification',
  priceSubmitted: 'Price submitted', priceApproved: 'Price approved', priceRejected: 'Price rejected', priceChanges: 'Price changes requested',
  availabilitySubmitted: 'Availability submitted', availabilityApproved: 'Availability approved', availabilityRejected: 'Availability rejected', availabilityChanges: 'Availability changes requested',
  documentSubmitted: 'Document uploaded', documentApproved: 'Document accepted', documentRejected: 'Document rejected', documentChanges: 'New document requested',
  cancelled: 'Submission cancelled by partner', agreement: 'Agreement updated', note: 'Internal note added',
  asked: 'Stay request sent to partner', answered: 'Stay request answered', requestClosed: 'Stay request closed', booked: 'Booking confirmed by BHS', bookingCancelled: 'Booking cancelled by BHS',
  talkOpened: 'Conversation started', message: 'Message sent', talkAssigned: 'Conversation assigned', talkResolved: 'Conversation resolved', talkReopened: 'Conversation reopened',
} as const
export type AuditType = keyof typeof AUDIT_NAMES

/* ---------- BHS staff ---------- */
export const RIGHTS = {
  /** Contact details of partners, their properties and stays */
  partners: ['super', 'property', 'reservations'],
  /** Approved texts and photos of properties, nothing else */
  approved: ['super', 'property', 'reservations', 'content'],
  /** Registrations, properties, prices, availability, documents: read and decide. Also given by the permission "Approve partner submissions" */
  review: ['super', 'property'],
  suspend: ['super'],
  agreements: ['super', 'property'],
  editAgreements: ['super'],
  notes: ['super', 'property'],
  history: ['super', 'property'],
  /** All conversations. Reservations Managers see those about bookings */
  talks: ['super', 'property'],
  bookingTalks: ['super', 'property', 'reservations'],
  assign: ['super', 'property'],
  requests: ['super', 'property', 'reservations'],
  /** Ask a partner about a stay, confirm a booking */
  coordinate: ['super', 'reservations'],
} as const
export type Right = keyof typeof RIGHTS
