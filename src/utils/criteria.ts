import type { AreaId, Facility, Kind, Property, PropertyType } from '../types'
import { PROPERTIES } from '../data/properties'
import { cleanDate } from './dates'

export const AREAS: AreaId[] = ['louise', 'european-quarter', 'city-centre', 'saint-gilles', 'ixelles', 'sablon']
/** Neighbourhoods with at least one address of this kind */
export const areasOf = (kind: Kind) => AREAS.filter((a) => PROPERTIES.some((p) => p.kind === kind && p.area === a))
export const TYPES: PropertyType[] = ['studio', 'apartment', 'duplex']
export const FACILITIES: Facility[] = ['kitchen', 'lift', 'stepFree', 'parking']
export const DURATIONS = ['w1', 'w2', 'm1', 'm3', 'm6', 'long', 'unknown'] as const
export type Duration = (typeof DURATIONS)[number]
export const SORTS = ['recommended', 'small', 'large', 'name'] as const
export type Sort = (typeof SORTS)[number]

export interface StayDates {
  checkIn: string
  checkOut: string
  flexible: boolean
  unsure: boolean
  duration: Duration | ''
}

export interface Criteria extends StayDates {
  kind: Kind
  area: AreaId | ''
  /** 0 = any */
  guests: number
  bedrooms: 0 | 1 | 2 | 3 | ''
  type: PropertyType | ''
  facilities: Facility[]
  sort: Sort
}

export const EMPTY_CRITERIA: Criteria = {
  kind: 'apartment', area: '', checkIn: '', checkOut: '', flexible: false, unsure: false, duration: '', guests: 0, bedrooms: '', type: '', facilities: [], sort: 'recommended',
}

const oneOf = <T extends string>(list: readonly T[], v: string | null): T | '' => (list as readonly string[]).includes(v ?? '') ? (v as T) : ''

/** The URL is the single source of truth for search, so links, reloads and language changes keep it. */
export function readCriteria(q: URLSearchParams): Criteria {
  const checkIn = cleanDate(q.get('in'))
  const out = cleanDate(q.get('out'))
  const unsure = q.get('unsure') === '1'
  const bedrooms = q.get('bedrooms')
  const guests = Number(q.get('guests'))
  return {
    kind: q.get('kind') === 'hotel' ? 'hotel' : 'apartment',
    area: oneOf(AREAS, q.get('area')),
    checkIn,
    checkOut: !unsure && checkIn && out > checkIn ? out : '',
    flexible: q.get('flexible') === '1',
    unsure,
    duration: unsure ? oneOf(DURATIONS, q.get('duration')) : '',
    guests: Number.isInteger(guests) && guests > 0 && guests <= 20 ? guests : 0,
    bedrooms: bedrooms && /^[0-3]$/.test(bedrooms) ? (Number(bedrooms) as 0 | 1 | 2 | 3) : '',
    type: oneOf(TYPES, q.get('type')),
    facilities: FACILITIES.filter((f) => (q.get('has') ?? '').split(',').includes(f)),
    sort: oneOf(SORTS, q.get('sort')) || 'recommended',
  }
}

export function writeCriteria(c: Criteria): string {
  const q = new URLSearchParams()
  const put = (k: string, v: string | number | false) => {
    if (v !== '' && v !== false) q.set(k, String(v))
  }
  put('kind', c.kind === 'hotel' && 'hotel')
  put('area', c.area)
  put('in', c.checkIn)
  put('out', c.unsure ? '' : c.checkOut)
  put('flexible', c.flexible && '1')
  put('unsure', c.unsure && '1')
  put('duration', c.unsure ? c.duration : '')
  put('guests', c.guests || '')
  put('bedrooms', c.bedrooms)
  put('type', c.type)
  put('has', c.facilities.join(','))
  put('sort', c.sort !== 'recommended' && c.sort)
  return q.toString()
}

export const withQuery = (path: string, query: string) => (query ? `${path}?${query}` : path)

type Verdict = 'match' | 'ask' | 'no'

/** A residence with several apartment sizes offers a studio if one of them has no separate bedroom. Duplexes are only known apartment by apartment. */
const typeMatches = (p: Property, type: PropertyType) =>
  p.type ? p.type === type : !p.bedroomOptions || type === 'duplex' ? undefined : type === 'studio' ? p.bedroomOptions.includes(0) : p.bedroomOptions.some((b) => b > 0)

/** `ask` = a criterion concerns a fact BHS has not verified yet. We neither claim a match nor hide it silently. */
export function evaluate(p: Property, c: Criteria): Verdict {
  if (p.kind !== c.kind || (c.area && p.area !== c.area)) return 'no'
  if (c.kind === 'hotel') return 'match'
  const checks: (boolean | undefined)[] = []
  if (c.guests) checks.push(p.guests === undefined ? undefined : p.guests >= c.guests)
  if (c.bedrooms !== '') checks.push(p.bedroomOptions ? p.bedroomOptions.includes(c.bedrooms) : p.bedrooms === undefined ? undefined : p.bedrooms === c.bedrooms)
  if (c.type) checks.push(typeMatches(p, c.type))
  for (const f of c.facilities) checks.push(p[f])
  if (checks.includes(false)) return 'no'
  return checks.includes(undefined) ? 'ask' : 'match'
}

export function search(c: Criteria, nameOf: (p: Property) => string, locale: string) {
  const list = [...PROPERTIES]
  // Unknown bedroom counts always sort last
  const size = (p: Property, missing: number) => p.bedrooms ?? missing
  if (c.sort === 'small') list.sort((a, b) => size(a, 99) - size(b, 99))
  if (c.sort === 'large') list.sort((a, b) => size(b, -1) - size(a, -1))
  if (c.sort === 'name') list.sort((a, b) => nameOf(a).localeCompare(nameOf(b), locale))
  return { matches: list.filter((p) => evaluate(p, c) === 'match'), toAsk: list.filter((p) => evaluate(p, c) === 'ask') }
}
