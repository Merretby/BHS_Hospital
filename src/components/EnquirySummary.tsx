import { fullNumber } from '../data/countries'
import { findCategory } from '../data/details'
import { findProperty } from '../data/properties'
import { useI18n } from '../i18n'
import { nightsBetween } from '../utils/dates'
import { isGroup, type Enquiry } from '../utils/enquiry'

/** Rows for the live summary and the confirmation screen. Only what the visitor actually chose. */
export function useSummary(e: Enquiry) {
  const { c, d, n, date, nameOf, area } = useI18n()
  const t = c.contact
  const property = findProperty(e.property)
  const category = findCategory(e.property, e.category)
  const nights = nightsBetween(e.checkIn, e.checkOut)
  const has = (...v: (string | false | undefined)[]) => v.filter(Boolean).join(', ')
  const stay = [
    [t.who.replace(/\s*[?؟]$/, ''), e.profile && c.who.profiles[e.profile].name],
    [c.dates.checkIn, date(e.checkIn)],
    [c.dates.checkOut, e.unsure ? has(c.dates.openEnd, e.duration && c.dates.durations[e.duration]) : e.checkOut && `${date(e.checkOut)} (${n('nights', nights)})`],
    [c.dates.dates, e.flexible && c.dates.flexible],
    [c.search.guests, has(n('adults', e.adults), e.children > 0 && n('children', e.children))],
    [t.kind, e.kind && c.acc.tabs[e.kind]],
    [t.property, property && nameOf(property)],
    [e.kind && d.form.category[e.kind], category && d.categories[category.id].name],
    [d.bed.title, category?.bedChoice && e.bed && d.bed[e.bed]],
    [t.bedrooms, !category && e.bedrooms !== '' && e.kind !== 'hotel' && n('bedrooms', e.bedrooms)],
    [c.acc.facilities, e.kind !== 'hotel' && has(e.type && c.facts.types[e.type], ...e.facilities.map((f) => c.facts[f]))],
  ]
  // National trunk zero is dropped after a country code, except in Italy
  const phone = fullNumber(e.phoneCountry, e.phone)
  const reach = [
    [t.fullName, e.fullName.trim()],
    [t.email, e.email.trim()],
    [t.phone, phone],
    [t.language, e.language && t.languages[e.language]],
    [t.organisation, e.organisation.trim()],
    [t.area, e.area && area(e.area)],
    [t.budget, e.budget.trim() && `${e.budget.trim()} € ${t.per[e.budgetPer]}`],
    [d.form.groupTitle, isGroup(e) && has(n('rooms', e.rooms), e.staggered && t.staggered, t.billingOptions[e.billing], e.meeting && d.form.meeting, e.meals && d.form.meals, e.transport && t.transport)],
    [t.family, e.profile === 'families' && has(e.cot && t.cot, e.separateBeds && t.separateBeds, e.sameFloor && t.sameFloor)],
    [t.access, e.access.trim()],
    [t.notes.replace(/\s*[?؟]$/, ''), e.notes.trim()],
  ]
  const keep = (rows: (string | false | undefined)[][]) => rows.filter((r): r is [string, string] => !!r[1])
  return { stay: keep(stay), reach: keep(reach), phone }
}

export function Rows({ rows }: { rows: [string, string][] }) {
  return <dl>{rows.map(([k, v]) => <div key={k} className="border-b border-line py-2.5"><dt className="text-sm text-muted">{k}</dt><dd className="break-words font-semibold text-navy"><bdi>{v}</bdi></dd></div>)}</dl>
}
