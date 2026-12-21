import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { SITE, telHref } from '../config/site'
import { useEnquiry } from '../context/EnquiryContext'
import { fullNumber, splitInternational } from '../data/countries'
import { categoriesOf, findCategory } from '../data/details'
import { findProperty, PROPERTIES } from '../data/properties'
import { fill, LANGS, useI18n } from '../i18n'
import type { Kind } from '../types'
import { AREAS } from '../utils/criteria'
import { nightsBetween } from '../utils/dates'
import { BILLING, isGroup, PERIODS, prefill, PROFILES, validateReach, validateStay, type Enquiry, type Errors } from '../utils/enquiry'
import { DateFields, DateToggles, ErrorText } from '../components/StayFields'
import { CountryPicker } from '../components/CountryPicker'
import { Seo } from '../components/Seo'
import { btn, Button, ButtonLink, Check, Img, KeyTag, L, PageHead, Stepper, WhatsAppIcon, WhatsAppLink } from '../components/ui'

/** Rows for the live summary and the confirmation screen. Only what the visitor actually chose. */
function useSummary(e: Enquiry) {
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

function Rows({ rows }: { rows: [string, string][] }) {
  return <dl>{rows.map(([k, v]) => <div key={k} className="border-b border-line py-2.5"><dt className="text-sm text-muted">{k}</dt><dd className="break-words font-semibold text-navy"><bdi>{v}</bdi></dd></div>)}</dl>
}
const Group = ({ title, children }: { title: string; children: ReactNode }) => (
  <fieldset className="min-w-0 border-t border-line pt-7"><legend className="float-start mb-5 w-full font-serif text-xl text-navy">{title}</legend><div className="clear-both">{children}</div></fieldset>
)

export default function Contact() {
  const { c } = useI18n()
  const { sent } = useEnquiry()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const { update, restart } = useEnquiry()
  const failOnce = useRef(false)
  const query = params.toString()

  // Read the link once into the draft, then clean the address so a reload keeps later edits.
  useEffect(() => {
    if (!query) return
    const q = new URLSearchParams(query)
    if (q.get('simulate') === 'failure') failOnce.current = true
    if (sent) restart()
    update((d) => prefill(d, q))
    navigate(location.pathname, { replace: true, state: { keepScroll: true } })
  }, [query, navigate, update, restart, sent])

  return (
    <>
      <Seo {...c.meta.contact} />
      {sent && !query ? <Success /> : (
        <>
          <PageHead title={c.contact.title} lead={c.contact.lead} />
          <div className="wrap grid grid-cols-1 items-start gap-10 pb-24 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-14">
            <EnquiryForm failOnce={failOnce} />
            <Aside />
          </div>
        </>
      )}
    </>
  )
}

function Aside() {
  const { c } = useI18n()
  const { draft } = useEnquiry()
  const { stay } = useSummary(draft)
  return (
    <aside className="space-y-8 lg:sticky lg:top-28">
      <div className="card p-6 max-lg:hidden"><h2 className="mb-2 text-2xl">{c.contact.summary}</h2><Rows rows={stay} /></div>
      <div className="px-1">
        <h2 className="text-xl">{c.contact.directTitle}</h2>
        <p className="mt-1 text-[0.95rem]">{c.contact.directText}</p>
        <DirectContact />
      </div>
      <div className="rounded-xl bg-champagne-soft p-6">
        <h2 className="text-xl">{c.contact.guestTitle}</h2>
        <p className="mt-1 text-[0.95rem]">{c.contact.guestText}</p>
        <WhatsAppLink kind="guest" className="link mt-3 inline-flex min-h-11 items-center gap-2"><WhatsAppIcon />{c.home.stayWa}</WhatsAppLink>
      </div>
    </aside>
  )
}

function DirectContact() {
  const { c } = useI18n()
  return (
    <ul className="mt-3 space-y-1">
      <li><WhatsAppLink kind="new" className="link inline-flex min-h-11 items-center gap-2"><WhatsAppIcon /><bdi dir="ltr">{SITE.mobilePhone}</bdi></WhatsAppLink></li>
      <li>{c.common.office}: <a className="link inline-flex min-h-11 items-center" href={telHref(SITE.officePhone)}><bdi dir="ltr">{SITE.officePhone}</bdi></a></li>
      <li><a className="link inline-flex min-h-11 items-center" href={`mailto:${SITE.email}`}><bdi dir="ltr">{SITE.email}</bdi></a></li>
    </ul>
  )
}

function EnquiryForm({ failOnce }: { failOnce: { current: boolean } }) {
  const { c, d, n, nameOf, area } = useI18n()
  const { step, draft: e, update, goTo, complete } = useEnquiry()
  const t = c.contact
  const [errors, setErrors] = useState<Errors>({})
  const [status, setStatus] = useState<'idle' | 'sending' | 'failed'>('idle')
  const heading = useRef<HTMLHeadingElement>(null)
  const timer = useRef(0)
  // A ref, not state: two clicks in the same frame must not both get through
  const busy = useRef(false)
  const { stay } = useSummary(e)
  useEffect(() => () => clearTimeout(timer.current), [])

  const patch = (p: Partial<Enquiry>) => {
    update(p)
    // Clear only the messages the visitor is fixing
    setErrors((old) => {
      const next = { ...old }
      for (const k of Object.keys(p)) delete next[k as keyof Errors]
      if ('unsure' in p) {
        delete next.checkOut
        delete next.duration
      }
      if ('phone' in p && next.email === 'reach') delete next.email
      return next
    })
  }
  const change = (to: 1 | 2) => {
    setErrors({})
    goTo(to)
    requestAnimationFrame(() => {
      heading.current?.scrollIntoView({ block: 'center' })
      heading.current?.focus({ preventScroll: true })
    })
  }
  const fail = (found: Errors, prefix: string) => {
    setErrors(found)
    const first = Object.keys(found)[0]
    requestAnimationFrame(() => document.getElementById(`${prefix}-${first}`)?.focus())
  }
  const submit = (ev: FormEvent) => {
    ev.preventDefault()
    if (busy.current) return
    const stayErrors = validateStay(e)
    if (step === 1) return Object.keys(stayErrors).length ? fail(stayErrors, 'stay') : change(2)
    if (Object.keys(stayErrors).length) {
      goTo(1)
      return fail(stayErrors, 'stay')
    }
    const found = validateReach(e)
    if (Object.keys(found).length) return fail(found, 'reach')
    setErrors({})
    busy.current = true
    setStatus('sending')
    // Demo only: stands in for the network call. Add ?simulate=failure to the page address to see the error state.
    timer.current = window.setTimeout(() => {
      busy.current = false
      if (failOnce.current) {
        failOnce.current = false
        setStatus('failed')
        return
      }
      complete()
      window.scrollTo({ top: 0, behavior: 'instant' })
    }, 900)
  }

  const input = (k: 'fullName' | 'email' | 'organisation' | 'budget', props: Record<string, string>) => (
    <div>
      <label className="label" htmlFor={`reach-${k}`}>{t[k]}{k === 'fullName' && <Req />}{(k === 'organisation' || k === 'budget') && <Opt />}</label>
      <input id={`reach-${k}`} name={k} className="field" value={e[k]} onChange={(ev) => patch({ [k]: ev.target.value })} aria-invalid={!!errors[k as 'email']} aria-describedby={errors[k as 'email'] ? `reach-${k}-error` : undefined} {...props} />
      <ErrorText id={`reach-${k}-error`}>{errors[k as 'email'] && t.errors[errors[k as 'email']!]}</ErrorText>
    </div>
  )
  // A number typed or filled in with its code, such as +33 6…, sets the country by itself
  const setPhone = (phone: string, done = false) => {
    const found = splitInternational(phone, e.phoneCountry)
    patch(found && (done || found.rest.length > 3) ? { phoneCountry: found.iso, phone: found.rest } : { phone })
  }
  const Req = () => <span className="text-gold" aria-hidden> *</span>
  const Opt = () => <span className="font-normal text-muted"> ({c.common.optional})</span>
  const hasErrors = Object.values(errors).some(Boolean)
  const categories = categoriesOf(e.property)
  const category = findCategory(e.property, e.category)
  const options = PROPERTIES.filter((p) => !e.kind || p.kind === e.kind)

  return (
    <form id="enquiry" noValidate onSubmit={submit} className="card min-w-0 p-5 sm:p-10">
      <ol className="mb-9 grid grid-cols-2 gap-3">
        {([1, 2] as const).map((s) => (
          <li key={s} aria-current={s === step ? 'step' : undefined} className={`border-t-4 pt-3 text-sm sm:text-base ${s <= step ? 'border-navy text-navy' : 'border-line text-muted'} ${s === step ? 'font-semibold' : ''}`}>
            {s < step ? <button type="button" className="text-start hover:underline" onClick={() => change(1)}>{s}. {t.step1}</button> : <>{s}. {s === 1 ? t.step1 : t.step2}</>}
          </li>
        ))}
      </ol>
      <p className="text-sm text-gold">{fill(t.step, { n: step })}</p>
      <h2 ref={heading} tabIndex={-1} className="h2 outline-none">{step === 1 ? t.step1 : t.step2}</h2>
      <p className="mb-8 mt-2 text-sm text-muted">{d.form.required}</p>
      <p role="alert" className={hasErrors ? 'mb-7 rounded-lg border border-error/40 bg-error/5 px-4 py-3 font-semibold text-error' : 'sr-only'}>{hasErrors ? t.errors.summary : ''}</p>

      {step === 1 ? (
        <div className="space-y-9">
          <Group title={t.when}>
            <div className="max-w-xl"><DateFields required idPrefix="stay" value={e} onChange={patch} errors={errors} /></div>
            <div className="mt-3"><DateToggles value={e} onChange={patch} /></div>
          </Group>
          <Group title={t.guests}>
            <div className="grid max-w-2xl gap-5 sm:grid-cols-2 sm:gap-12">
              <Stepper id="adults" label={t.adults} value={e.adults} min={1} max={60} onChange={(adults) => patch({ adults })} />
              <Stepper id="children" label={t.children} hint={t.childrenHint} value={e.children} min={0} max={20} onChange={(children) => patch({ children })} />
            </div>
          </Group>
          <Group title={t.what}>
            <div className="grid gap-5 sm:grid-cols-2">
              <Select id="kind" label={t.kind} value={e.kind} onChange={(v) => patch({ kind: v as Kind | '', ...(findProperty(e.property)?.kind === v || !v ? {} : { property: '', category: '', bed: '' }) })} options={[['', t.kindAny], ['apartment', c.acc.tabs.apartment], ['hotel', c.acc.tabs.hotel]]} />
              {e.kind !== 'hotel' && !categories.length && <Select id="bedrooms" label={t.bedrooms} value={String(e.bedrooms)} onChange={(v) => patch({ bedrooms: v === '' ? '' : (Number(v) as 0) })} options={[['', c.search.bedroomsAny], ...[0, 1, 2, 3].map((b) => [String(b), n('bedrooms', b)] as [string, string])]} />}
              <div className="sm:col-span-2"><Select id="property" label={t.property} value={e.property} onChange={(v) => patch({ property: v, category: '', bed: '', ...(v ? { kind: findProperty(v)!.kind } : {}) })} options={[['', t.propertyAny], ...options.map((p) => [p.slug, p.sample ? `${nameOf(p)} (${c.common.sample})` : nameOf(p)] as [string, string])]} /></div>
              {categories.length > 0 && e.kind && (
                <div className="flex items-end gap-4 sm:col-span-2">
                  {category && <Img id={category.photos[0].id} alt="" sizes="112px" className="h-19 w-28 rounded-lg max-sm:hidden" />}
                  <div className="min-w-0 flex-1"><Select id="category" label={d.form.category[e.kind]} value={e.category} onChange={(v) => { const next = findCategory(e.property, v); patch({ category: next?.id ?? '', bed: next?.bedChoice ? e.bed : '', ...(next?.bedrooms !== undefined ? { bedrooms: next.bedrooms } : {}) }) }} options={[['', d.form.categoryAny], ...categories.map((k) => [k.id, d.categories[k.id].name] as [string, string])]} /></div>
                </div>
              )}
              {category?.bedChoice && <Select id="bed" label={d.bed.title} value={e.bed} onChange={(v) => patch({ bed: v as Enquiry['bed'] })} options={[['', d.bed.none], ['double', d.bed.double], ['twin', d.bed.twin]]} />}
            </div>
          </Group>
          <Group title={t.who}>
            <div className="grid gap-3 sm:grid-cols-2">
              {PROFILES.map((p) => (
                <label key={p} className="flex min-h-14 items-center gap-3 rounded-lg border border-[#cbc2ae] bg-white px-4 py-3 text-[0.95rem] leading-snug text-navy transition-colors hover:border-navy has-checked:border-navy has-checked:bg-champagne-soft has-focus-visible:outline-2 has-focus-visible:outline-gold">
                  <input type="radio" name="profile" className="check" checked={e.profile === p} onChange={() => patch({ profile: p })} />{c.who.profiles[p].name}
                </label>
              ))}
            </div>
            {e.profile !== 'embassies' && <div className="mt-3"><Check label={d.form.group} checked={e.group} onChange={(group) => patch({ group })} /></div>}
            {e.profile === 'patients' && <p className="mt-4 rounded-lg bg-champagne-soft px-4 py-3 text-[0.95rem]">{c.who.medicalNote}</p>}
          </Group>
          <div className="flex justify-end border-t border-line pt-7"><Button type="submit" className="w-full sm:w-auto sm:px-10">{t.next}</Button></div>
        </div>
      ) : (
        <div className="space-y-9">
          <details className="rounded-lg border border-line bg-ivory px-4 lg:hidden"><summary className="flex min-h-12 items-center font-semibold text-navy">{t.summary}</summary><Rows rows={stay} /><button type="button" className="link min-h-12" onClick={() => change(1)}>{c.common.edit}</button></details>
          <div className="space-y-5">
            {input('fullName', { autoComplete: 'name', required: 'true' })}
            <p className="text-[0.95rem]">{t.reachHint}</p>
            {input('email', { type: 'email', autoComplete: 'email', dir: 'ltr', inputMode: 'email' })}
            <div>
              <label className="label" htmlFor="reach-phone">{t.phone}</label>
              <div className="grid grid-cols-[8.2rem_minmax(0,1fr)] gap-3" dir="ltr">
                <CountryPicker id="reach-country" value={e.phoneCountry} onChange={(phoneCountry) => patch({ phoneCountry })} />
                <input id="reach-phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" className="field" value={e.phone} onChange={(ev) => setPhone(ev.target.value)} onBlur={() => setPhone(e.phone, true)} aria-invalid={!!errors.phone} aria-describedby={errors.phone ? 'reach-phone-error' : undefined} />
              </div>
              <ErrorText id="reach-phone-error">{errors.phone && t.errors[errors.phone]}</ErrorText>
            </div>
            <div className="grid gap-5 sm:grid-cols-2">
              <Select id="language" label={<>{t.language}<Opt /></>} value={e.language} onChange={(v) => patch({ language: v as Enquiry['language'] })} options={[['', t.none], ...LANGS.map((l) => [l, t.languages[l]] as [string, string])]} />
              {input('organisation', { autoComplete: 'organization' })}
            </div>
          </div>

          {isGroup(e) && (
            <Group title={d.form.groupTitle}>
              <p className="mb-5 text-[0.95rem]">{fill(d.form.guestsNote, { guests: n('guests', e.adults + e.children) })}</p>
              <div className="grid gap-6 sm:grid-cols-2 sm:gap-10">
                <Stepper id="rooms" label={t.roomsCount} value={e.rooms} min={1} max={60} onChange={(rooms) => patch({ rooms })} />
                <Select id="billing" label={t.billing} value={e.billing} onChange={(v) => patch({ billing: v as Enquiry['billing'] })} options={BILLING.map((b) => [b, t.billingOptions[b]])} />
              </div>
              <div className="mt-4 flex flex-wrap gap-x-8"><Check label={t.staggered} checked={e.staggered} onChange={(staggered) => patch({ staggered })} /><Check label={d.form.meeting} checked={e.meeting} onChange={(meeting) => patch({ meeting })} /><Check label={d.form.meals} checked={e.meals} onChange={(meals) => patch({ meals })} /><Check label={t.transport} checked={e.transport} onChange={(transport) => patch({ transport })} /></div>
            </Group>
          )}
          {e.profile === 'families' && (
            <Group title={t.family}><div className="flex flex-wrap gap-x-8"><Check label={t.cot} checked={e.cot} onChange={(cot) => patch({ cot })} /><Check label={t.separateBeds} checked={e.separateBeds} onChange={(separateBeds) => patch({ separateBeds })} /><Check label={t.sameFloor} checked={e.sameFloor} onChange={(sameFloor) => patch({ sameFloor })} /></div></Group>
          )}

          <Group title={t.prefs}>
            <div className="grid gap-5 sm:grid-cols-2">
              <div className="sm:col-span-2"><Select id="area" label={<>{t.area}<Opt /></>} value={e.area} onChange={(v) => patch({ area: v as Enquiry['area'] })} options={[['', c.acc.areaAny], ...AREAS.map((a) => [a, area(a)] as [string, string])]} /></div>
              {input('budget', { inputMode: 'decimal', dir: 'ltr' })}
              <Select id="budgetPer" label={t.budgetPer} value={e.budgetPer} onChange={(v) => patch({ budgetPer: v as Enquiry['budgetPer'] })} options={PERIODS.map((p) => [p, t.per[p]])} />
              {(['access', 'notes'] as const).map((k) => (
                <div key={k} className="sm:col-span-2">
                  <label className="label" htmlFor={`reach-${k}`}>{t[k]}<Opt /></label>
                  <textarea id={`reach-${k}`} rows={3} maxLength={500} className="field" value={e[k]} onChange={(ev) => patch({ [k]: ev.target.value })} aria-describedby={k === 'access' ? 'access-hint' : 'notes-hint'} />
                  <p id={`${k}-hint`} className={`mt-1.5 text-sm ${k === 'notes' ? 'font-semibold text-navy' : 'text-muted'}`}>{k === 'access' ? t.accessHint : t.noSensitive}</p>
                </div>
              ))}
            </div>
          </Group>

          {status === 'failed' && (
            <div role="alert" className="rounded-lg border border-error/40 bg-error/5 p-5"><p className="font-semibold text-error">{t.failTitle}</p><p className="mt-1">{t.failText}</p><DirectContact /></div>
          )}
          <div className="border-t border-line pt-7">
            <p className="text-[0.95rem]">{t.terms} <L to="/privacy-policy" className="link">{t.privacy}</L></p>
            <p className="mt-2 text-sm text-muted">{c.common.demoNote}</p>
            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
              <Button tone="outline" onClick={() => change(1)} disabled={status === 'sending'}>{t.back}</Button>
              <Button type="submit" disabled={status === 'sending'} className="sm:px-10">{status === 'sending' ? t.sending : status === 'failed' ? t.retry : t.submit}</Button>
            </div>
          </div>
        </div>
      )}
    </form>
  )
}

function Select({ id, label, value, onChange, options }: { id: string; label: ReactNode; value: string; onChange: (v: string) => void; options: [string, string][] }) {
  return (
    <div className="min-w-0">
      <label className="label" htmlFor={`f-${id}`}>{label}</label>
      <select id={`f-${id}`} className="field truncate" value={value} onChange={(e) => onChange(e.target.value)}>{options.map(([v, text]) => <option key={v} value={v}>{text}</option>)}</select>
    </div>
  )
}

function Success() {
  const { c } = useI18n()
  const { sent, restart } = useEnquiry()
  const s = c.contact.success
  const data = useMemo(() => sent!.data, [sent])
  const { stay, reach, phone } = useSummary(data)
  const title = useRef<HTMLHeadingElement>(null)
  useEffect(() => title.current?.focus({ preventScroll: true }), [])
  return (
    <div className="wrap max-w-5xl pb-24 pt-12 sm:pt-20">
      <h1 ref={title} tabIndex={-1} className="h1 max-w-3xl outline-none">{s.title}</h1>
      <p className="lead mt-5 max-w-2xl">{s.text}</p>
      <div className="mt-9 grid items-center gap-6 rounded-2xl bg-navy p-6 text-ivory sm:grid-cols-[auto_1fr] sm:gap-12 sm:p-8">
        <p><span className="block text-sm text-champagne">{s.reference}</span><bdi dir="ltr" className="font-serif text-2xl sm:text-3xl">{sent!.reference}</bdi></p>
        <p className="font-semibold">{s.confirm}</p>
      </div>
      <p className="mt-3 text-sm text-muted">{s.demo}</p>
      {phone && !data.email.trim() && <div className="mt-8 border-s-2 border-champagne ps-5"><p>{s.phoneOnly}</p><DirectContact /></div>}
      <h2 className="h2 mb-6 mt-14">{c.contact.summary}</h2>
      <div className="grid gap-x-12 border-t border-line sm:grid-cols-2"><Rows rows={stay} /><Rows rows={reach} /></div>
      <h2 className="h2 mb-6 mt-14">{s.nextTitle}</h2>
      <ol className="grid gap-6 sm:grid-cols-3">{s.next.map((x, i) => <li key={x} className="card p-5"><KeyTag>{i + 1}</KeyTag><p className="mt-4">{x}</p></li>)}</ol>
      <div className="mt-12 flex flex-wrap gap-4"><ButtonLink to="/accommodation">{s.browse}</ButtonLink><button type="button" className={btn('outline')} onClick={restart}>{s.again}</button></div>
    </div>
  )
}
