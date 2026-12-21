import type { Photo, Room } from '../types'

/**
 * Full property pages. To add one:
 *  1. put its approved photos in public/images/<folder>/ and log them in docs/IMAGE-SOURCES.md
 *  2. describe it here
 *  3. add its texts to src/i18n/details/ (a missing translation fails the build)
 * Facts come from BHS_Hospitality_Fiches_Produits.pdf and the official property pages, read on 21.12.2026.
 * Leave a fact out when it is not verified: the page then shows it as pending.
 */
export type CategoryId = 'studio' | 'one-bedroom' | 'two-bedroom' | 'three-bedroom' | 'classic-double' | 'classic-family' | 'superior' | 'deluxe-sauna' | 'royal-suite'
export type GroupId = 'apartments' | 'double' | 'superior' | 'suite'
export type Equipment =
  | 'kitchen' | 'dishwasher' | 'washer' | 'dryer' | 'dining' | 'seating' | 'desk' | 'tv' | 'safe' | 'iron' | 'bathShower' | 'air' | 'fridge' | 'espresso' | 'sauna' | 'terrace' | 'livingRoom'
/** confirmed: BHS document and official page agree. validate: stated once. optional: paid. condition: depends on the offer. onsite: exists at the hotel, not automatically included. request: arranged by BHS. */
export type Status = 'confirmed' | 'validate' | 'optional' | 'condition' | 'onsite' | 'request'
export type ServiceId = 'internet' | 'housekeeping' | 'linen' | 'gym' | 'keys' | 'parking' | 'cleaning'
export type FacilityId = 'reception' | 'breakfast' | 'restaurant' | 'bar' | 'fitness' | 'meeting'
export type DetailSlug = 'thon-residence-florence' | 'thon-hotel-bristol-stephanie'

export interface Category {
  id: CategoryId
  bedrooms?: 0 | 1 | 2 | 3
  guests?: number
  /** Smallest surface area, in m² */
  sizeFrom?: number
  bathrooms?: number
  /** Guest can prefer one large bed or two separate beds */
  bedChoice?: boolean
  equipment: Equipment[]
  photos: Photo[]
}
export interface Place { name: string; address: string; photo: string }
export interface Detail {
  slug: DetailSlug
  hero: string
  /** The first five fill the mosaic */
  gallery: Photo[]
  groups: { id: GroupId; categories: Category[] }[]
  services?: { photo: Photo; items: { id: ServiceId; status: Status }[] }
  facilities?: { id: FacilityId; status: Status; photo: string }[]
  groupStays?: { photo: string }
  /** With `keys`, guests collect their keys in another building */
  arrival: { place: Place; keys?: Place }
}

const set = (folder: string, category: CategoryId | undefined, list: [string, Room][]): Photo[] => list.map(([id, room]) => ({ id: `${folder}/${id}`, room, category }))
const F = (c: CategoryId | undefined, ...l: [string, Room][]) => set('florence', c, l)
const B = (c: CategoryId | undefined, ...l: [string, Room][]) => set('bristol', c, l)

const APARTMENT: Equipment[] = ['kitchen', 'dishwasher', 'washer', 'dryer', 'dining', 'seating', 'desk', 'tv', 'safe', 'iron']
const ROOM: Equipment[] = ['bathShower', 'desk', 'air', 'fridge', 'espresso', 'tv', 'safe', 'iron']

const studio = F('studio', ['studio-view', 'living'], ['studio-living', 'kitchen'], ['studio-window', 'dining'])
const one = F('one-bedroom', ['one-living', 'living'], ['one-bedroom', 'bedroom'], ['one-dining', 'dining'], ['one-overview', 'stairs'], ['one-kitchen', 'kitchen'], ['one-bedroom-window', 'bedroom'])
const two = F('two-bedroom', ['two-living', 'living'], ['two-bedroom-double', 'bedroom'], ['two-bedroom-twin', 'bedroom'], ['two-dining', 'dining'], ['two-kitchen', 'kitchen'], ['two-bathroom', 'bathroom'])
const three = F('three-bedroom', ['three-stairs', 'stairs'], ['three-bedroom-double', 'bedroom'], ['three-bedroom-twin', 'bedroom'], ['three-living', 'living'], ['three-above', 'living'], ['three-kitchen', 'kitchen'], ['three-bathroom', 'bathroom'])

const double = B('classic-double', ['double-bed', 'hotelRoom'], ['double-room', 'hotelRoom'], ['double-view', 'hotelRoom'])
const family = B('classic-family', ['family-room', 'hotelRoom'], ['family-sofa', 'lounge'], ['family-sofabed', 'hotelRoom'])
const superior = B('superior', ['superior-room', 'hotelRoom'], ['superior-lounge', 'lounge'], ['superior-sofa', 'hotelRoom'], ['superior-wide', 'hotelRoom'])
const deluxe = B('deluxe-sauna', ['deluxe-sauna', 'sauna'], ['deluxe-entrance', 'sauna'])
const suite = B('royal-suite', ['suite-living', 'living'], ['suite-bedroom', 'bedroom'], ['suite-lounge', 'living'], ['suite-terrace', 'terrace'], ['suite-sauna', 'sauna'])
const hotel = B(undefined, ['reception', 'reception'], ['breakfast', 'breakfast'], ['restaurant', 'restaurant'], ['bar', 'bar'], ['fitness', 'fitness'], ['meeting-room', 'meeting'], ['lobby', 'lounge'], ['bar-lounge', 'bar'], ['breakfast-tray', 'breakfast'], ['meeting-hall', 'meeting'], ['facade', 'facade'])

const HOTEL: Place = { name: 'Thon Hotel Bristol Stephanie', address: 'Avenue Louise 91-93, 1050 Brussels', photo: 'bristol/facade' }
const all = (...lists: Photo[][]) => lists.flat()
/** Mosaic first, then everything else in category order. */
const gallery = (first: string[], photos: Photo[]) => [...first.map((id) => photos.find((p) => p.id === id)!), ...photos.filter((p) => !first.includes(p.id))]

export const DETAILS: Record<DetailSlug, Detail> = {
  'thon-residence-florence': {
    slug: 'thon-residence-florence',
    hero: 'florence/two-dining',
    gallery: gallery(
      ['florence/one-living', 'florence/three-living', 'florence/three-kitchen', 'florence/one-bedroom', 'florence/two-bathroom'],
      all(studio, one, two, three, F(undefined, ['garden', 'garden'], ['garden-path', 'garden'], ['terrace', 'terrace'])),
    ),
    groups: [{
      id: 'apartments',
      categories: [
        { id: 'studio', bedrooms: 0, guests: 2, bathrooms: 1, equipment: APARTMENT, photos: studio },
        { id: 'one-bedroom', bedrooms: 1, guests: 2, bathrooms: 1, equipment: APARTMENT, photos: one },
        { id: 'two-bedroom', bedrooms: 2, guests: 4, bathrooms: 1, equipment: APARTMENT, photos: two },
        { id: 'three-bedroom', bedrooms: 3, guests: 6, bathrooms: 2, equipment: APARTMENT, photos: three },
      ],
    }],
    services: {
      photo: { id: 'bristol/fitness', room: 'fitness' },
      items: [
        { id: 'internet', status: 'confirmed' }, { id: 'housekeeping', status: 'confirmed' }, { id: 'gym', status: 'confirmed' }, { id: 'keys', status: 'confirmed' },
        { id: 'linen', status: 'validate' }, { id: 'parking', status: 'optional' }, { id: 'cleaning', status: 'condition' },
      ],
    },
    arrival: { place: { name: 'Thon Residence Florence', address: 'Rue de Florence 1-11, 1000 Brussels', photo: 'florence/garden' }, keys: { ...HOTEL, photo: 'bristol/reception' } },
  },
  'thon-hotel-bristol-stephanie': {
    slug: 'thon-hotel-bristol-stephanie',
    hero: 'bristol/superior-wide',
    gallery: gallery(['bristol/superior-room', 'bristol/suite-living', 'bristol/reception', 'bristol/breakfast', 'bristol/bar'], all(double, family, superior, deluxe, suite, hotel)),
    groups: [
      {
        id: 'double',
        categories: [
          { id: 'classic-double', guests: 2, sizeFrom: 25, bathrooms: 1, bedChoice: true, equipment: ROOM, photos: double },
          { id: 'classic-family', guests: 4, sizeFrom: 35, bathrooms: 1, bedChoice: true, equipment: ['seating', ...ROOM], photos: family },
        ],
      },
      {
        id: 'superior',
        categories: [
          { id: 'superior', guests: 4, sizeFrom: 45, bathrooms: 1, bedChoice: true, equipment: ['seating', ...ROOM], photos: superior },
          { id: 'deluxe-sauna', guests: 4, sizeFrom: 45, bathrooms: 1, bedChoice: true, equipment: ['sauna', 'seating', ...ROOM], photos: deluxe },
        ],
      },
      { id: 'suite', categories: [{ id: 'royal-suite', guests: 4, sizeFrom: 115, bathrooms: 3, equipment: ['livingRoom', 'terrace', 'sauna', ...ROOM], photos: suite }] },
    ],
    facilities: [
      { id: 'reception', status: 'onsite', photo: 'bristol/reception' }, { id: 'breakfast', status: 'onsite', photo: 'bristol/breakfast' }, { id: 'restaurant', status: 'onsite', photo: 'bristol/restaurant' },
      { id: 'bar', status: 'onsite', photo: 'bristol/bar' }, { id: 'fitness', status: 'onsite', photo: 'bristol/fitness' }, { id: 'meeting', status: 'request', photo: 'bristol/meeting-room' },
    ],
    groupStays: { photo: 'bristol/meeting-hall' },
    arrival: { place: HOTEL },
  },
}

export const findDetail = (slug?: string | null): Detail | undefined => (slug && Object.hasOwn(DETAILS, slug) ? DETAILS[slug as DetailSlug] : undefined)
export const categoriesOf = (slug?: string | null): Category[] => findDetail(slug)?.groups.flatMap((g) => g.categories) ?? []
export const findCategory = (slug?: string | null, id?: string | null) => categoriesOf(slug).find((c) => c.id === id)
/** A search for two bedrooms opens Florence with the two-bedroom apartment selected. */
export const categoryForBedrooms = (slug: string, bedrooms: string | number | null) => (bedrooms === '' || bedrooms === null ? undefined : categoriesOf(slug).find((c) => String(c.bedrooms) === String(bedrooms)))
