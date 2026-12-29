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
    [c.extended.stay, e.longStay && c.common.yes],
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
  const professional = e.profile === 'companies' || e.profile === 'embassies'
  const group = isGroup(e)
  // National trunk zero is dropped after a country code, except in Italy
  const phone = fullNumber(e.phoneCountry, e.phone)
  const reach = [
    [professional ? t.mainContact : t.fullName, e.fullName.trim()],
    [t.email, e.email.trim()],
    [t.phone, phone],
    [t.language, e.language && t.languages[e.language]],
    [e.profile === 'companies' ? t.companyName : e.profile === 'embassies' ? t.embassyName : t.organisation, (professional || group || !e.profile) && e.organisation.trim()],
    [t.officeAddress, e.profile === 'companies' && e.officeAddress.trim()],
    [t.billing, e.profile === 'companies' && !group && e.billing === 'organisation' && t.billingOptions.organisation],
    [t.area, e.area && area(e.area)],
    [t.budget, e.budget.trim() && `${e.budget.trim()} € ${t.per[e.budgetPer]}`],
    [d.form.groupTitle, group && has(n('rooms', e.rooms), e.staggered && t.staggered, e.transport && t.transport, e.vip && t.vip, e.meeting && d.form.meeting, e.meals && d.form.meals)],
    [t.arrivals, group && e.arrivals.trim()],
    [t.allocation, group && e.allocation.trim()],
    [t.billing, group && has(t.billingOptions[e.billing], e.billingNotes.trim())],
    [d.form.breakfast, group && e.kind !== 'apartment' && e.breakfast && d.form.breakfastOptions[e.breakfast]],
    [t.hospital, e.profile === 'patients' && e.hospital.trim()],
    [t.needs, e.profile === 'patients' ? has(e.stepFree && c.facts.stepFree, e.relativeRoom && t.relativeRoom) : e.profile === 'families' && has(e.kitchen && t.kitchen, e.separateBeds && t.separateBeds, e.cot && t.cot, e.parking && t.parking, e.sameFloor && t.sameFloor)],
    [t.access, e.access.trim()],
    [t.notes.replace(/\s*[?؟]$/, ''), e.notes.trim()],
  ]
  const keep = (rows: (string | false | undefined)[][]) => rows.filter((r): r is [string, string] => !!r[1])
  return { stay: keep(stay), reach: keep(reach), phone }
}

export function Rows({ rows }: { rows: [string, string][] }) {
  return <dl>{rows.map(([k, v]) => <div key={k} className="border-b border-line py-2.5"><dt className="text-sm text-muted">{k}</dt><dd className="break-words font-semibold text-navy"><bdi>{v}</bdi></dd></div>)}</dl>
}
