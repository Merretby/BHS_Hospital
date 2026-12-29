import type { Equipment, FacilityId, GroupId, ServiceId, Status } from '../data/details'
import type { Facts, AreaId, Kind, Lang, Photo } from '../types'

export type Texts = Partial<Record<Lang, Record<string, string>>>
/** Every content document has the same shape: texts by language and key, plus its own data. */
export interface DocValue<D = unknown> {
  texts: Texts
  data: D
  /** Texts whose other languages changed since they were last checked */
  review?: Partial<Record<Lang, string[]>>
}

export interface PropertyData extends Facts {
  slug: string
  kind: Kind
  name: string
  area: AreaId
  order: number
  active: boolean
  /** official: checked against the establishment's own information. demo: still to be validated. */
  source: 'official' | 'demo'
  photos: Photo[]
  hero?: string
  bedroomOptions?: number[]
  address?: string
  keys?: { name: string; address: string; photo: string }
  services: { id: ServiceId; status: Status }[]
  facilities: { id: FacilityId; status: Status; photo: string }[]
  groupPhoto?: string
}

export const TIERS = { apartment: ['studio', 'one', 'two', 'three'], hotel: ['double', 'superior', 'suite'] } as const
export type Tier = (typeof TIERS)[Kind][number]
export const TIER_GROUP: Record<Tier, GroupId> = { studio: 'apartments', one: 'apartments', two: 'apartments', three: 'apartments', double: 'double', superior: 'superior', suite: 'suite' }
export const TIER_BEDROOMS: Partial<Record<Tier, 0 | 1 | 2 | 3>> = { studio: 0, one: 1, two: 2, three: 3 }

export interface CategoryData {
  id: string
  property: string
  tier: Tier
  order: number
  active: boolean
  guests?: number
  sizeFrom?: number
  bathrooms?: number
  bedChoice?: boolean
  equipment: Equipment[]
  photos: Photo[]
}

export interface Promo { id: string; on: boolean; image: string; link: string }
/** One picture of the homepage banner. link: the page it opens, or empty */
export interface Slide { id: string; image: string; link: string }
export const BANNER_SECONDS = [4, 6, 8, 10] as const
export const BANNER_MAX = 10
export interface Stat { id: string; value: string }
export const FAQ_CATEGORIES = ['booking', 'arrival', 'stay', 'other'] as const
export type FaqCategory = (typeof FAQ_CATEGORIES)[number]
export interface FaqItem { id: string; category: FaqCategory }
export interface PageData { images?: Record<string, string>; featured?: string[]; banner?: Slide[]; bannerSeconds?: number; promos?: Promo[]; stats?: Stat[]; items?: FaqItem[] }
export interface ContactData { email: string; officePhone: string; mobilePhone: string; address: string }
export interface SettingsData { siteName: string; logo: string; defaultLang: Lang; languages: Lang[]; social: Record<string, string> }

export const PAGE_IDS = ['home', 'about', 'who', 'services', 'extended', 'contact', 'faq', 'settings'] as const
export type PageId = (typeof PAGE_IDS)[number]
export type DocId = PageId | `property:${string}` | `category:${string}`

export const ROLES = ['super', 'content', 'property', 'reservations'] as const
export type Role = (typeof ROLES)[number]
export const PERMS = ['properties', 'categories', 'enquiries', 'clients', 'partners', 'partnerReview', 'media', 'content', 'translations', 'publish', 'users', 'activity', 'settings'] as const
export type Perm = (typeof PERMS)[number]
export const ROLE_PERMS: Record<Role, readonly Perm[]> = {
  super: PERMS,
  content: ['partners', 'media', 'content', 'translations', 'publish', 'activity'],
  property: ['properties', 'categories', 'clients', 'partners', 'partnerReview', 'media', 'publish', 'activity'],
  reservations: ['enquiries', 'clients', 'partners', 'activity'],
}
export interface User { id: string; name: string; email: string; role: Role; active: boolean; perms: Perm[]; lastLogin?: string }

export interface LogEntry { id: string; user: string; action: string; module: string; target: string; at: string; demo?: boolean }
/** Library information about a photo. Built-in photos start from cms/seeds.ts. */
export interface MediaInfo {
  name: string
  alt: Partial<Record<Lang, string>>
  source: string
  credit: string
  official: boolean
  room: Photo['room']
  hidden?: boolean
  uploadedAt?: string
}
