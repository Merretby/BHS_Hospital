export type Lang = 'fr' | 'en' | 'ar'
export type Localized = Record<Lang, string>

export type LocationId =
  | 'city-centre'
  | 'european-quarter'
  | 'ixelles'
  | 'louise'
  | 'sablon'
  | 'etterbeek'
  | 'saint-gilles'

export type PropertyType = 'studio' | 'apartment' | 'serviced' | 'executive'
export type Category = 'studio' | 'oneBed' | 'twoBed' | 'family' | 'executive' | 'luxury'
export type CancellationPolicy = 'flexible' | 'moderate' | 'strict'

export type AmenityId =
  | 'wifi' | 'kitchen' | 'ac' | 'parking' | 'washer' | 'workspace' | 'gym' | 'pool' | 'balcony' | 'elevator'
  | 'dishwasher' | 'coffee' | 'oven' | 'linen' | 'blackout' | 'iron' | 'hairdryer' | 'towels' | 'bathtub'
  | 'rainShower' | 'toiletries' | 'smartTv' | 'heating' | 'desk' | 'printer' | 'secureEntry' | 'cleaning'
  | 'concierge' | 'airportTransfer' | 'luggage' | 'support' | 'crib'

export type PoiId =
  | 'grandPlace' | 'centralStation' | 'midiStation' | 'berlaymont' | 'parliament' | 'cinquantenaire'
  | 'flagey' | 'louiseMetro' | 'sablonSquare' | 'royalPalace' | 'magritte' | 'horta' | 'atomium'
  | 'airport' | 'manneken' | 'tenbosch'

export interface Poi {
  id: PoiId
  minutes: number
  mode: 'walk' | 'metro' | 'car'
}

export interface Property {
  id: string
  slug: string
  name: string
  type: PropertyType
  category: Category
  neighbourhood: LocationId
  address: string
  images: string[]
  bedrooms: number
  bathrooms: number
  maxGuests: number
  size: number
  amenities: AmenityId[]
  price: number
  rating: number
  reviews: number
  cancellation: CancellationPolicy
  payAtProperty: boolean
  featured: boolean
  checkIn: string
  checkOut: string
  minNights: number
  short: Localized
  pois: Poi[]
  /** position on the illustrative Brussels map, in % of width/height */
  map: { x: number; y: number }
}

export interface SearchParams {
  destination: string
  checkIn: string
  checkOut: string
  adults: number
  children: number
  rooms: number
  work: boolean
}

export type CustomerType = 'individual' | 'corporate'
export type PaymentMethod = 'card' | 'property' | 'corporate'
export type Purpose = 'business' | 'leisure' | 'relocation' | 'other'

export interface GuestInfo {
  firstName: string
  lastName: string
  email: string
  phone: string
  country: string
  arrival: string
  requests: string
  purpose: Purpose
}

export interface CorporateInfo {
  company: string
  registration: string
  businessEmail: string
  address: string
  traveller: string
  reference: string
}

export interface PriceBreakdown {
  nights: number
  nightly: number
  accommodation: number
  discount: number
  discountRate: number
  cleaning: number
  cityTax: number
  serviceFee: number
  taxesAndFees: number
  total: number
}

export type BookingStatus = 'confirmed' | 'cancelled'

export interface Booking {
  reference: string
  propertyId: string
  checkIn: string
  checkOut: string
  adults: number
  children: number
  guest: GuestInfo
  customerType: CustomerType
  corporate?: CorporateInfo
  payment: PaymentMethod
  price: PriceBreakdown
  status: BookingStatus
  createdAt: string
  cancelledAt?: string
  demo: true
}
