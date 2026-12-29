import { countryName, type Field, type Options } from '../clients/schema'
import { TIERS, type Tier } from '../cms/model'
import { KIND_NAMES, PROPERTY_KINDS, type PartnerType } from './model'

export const LANGUAGES: Options = [['fr', 'French'], ['en', 'English'], ['nl', 'Dutch'], ['ar', 'Arabic'], ['other', 'Another language']]
/** Asked from everyone, before the questions of each partner type. */
export const BASIC: Field[] = [
  { key: 'fullName', label: 'Your full name', required: true },
  { key: 'email', label: 'Email address', type: 'email', required: true, hint: 'You sign in with this address.' },
  { key: 'phone', label: 'Phone number', type: 'tel', required: true },
  { key: 'country', label: 'Country', type: 'country', required: true },
  { key: 'language', label: 'Preferred language', type: 'select', options: LANGUAGES, required: true },
]
/** Checked by BHS during the registration. Once approved, only BHS can have them changed. */
export const IDENTITY: Record<PartnerType, Field[]> = {
  individual: [
    { key: 'legalName', label: 'Legal full name', required: true },
    { key: 'address', label: 'Address', required: true },
    { key: 'authority', label: 'You are', type: 'select', options: [['owner', 'The owner'], ['manager', 'Managing for the owner']], required: true },
  ],
  company: [
    { key: 'companyName', label: 'Legal name of the company', required: true },
    { key: 'regNo', label: 'Company registration number', required: true },
    { key: 'address', label: 'Company address', required: true },
    { key: 'website', label: 'Company website (optional)', type: 'url' },
  ],
}
export const CONTACT: Record<PartnerType, Field[]> = {
  individual: [{ key: 'contactInfo', label: 'Other contact details (optional)', hint: 'For example another number, or the best time to call.' }],
  company: [
    { key: 'contactPerson', label: 'Contact person', required: true },
    { key: 'businessEmail', label: 'Business email', type: 'email', required: true },
  ],
}
export const fieldsOf = (type: PartnerType) => [...BASIC, ...IDENTITY[type], ...CONTACT[type]]
export const contactFields = (type: PartnerType) => [...BASIC, ...CONTACT[type]]

export const FACILITIES: Options = [
  ['kitchen', 'Kitchen'], ['wifi', 'Wi-Fi'], ['lift', 'Lift'], ['parking', 'Parking'], ['washer', 'Washing machine'], ['dishwasher', 'Dishwasher'], ['air', 'Air conditioning'], ['tv', 'Television'], ['desk', 'Desk'],
  ['reception', 'Reception'], ['restaurant', 'Restaurant'], ['breakfast', 'Breakfast room'], ['fitness', 'Fitness room'], ['meeting', 'Meeting room'], ['terrace', 'Terrace or garden'],
]
export const PROPERTY_FIELDS: { title: string; note?: string; fields: Field[] }[] = [
  { title: 'Basic information', fields: [
    { key: 'name', label: 'Property name', required: true },
    { key: 'kind', label: 'Property type', type: 'select', options: PROPERTY_KINDS.map((k) => [k, KIND_NAMES[k]] as const), required: true },
    { key: 'otherKind', label: 'Describe the type', when: 'isOther', required: true, hint: 'BHS decides whether it accepts another type.' },
    { key: 'description', label: 'Description', type: 'area', required: true },
  ] },
  { title: 'Location', fields: [
    { key: 'address', label: 'Address', required: true },
    { key: 'city', label: 'City', required: true },
    { key: 'country', label: 'Country', type: 'country', required: true },
    { key: 'area', label: 'Neighbourhood' },
  ] },
  { title: 'Contact on site', note: 'For BHS only, to prepare arrivals.', fields: [
    { key: 'contactName', label: 'Contact name', required: true },
    { key: 'contactPhone', label: 'Contact phone', type: 'tel', required: true },
    { key: 'contactEmail', label: 'Contact email', type: 'email' },
  ] },
  { title: 'Size and facilities', note: 'Leave empty what you are not sure about. BHS never guesses a missing fact.', fields: [
    { key: 'bedrooms', label: 'Number of bedrooms', type: 'number' },
    { key: 'bathrooms', label: 'Number of bathrooms', type: 'number' },
    { key: 'guests', label: 'Maximum occupancy', type: 'number', required: true },
    { key: 'size', label: 'Surface area in m²', type: 'number' },
    { key: 'facilities', label: 'Facilities', type: 'multi', options: FACILITIES },
    { key: 'access', label: 'Accessibility', type: 'area', hint: 'For example steps, lift width or step-free access.' },
  ] },
  { title: 'Stay rules and services', fields: [
    { key: 'checkIn', label: 'Check-in', required: true, hint: 'For example from 15:00, with key handover on site.' },
    { key: 'checkOut', label: 'Check-out', required: true },
    { key: 'housekeeping', label: 'Housekeeping', type: 'area' },
    { key: 'services', label: 'Additional services', type: 'area' },
  ] },
]
export const ALL_PROPERTY_FIELDS = PROPERTY_FIELDS.flatMap((s) => s.fields)
export const TIER_NAMES: Record<Tier, string> = { studio: 'Studio', one: 'One-bedroom apartment', two: 'Two-bedroom apartment', three: 'Three-bedroom apartment', double: 'Double or twin room', superior: 'Superior room', suite: 'Suite' }
export const TIER_LIST = [...TIERS.apartment, ...TIERS.hotel]
export const UNIT_FIELDS: Field[] = [
  { key: 'name', label: 'Category name', required: true, hint: 'For example Standard Double Room or Studio.' },
  { key: 'tier', label: 'Category type', type: 'select', options: TIER_LIST.map((t) => [t, TIER_NAMES[t]] as const), required: true },
  { key: 'count', label: 'Number of identical units', type: 'number', required: true },
  { key: 'guests', label: 'Maximum occupancy', type: 'number', required: true },
  { key: 'bedrooms', label: 'Number of bedrooms', type: 'number' },
  { key: 'bathrooms', label: 'Number of bathrooms', type: 'number' },
  { key: 'size', label: 'Surface area in m²', type: 'number' },
  { key: 'beds', label: 'Beds', hint: 'For example one double bed or two single beds.' },
  { key: 'text', label: 'Description', type: 'area' },
]
/** What the reader sees. Labels and options are translated by the screen. */
export function rawValue(f: Field, v = ''): string | string[] {
  if (!v) return ''
  if (f.type === 'country') return countryName(v)
  if (f.type === 'multi') return v.split(',').map((x) => f.options!.find(([k]) => k === x)?.[1] ?? x)
  if (f.type === 'select') return [f.options!.find(([k]) => k === v)?.[1] ?? v]
  return v
}
