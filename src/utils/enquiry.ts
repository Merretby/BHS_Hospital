import { z } from 'zod'
import type { AreaId, Kind, Lang, ProfileId } from '../types'
import { categoryForBedrooms, findCategory, type CategoryId } from '../data/details'
import { findProperty } from '../data/properties'
import { readCriteria, type Criteria, type StayDates } from './criteria'

export const PROFILE_PHOTOS: Record<ProfileId, string> = { companies: 'office', embassies: 'brussels-berlaymont', patients: 'bedroom-white', families: 'dining-green' }
export const PROFILES: ProfileId[] = ['companies', 'embassies', 'patients', 'families']
export const BILLING = ['none', 'organisation', 'split', 'guests'] as const
export const BREAKFAST = ['', 'yes', 'no'] as const
export const PERIODS = ['night', 'week', 'month', 'total'] as const

export interface Enquiry extends StayDates {
  profile: ProfileId | ''
  kind: Kind | ''
  property: string
  /** Apartment or room category of the chosen property */
  category: CategoryId | ''
  bed: '' | 'double' | 'twin'
  /** Several rooms: opens the group questions */
  group: boolean
  bedrooms: Criteria['bedrooms']
  /** Search filters carried over so BHS sees the same criteria. */
  type: Criteria['type']
  facilities: Criteria['facilities']
  adults: number
  children: number
  fullName: string
  email: string
  /** ISO code: several countries share one dialling code */
  phoneCountry: string
  phone: string
  language: Lang | ''
  organisation: string
  /** Companies: where the travellers will work */
  officeAddress: string
  area: AreaId | ''
  budget: string
  budgetPer: (typeof PERIODS)[number]
  rooms: number
  staggered: boolean
  /** When the guests arrive, in the visitor's words. No names. */
  arrivals: string
  allocation: string
  billing: (typeof BILLING)[number]
  billingNotes: string
  breakfast: (typeof BREAKFAST)[number]
  vip: boolean
  transport: boolean
  meeting: boolean
  meals: boolean
  /** Name of the hospital or clinic only, to look nearby. Nothing medical is ever asked. */
  hospital: string
  stepFree: boolean
  relativeRoom: boolean
  kitchen: boolean
  parking: boolean
  cot: boolean
  separateBeds: boolean
  sameFloor: boolean
  access: string
  notes: string
  /** Sent from the extended stays page */
  longStay: boolean
}

export const EMPTY_ENQUIRY: Enquiry = {
  profile: '', kind: '', property: '', category: '', bed: '', group: false, bedrooms: '', type: '', facilities: [], checkIn: '', checkOut: '', flexible: false, unsure: false, duration: '', adults: 1, children: 0,
  fullName: '', email: '', phoneCountry: 'BE', phone: '', language: '', organisation: '', officeAddress: '', area: '', budget: '', budgetPer: 'month',
  rooms: 2, staggered: false, arrivals: '', allocation: '', billing: 'none', billingNotes: '', breakfast: '', vip: false, hospital: '', stepFree: false, relativeRoom: false, kitchen: false, parking: false, transport: false, meeting: false, meals: false, cot: false, separateBeds: false, sameFloor: false, access: '', notes: '', longStay: false,
}

/** Merge a link's query (search criteria, property, profile) into the current draft. Absent keys leave the draft alone. */
export function prefill(draft: Enquiry, q: URLSearchParams): Enquiry {
  const next = { ...draft }
  const c = readCriteria(q)
  const property = findProperty(q.get('property'))
  const profile = q.get('profile') as ProfileId | null
  // A search without a chosen property ("other options") clears any earlier selection
  if (q.has('kind')) Object.assign(next, { kind: c.kind, property: '', category: '', bed: '' })
  if (q.has('has') || q.has('type')) Object.assign(next, { type: c.type, facilities: c.facilities })
  if (property) {
    const category = findCategory(property.slug, q.get('category')) ?? categoryForBedrooms(property.slug, q.get('bedrooms'))
    const bed = q.get('bed')
    Object.assign(next, { property: property.slug, kind: property.kind, category: category?.id ?? '', bed: category?.bedChoice && (bed === 'double' || bed === 'twin') ? bed : '' })
    if (category?.bedrooms !== undefined) next.bedrooms = category.bedrooms
  }
  if (q.get('group') === '1') next.group = true
  if (profile && PROFILES.includes(profile)) next.profile = profile
  if (c.checkIn || c.unsure) Object.assign(next, { checkIn: c.checkIn || draft.checkIn, checkOut: c.checkOut, unsure: c.unsure, duration: c.duration })
  if (q.has('flexible')) next.flexible = c.flexible
  if (c.bedrooms !== '' && !next.category) next.bedrooms = c.bedrooms
  if (c.area) next.area = c.area
  if (c.guests && c.guests !== draft.adults + draft.children) Object.assign(next, { adults: c.guests, children: 0 })
  return next
}

/** Delegations always travel as a group. Anyone else can say so. */
export const isGroup = (e: Enquiry) => e.group || e.profile === 'embassies'

export type FieldError = 'checkIn' | 'checkOut' | 'duration' | 'fullName' | 'reach' | 'email' | 'phone' | 'budget'
export type Errors = Partial<Record<'checkIn' | 'checkOut' | 'duration' | 'fullName' | 'email' | 'phone' | 'budget', FieldError>>

export function validateStay(e: Enquiry): Errors {
  const errors: Errors = {}
  if (!e.checkIn) errors.checkIn = 'checkIn'
  if (e.unsure) {
    if (!e.duration) errors.duration = 'duration'
  } else if (!e.checkOut) errors.checkOut = 'checkOut'
  return errors
}

const emailSchema = z.email()
export function validateReach(e: Enquiry): Errors {
  const errors: Errors = {}
  const email = e.email.trim()
  const phone = e.phone.replace(/[\s().\-/]/g, '')
  if (e.fullName.trim().length < 2) errors.fullName = 'fullName'
  // The client brief asks for a name plus at least one way to reply
  if (!email && !phone) errors.email = 'reach'
  if (email && !emailSchema.safeParse(email).success) errors.email = 'email'
  if (phone && !/^\d{6,13}$/.test(phone)) errors.phone = 'phone'
  if (e.budget.trim() && !/^\d+([.,]\d{1,2})?$/.test(e.budget.replace(/\s/g, ''))) errors.budget = 'budget'
  return errors
}

const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
export function makeReference() {
  const bytes = crypto.getRandomValues(new Uint8Array(6))
  return `BHS-DEMO-${Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join('')}`
}
