import type { Property } from '../types'

/**
 * Two sorts of entries:
 *  - `name` set  → establishments listed in the client PDFs. Only the neighbourhood is given
 *    (public information, to be confirmed by BHS). Everything else stays undefined.
 *  - `sample`    → illustrative listings used to demonstrate search and filters.
 *    Those with an entry in details.ts have verified facts, official photos and a full page.
 * Photos outside a property folder are representative stock photography.
 */
export const BASE_PROPERTIES: Property[] = [
  {
    slug: 'thon-residence-florence', kind: 'apartment', name: 'Thon Residence Florence', area: 'louise', 
    guests: 6, bedroomOptions: [0, 1, 2, 3], kitchen: true, lift: true, parking: true, wifi: true,
    photos: [{ id: 'florence/two-dining', room: 'dining' }],
  },
  {
    slug: 'sample-one-bedroom-louise', kind: 'apartment', sample: true, area: 'louise', type: 'apartment',
    bedrooms: 1, guests: 2, size: 52, beds: 'double', bathrooms: 1, floor: 3, kitchen: true, lift: true, stepFree: false, parking: false, internalStairs: false, laundry: 'private', wifi: true,
    photos: [{ id: 'living-mirror', room: 'living' }, { id: 'bedroom-oak', room: 'bedroom' }],
  },
  {
    slug: 'sample-two-bedroom-european-quarter', kind: 'apartment', sample: true, area: 'european-quarter', type: 'apartment',
    bedrooms: 2, guests: 4, size: 84, beds: 'doubleTwin', bathrooms: 2, floor: 2, kitchen: true, lift: true, stepFree: true, parking: true, internalStairs: false, laundry: 'private', wifi: true,
    photos: [{ id: 'living-tan', room: 'living' }, { id: 'kitchen-island', room: 'kitchen' }, { id: 'bedroom-white', room: 'bedroom' }],
  },
  { slug: 'thon-residence-parnasse', kind: 'apartment', name: 'Thon Residence Parnasse', area: 'european-quarter', photos: [{ id: 'living-beige', room: 'living' }] },
  {
    slug: 'sample-studio-city-centre', kind: 'apartment', sample: true, area: 'city-centre', type: 'studio',
    bedrooms: 0, guests: 2, size: 34, beds: 'double', bathrooms: 1, floor: 4, kitchen: true, lift: true, stepFree: true, parking: false, internalStairs: false, laundry: 'shared', wifi: true,
    photos: [{ id: 'studio-yellow', room: 'living' }],
  },
  {
    slug: 'sample-three-bedroom-duplex-ixelles', kind: 'apartment', sample: true, area: 'ixelles', type: 'duplex',
    bedrooms: 3, guests: 6, size: 128, beds: 'doubleTwinTwin', bathrooms: 2, floor: 5, kitchen: true, lift: true, stepFree: false, parking: true, internalStairs: true, laundry: 'private', wifi: true,
    photos: [{ id: 'living-open', room: 'living' }, { id: 'stairs', room: 'stairs' }, { id: 'bathroom-tub', room: 'bathroom' }],
  },
  { slug: 'thon-residence-eu', kind: 'apartment', name: 'Thon Residence EU', area: 'european-quarter', photos: [{ id: 'living-bright', room: 'living' }] },
  {
    slug: 'sample-three-bedroom-european-quarter', kind: 'apartment', sample: true, area: 'european-quarter', type: 'apartment',
    bedrooms: 3, guests: 6, size: 112, beds: 'doubleTwinTwin', bathrooms: 2, floor: 1, kitchen: true, lift: true, stepFree: true, parking: true, internalStairs: false, laundry: 'private', wifi: true,
    photos: [{ id: 'living-sunny', room: 'living' }, { id: 'dining-green', room: 'dining' }],
  },
  { slug: 'residence-agenda', kind: 'apartment', name: 'Résidence Agenda', area: 'saint-gilles', photos: [{ id: 'living-parquet', room: 'living' }] },
  {
    slug: 'sample-studio-ixelles', kind: 'apartment', sample: true, area: 'ixelles', type: 'studio',
    bedrooms: 0, guests: 1, size: 28, beds: 'sofa', bathrooms: 1, floor: 2, kitchen: true, lift: false, stepFree: false, parking: false, internalStairs: false, laundry: 'shared', wifi: true,
    photos: [{ id: 'living-loft', room: 'living' }],
  },
  {
    slug: 'sample-one-bedroom-sablon', kind: 'apartment', sample: true, area: 'sablon', type: 'apartment',
    bedrooms: 1, guests: 3, size: 58, beds: 'double', bathrooms: 1, floor: 0, kitchen: true, lift: false, stepFree: true, parking: false, internalStairs: false, laundry: 'private', wifi: true,
    photos: [{ id: 'living-white', room: 'living' }, { id: 'bedroom-plants', room: 'bedroom' }],
  },
  {
    slug: 'sample-two-bedroom-saint-gilles', kind: 'apartment', sample: true, area: 'saint-gilles', type: 'apartment',
    bedrooms: 2, guests: 5, size: 90, beds: 'doubleTwin', bathrooms: 1, floor: 3, kitchen: true, lift: false, stepFree: false, parking: true, internalStairs: false, laundry: 'private', wifi: true,
    photos: [{ id: 'living-grey', room: 'living' }, { id: 'kitchen-black', room: 'kitchen' }, { id: 'bedroom-grey', room: 'bedroom' }],
  },
  {
    slug: 'thon-hotel-bristol-stephanie', kind: 'hotel', name: 'Thon Hotel Bristol Stephanie', area: 'louise', 
    photos: [{ id: 'bristol/superior-wide', room: 'hotelRoom' }],
  },
  { slug: 'stanhope-hotel-brussels', kind: 'hotel', name: 'Stanhope Hotel Brussels', area: 'european-quarter', photos: [{ id: 'hotel-classic', room: 'hotelRoom' }] },
  { slug: 'thon-hotel-brussels-city-centre', kind: 'hotel', name: 'Thon Hotel Brussels City Centre', area: 'city-centre', photos: [{ id: 'hotel-modern', room: 'hotelRoom' }] },
  { slug: 'thon-hotel-eu', kind: 'hotel', name: 'Thon Hotel EU', area: 'european-quarter', photos: [{ id: 'hotel-salon', room: 'lounge' }] },
  { slug: 'steigenberger', kind: 'hotel', name: 'Steigenberger Icon Wiltcher’s', area: 'louise', photos: [{ id: 'hotel-suite', room: 'hotelRoom' }] },
]

/** What the public site shows. Replaced by cms/store.ts with the published version. */
export let PROPERTIES: Property[] = BASE_PROPERTIES
export const setProperties = (list: Property[]) => { PROPERTIES = list }

export const findProperty = (slug?: string | null) => PROPERTIES.find((p) => p.slug === slug)
