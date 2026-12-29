import { day } from '../clients/schema'
import { fromISO, toISO } from '../utils/dates'
import { addDays } from 'date-fns'
import type { Change, Content, Db, OfficialPrice, Price, Proposal, Range, Submission, Unit } from './model'
import { ALL_PROPERTY_FIELDS, fieldsOf, rawValue, UNIT_FIELDS } from './schema'

/* ---------- availability ---------- */
export const nextDay = (iso: string, n = 1) => toISO(addDays(fromISO(iso), n))
type Calendar = Db['calendar']
/** Approved number of free units on one day. Undefined: BHS has approved nothing for this day. */
export function officialFree(calendar: Calendar, unitId: string, iso: string): number | undefined {
  for (let i = calendar.length - 1; i >= 0; i--) { const r = calendar[i]; if (r.unitId === unitId && iso >= r.from && iso <= r.to) return r.free }
  return undefined
}
export const proposedFree = (ranges: Range[], iso: string) => ranges.findLast((r) => iso >= r.from && iso <= r.to)?.free
export interface Segment { from: string; to: string; before?: number; after: number }
/** Old and new value for every group of days, so both sides compare the same thing. */
export function segments(calendar: Calendar, unitId: string, ranges: Range[]): Segment[] {
  const days = [...new Set(ranges.flatMap((r) => { const list: string[] = []; for (let x = r.from; x <= r.to; x = nextDay(x)) list.push(x); return list }))].sort()
  const out: Segment[] = []
  for (const iso of days) {
    const [before, after] = [officialFree(calendar, unitId, iso), proposedFree(ranges, iso)!]
    const prev = out.at(-1)
    if (prev && prev.before === before && prev.after === after && nextDay(prev.to) === iso) prev.to = iso
    else out.push({ from: iso, to: iso, before, after })
  }
  return out
}

export const segmentsOf = (calendar: Calendar, s: Submission): Segment[] => s.segments ?? segments(calendar, s.unitId!, s.proposed.ranges ?? [])

/* ---------- prices ---------- */
export const EMPTY_PRICE: Price = { nightly: '', weekly: '', monthly: '', longStay: '', longFrom: '', seasons: [], cleaning: '', extras: '', taxes: '', cancellation: '' }
const ofUnit = (prices: OfficialPrice[], unitId: string) => prices.filter((p) => p.unitId === unitId)
/** The approved price in force today: the one with the latest effective date that has been reached. */
export const activePrice = (prices: OfficialPrice[], unitId: string, now: string) => ofUnit(prices, unitId).filter((p) => p.from <= now).sort((a, b) => a.from.localeCompare(b.from) || a.at.localeCompare(b.at)).at(-1)
export const comingPrice = (prices: OfficialPrice[], unitId: string, now: string) => ofUnit(prices, unitId).filter((p) => p.from > now).sort((a, b) => a.from.localeCompare(b.from) || b.at.localeCompare(a.at))[0]
export const PRICE_ROWS: [Exclude<keyof Price, 'seasons'>, string][] = [
  ['nightly', 'Price per night'], ['weekly', 'Price per week'], ['monthly', 'Price per month'], ['longStay', 'Long-stay price per month'], ['longFrom', 'Long stay, from how many nights'],
  ['cleaning', 'Cleaning fee'], ['extras', 'Additional charges'], ['taxes', 'Applicable taxes'], ['cancellation', 'Cancellation conditions'],
]
export const isMoney = (k: string) => ['nightly', 'weekly', 'monthly', 'longStay', 'cleaning'].includes(k)
export const cleanAmount = (v: string) => v.replace(/\s/g, '').replace(',', '.')
export const isAmount = (v: string) => /^\d{1,6}(\.\d{1,2})?$/.test(cleanAmount(v))

/* ---------- comparisons ---------- */
/** One line of a comparison. Parts are translated one by one when they come from a list of options. */
export interface Diff { label: string; sub?: string; before: string | string[]; after: string | string[]; same: boolean }
const line = (label: string, before: string | string[], after: string | string[], sub?: string): Diff => ({ label, sub, before, after, same: String(before) === String(after) })
export function diffFields(type: 'individual' | 'company', before: Record<string, string> | undefined, after: Record<string, string>) {
  return fieldsOf(type).map((f) => line(f.label, rawValue(f, before?.[f.key]), rawValue(f, after[f.key])))
}
export function diffContent(before: Content | undefined, after: Content): Diff[] {
  const rows = ALL_PROPERTY_FIELDS.map((f) => line(f.label, rawValue(f, before?.fields[f.key]), rawValue(f, after.fields[f.key])))
  const unit = (u: Unit | undefined, key: string) => rawValue(UNIT_FIELDS.find((f) => f.key === key)!, (u as unknown as Record<string, string> | undefined)?.[key])
  for (const u of [...after.units, ...(before?.units ?? []).filter((b) => !after.units.some((a) => a.id === b.id))]) {
    const [b, a] = [before?.units.find((x) => x.id === u.id), after.units.find((x) => x.id === u.id)]
    for (const f of UNIT_FIELDS) rows.push(line(f.label, unit(b, f.key), unit(a, f.key), u.name))
  }
  return rows.filter((r) => String(r.before) || String(r.after))
}
const seasons = (p?: Price) => (p?.seasons ?? []).map((s) => `${s.name}, ${day(s.from)} – ${day(s.to)}, € ${s.nightly}`)
export function diffPrice(before: Price | undefined, after: Price): Diff[] {
  return [...PRICE_ROWS.map(([k, label]) => line(label, amount(k, before?.[k]), amount(k, after[k]))), line('Seasonal prices', seasons(before).join('\n'), seasons(after).join('\n'))].filter((r) => String(r.before) || String(r.after))
}
export const amount = (k: string, v = '') => (v && isMoney(k) ? `€ ${v}` : v)

/** What is approved now and would be replaced. */
export function approvedNow(d: Pick<Db, 'properties' | 'prices' | 'calendar'>, s: Submission, now: string): Proposal | undefined {
  if (s.before) return s.before
  if (s.kind === 'change') { const live = d.properties.find((p) => p.id === s.propertyId)?.live; return live && { content: live } }
  if (s.kind === 'price') { const p = activePrice(d.prices, s.unitId!, now); return p && { price: p.price, from: p.from } }
  return undefined
}
/** Short lines for the history. */
export function changesOf(diffs: Diff[]): Change[] {
  const flat = (v: string | string[]) => (Array.isArray(v) ? v.join(', ') : v)
  return diffs.filter((r) => !r.same).slice(0, 20).map((r) => ({ label: r.label, before: flat(r.before), after: flat(r.after) }))
}
