import type { Property } from '../types'

/**
 * Establishments listed in the client PDFs. Only the neighbourhood is given (public information, to be confirmed by BHS).
 * Everything else stays undefined, and the pages leave it out. Those with an entry in details.ts have verified facts, official photos and a full page.
 * Photos outside a property folder are representative stock photography.
 */
export const BASE_PROPERTIES: Property[] = [
  {
    slug: 'thon-residence-florence', kind: 'apartment', name: 'Thon Residence Florence', area: 'louise', 
    guests: 6, bedroomOptions: [0, 1, 2, 3], kitchen: true, lift: true, wifi: true,
    photos: [{ id: 'florence/two-dining', room: 'dining' }],
  },
  { slug: 'thon-residence-parnasse', kind: 'apartment', name: 'Thon Residence Parnasse', area: 'european-quarter', photos: [{ id: 'living-beige', room: 'living' }] },
  { slug: 'thon-residence-eu', kind: 'apartment', name: 'Thon Residence EU', area: 'european-quarter', photos: [{ id: 'living-bright', room: 'living' }] },
  { slug: 'residence-agenda', kind: 'apartment', name: 'Résidence Agenda', area: 'saint-gilles', photos: [{ id: 'living-parquet', room: 'living' }] },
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
