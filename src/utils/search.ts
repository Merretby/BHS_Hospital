import type { AmenityId, Booking, LocationId, Property, PropertyType, SearchParams } from '../types'
import { isLocationId } from '../data/locations'
import { defaultStay, isISODate, nightsBetween, todayISO } from './dates'
import { isAvailable } from './availability'

export const DESTINATION_ALL = 'brussels'

export function parseSearch(sp: URLSearchParams): SearchParams & { hasDates: boolean } {
  const ci = sp.get('checkIn')
  const co = sp.get('checkOut')
  const hasDates = isISODate(ci) && isISODate(co) && nightsBetween(ci, co) > 0
  const int = (k: string, def: number, min: number, max: number) => {
    const v = parseInt(sp.get(k) ?? '', 10)
    return Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : def
  }
  const dest = sp.get('destination') ?? DESTINATION_ALL
  return {
    destination: dest === DESTINATION_ALL || isLocationId(dest) ? dest : DESTINATION_ALL,
    checkIn: hasDates ? ci! : '',
    checkOut: hasDates ? co! : '',
    adults: int('adults', 2, 1, 16),
    children: int('children', 0, 0, 10),
    rooms: int('rooms', 1, 1, 5),
    work: sp.get('work') === '1',
    hasDates,
  }
}

export function searchToQuery(s: Partial<SearchParams>): string {
  const q = new URLSearchParams()
  if (s.destination) q.set('destination', s.destination)
  if (s.checkIn && s.checkOut) {
    q.set('checkIn', s.checkIn)
    q.set('checkOut', s.checkOut)
  }
  if (s.adults !== undefined) q.set('adults', String(s.adults))
  if (s.children !== undefined) q.set('children', String(s.children))
  if (s.rooms !== undefined) q.set('rooms', String(s.rooms))
  if (s.work) q.set('work', '1')
  return q.toString()
}

export type SortKey = 'recommended' | 'priceAsc' | 'priceDesc' | 'rating' | 'bedrooms'
export type BedOpt = 'studio' | 'b1' | 'b2' | 'b3'
export type BathOpt = 'b1' | 'b2'
export type CapOpt = 'c1' | 'c2' | 'c3'

export interface Filters {
  min: number | null
  max: number | null
  types: PropertyType[]
  beds: BedOpt[]
  baths: BathOpt[]
  cap: CapOpt[]
  amen: AmenityId[]
  locs: LocationId[]
  avail: boolean
  sort: SortKey
}

export const EMPTY_FILTERS: Filters = { min: null, max: null, types: [], beds: [], baths: [], cap: [], amen: [], locs: [], avail: false, sort: 'recommended' }
const LIST_KEYS = ['types', 'beds', 'baths', 'cap', 'amen', 'locs'] as const

export function parseFilters(sp: URLSearchParams): Filters {
  const list = <T extends string>(k: string) => (sp.get(k)?.split(',').filter(Boolean) ?? []) as T[]
  const num = (k: string) => {
    const v = parseInt(sp.get(k) ?? '', 10)
    return Number.isFinite(v) && v >= 0 ? v : null
  }
  const sort = sp.get('sort') as SortKey | null
  return {
    min: num('min'), max: num('max'),
    types: list('types'), beds: list('beds'), baths: list('baths'), cap: list('cap'), amen: list('amen'), locs: list('locs'),
    avail: sp.get('avail') === '1',
    sort: sort && ['recommended', 'priceAsc', 'priceDesc', 'rating', 'bedrooms'].includes(sort) ? sort : 'recommended',
  }
}

export function writeFilters(sp: URLSearchParams, f: Filters) {
  const next = new URLSearchParams(sp)
  const put = (k: string, v: string | null) => (v === null ? next.delete(k) : next.set(k, v))
  for (const k of LIST_KEYS) put(k, f[k].length ? f[k].join(',') : null)
  put('min', f.min !== null ? String(f.min) : null)
  put('max', f.max !== null ? String(f.max) : null)
  put('avail', f.avail ? '1' : null)
  put('sort', f.sort !== 'recommended' ? f.sort : null)
  return next
}

export const activeFilterCount = (f: Filters) =>
  LIST_KEYS.reduce((n, k) => n + f[k].length, 0) + (f.min !== null ? 1 : 0) + (f.max !== null ? 1 : 0) + (f.avail ? 1 : 0)

const bedMatch = (p: Property, o: BedOpt) => (o === 'studio' ? p.bedrooms === 0 : o === 'b1' ? p.bedrooms === 1 : o === 'b2' ? p.bedrooms === 2 : p.bedrooms >= 3)
const bathMatch = (p: Property, o: BathOpt) => (o === 'b1' ? p.bathrooms === 1 : p.bathrooms >= 2)
const capMatch = (p: Property, o: CapOpt) => (o === 'c1' ? p.maxGuests <= 2 : o === 'c2' ? p.maxGuests >= 3 && p.maxGuests <= 4 : p.maxGuests >= 5)

export interface ResultItem {
  property: Property
  available: boolean
}

/** Applies the search (destination, party size, dates) and the sidebar filters. */
export function runSearch(all: Property[], s: SearchParams & { hasDates: boolean }, f: Filters, bookings: Booking[]): ResultItem[] {
  const guestsPerUnit = Math.ceil((s.adults + s.children) / Math.max(1, s.rooms))
  const items = all
    .filter((p) => s.destination === DESTINATION_ALL || p.neighbourhood === s.destination)
    .filter((p) => p.maxGuests >= guestsPerUnit)
    .filter((p) => (f.min === null || p.price >= f.min) && (f.max === null || p.price <= f.max))
    .filter((p) => !f.types.length || f.types.includes(p.type))
    .filter((p) => !f.beds.length || f.beds.some((o) => bedMatch(p, o)))
    .filter((p) => !f.baths.length || f.baths.some((o) => bathMatch(p, o)))
    .filter((p) => !f.cap.length || f.cap.some((o) => capMatch(p, o)))
    .filter((p) => f.amen.every((a) => p.amenities.includes(a)))
    .filter((p) => !f.locs.length || f.locs.includes(p.neighbourhood))
    .map((p) => ({ property: p, available: s.hasDates ? isAvailable(p, s.checkIn, s.checkOut, bookings) && s.checkIn >= todayISO() : true }))
    .filter((r) => !f.avail || r.available)

  const score = (p: Property) => p.rating * 10 + (p.featured ? 8 : 0) + Math.min(p.reviews, 200) / 40
  const sorters: Record<SortKey, (a: Property, b: Property) => number> = {
    recommended: (a, b) => score(b) - score(a),
    priceAsc: (a, b) => a.price - b.price,
    priceDesc: (a, b) => b.price - a.price,
    rating: (a, b) => b.rating - a.rating || b.reviews - a.reviews,
    bedrooms: (a, b) => b.bedrooms - a.bedrooms || b.maxGuests - a.maxGuests,
  }
  // available apartments first, then the chosen order
  return items.sort((a, b) => Number(b.available) - Number(a.available) || sorters[f.sort](a.property, b.property))
}

export const fallbackStay = defaultStay
