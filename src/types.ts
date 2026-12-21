import type { CategoryId } from './data/details'

export type Lang = 'en' | 'fr' | 'ar'
export type Kind = 'apartment' | 'hotel'
export type AreaId = 'louise' | 'european-quarter' | 'city-centre' | 'saint-gilles' | 'ixelles' | 'sablon'
export type PropertyType = 'studio' | 'apartment' | 'duplex'
export type Facility = 'kitchen' | 'lift' | 'stepFree' | 'parking'
export type Room = 'living' | 'dining' | 'kitchen' | 'bedroom' | 'bathroom' | 'stairs' | 'hotelRoom' | 'lounge'
  | 'reception' | 'breakfast' | 'restaurant' | 'bar' | 'fitness' | 'meeting' | 'sauna' | 'terrace' | 'garden' | 'facade'
export type ProfileId = 'companies' | 'embassies' | 'patients' | 'families'
export type BedConfig = 'double' | 'doubleTwin' | 'doubleTwinTwin' | 'sofa'

/** Ids with a folder (`florence/…`) are official photos of that property. The others are representative. */
export interface Photo { id: string; room: Room; category?: CategoryId }
export const isOfficial = (photoId: string) => photoId.includes('/')

/**
 * Every fact is optional on purpose. `undefined` means "not verified yet":
 * the UI hides it or lists it as pending, and never guesses.
 */
export interface Facts {
  bedrooms?: 0 | 1 | 2 | 3
  guests?: number
  size?: number
  beds?: BedConfig
  bathrooms?: number
  floor?: number
  type?: PropertyType
  kitchen?: boolean
  lift?: boolean
  stepFree?: boolean
  parking?: boolean
  internalStairs?: boolean
  laundry?: 'private' | 'shared'
  wifi?: boolean
}

export interface Property extends Facts {
  slug: string
  kind: Kind
  /** Real establishment named in the client brief. Absent for sample listings. */
  name?: string
  /** Sample listing with invented, clearly labelled characteristics. */
  sample?: boolean
  area: AreaId
  photos: Photo[]
  /** Establishment offering several sizes. `bedrooms` stays empty in that case. */
  bedroomOptions?: number[]
}
