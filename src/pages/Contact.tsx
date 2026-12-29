import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useEnquiry } from '../context/EnquiryContext'
import { categoriesOf, findCategory } from '../data/details'
import { findProperty, PROPERTIES } from '../data/properties'
import { fill, LANGS, useI18n } from '../i18n'
import type { Kind } from '../types'
import { AREAS } from '../utils/criteria'
import { BILLING, BREAKFAST, isGroup, PERIODS, prefill, PROFILES, validateReach, validateStay, type Enquiry, type Errors } from '../utils/enquiry'
import { DateFields, DateToggles } from '../components/StayFields'
import { DirectContact, Opt, ReachFields, Select, SendFailed, SubmitNotice, TextField, useSending } from '../components/EnquiryFields'
import { Rows, useSummary } from '../components/EnquirySummary'
import { Seo } from '../components/Seo'
import { btn, Button, ButtonLink, Check, Img, KeyTag, PageHead, Stepper, WhatsAppIcon, WhatsAppLink } from '../components/ui'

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
          <div className="wrap grid grid-cols-1 items-start gap-10 pb-16 sm:pb-24 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-14">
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
        <p className="font-semibold text-navy">{c.contact.guestText}</p>
        <WhatsAppLink kind="guest" className="link mt-3 inline-flex min-h-11 items-center gap-2"><WhatsAppIcon />{c.home.stayWa}</WhatsAppLink>
      </div>
    </aside>
  )
}

function EnquiryForm({ failOnce }: { failOnce: { current: boolean } }) {
  const { c, d, n, nameOf, area } = useI18n()
  const { step, draft: e, update, goTo, complete } = useEnquiry()
  const t = c.contact
  const [errors, setErrors] = useState<Errors>({})
  const heading = useRef<HTMLHeadingElement>(null)
  const { status, send, busy } = useSending(() => {
    complete()
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, failOnce)
  const { stay } = useSummary(e)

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
    send()
  }
  const text = (k: 'organisation' | 'officeAddress' | 'hospital' | 'arrivals' | 'allocation' | 'billingNotes' | 'budget' | 'access' | 'notes', label: string, more: { rows?: number; hint?: string; strongHint?: boolean; attrs?: Record<string, string> } = {}) => <TextField k={k} label={label} value={e} onChange={patch} errors={errors} {...more} />
  /** Organisations name a main contact. Private guests give their own name. */
  const professional = e.profile === 'companies' || e.profile === 'embassies'
  const group = isGroup(e)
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
              <div className="sm:col-span-2"><Select id="property" label={t.property} value={e.property} onChange={(v) => patch({ property: v, category: '', bed: '', ...(v ? { kind: findProperty(v)!.kind } : {}) })} options={[['', t.propertyAny], ...options.map((p) => [p.slug, nameOf(p)] as [string, string])]} /></div>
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
            <ReachFields value={e} onChange={patch} errors={errors} nameLabel={professional ? t.mainContact : undefined} />
            <div className="grid gap-5 sm:grid-cols-2">
              <Select id="language" label={<>{t.language}<Opt /></>} value={e.language} onChange={(v) => patch({ language: v as Enquiry['language'] })} options={[['', t.none], ...LANGS.map((l) => [l, t.languages[l]] as [string, string])]} />
              {(professional || group || !e.profile) && text('organisation', e.profile === 'companies' ? t.companyName : e.profile === 'embassies' ? t.embassyName : t.organisation, { attrs: { autoComplete: 'organization' } })}
              {e.profile === 'companies' && <div className="sm:col-span-2">{text('officeAddress', t.officeAddress)}</div>}
            </div>
            {e.profile === 'companies' && !group && <div><Check label={t.centralBilling} checked={e.billing === 'organisation'} onChange={(on) => patch({ billing: on ? 'organisation' : 'none' })} /><p className="text-sm text-muted">{t.billingInfo}</p></div>}
          </div>

          {group && (
            <Group title={d.form.groupTitle}>
              <p className="mb-5 text-[0.95rem]">{fill(d.form.guestsNote, { guests: n('guests', e.adults + e.children) })}</p>
              <div className="grid gap-5 sm:grid-cols-2">
                <Stepper id="rooms" label={t.roomsCount} value={e.rooms} min={1} max={60} onChange={(rooms) => patch({ rooms })} />
                {e.kind !== 'apartment' && <Select id="breakfast" label={<>{d.form.breakfast}<Opt /></>} hint={d.form.breakfastHint} value={e.breakfast} onChange={(v) => patch({ breakfast: v as Enquiry['breakfast'] })} options={BREAKFAST.map((b) => [b, d.form.breakfastOptions[b]])} />}
                <div className="sm:col-span-2">{text('arrivals', t.arrivals, { rows: 2, hint: t.arrivalsHint })}</div>
                <div className="sm:col-span-2">{text('allocation', t.allocation, { rows: 2 })}</div>
                <Select id="billing" label={t.billing} value={e.billing} onChange={(v) => patch({ billing: v as Enquiry['billing'] })} options={BILLING.map((b) => [b, t.billingOptions[b]])} />
                {text('billingNotes', t.billingNotes)}
              </div>
              <p className="mt-2 text-sm text-muted">{t.billingInfo}</p>
              <div className="mt-4 flex flex-wrap gap-x-8"><Check label={t.transport} checked={e.transport} onChange={(transport) => patch({ transport })} /><Check label={t.vip} checked={e.vip} onChange={(vip) => patch({ vip })} /><Check label={d.form.meeting} checked={e.meeting} onChange={(meeting) => patch({ meeting })} /><Check label={d.form.meals} checked={e.meals} onChange={(meals) => patch({ meals })} /></div>
              <p className="mt-2 text-sm text-muted">{d.group.note}</p>
            </Group>
          )}
          {(e.profile === 'families' || e.profile === 'patients') && (
            <Group title={t.needs}>
              {e.profile === 'patients' && <div className="mb-3">{text('hospital', t.hospital, { hint: t.hospitalHint })}</div>}
              <div className="flex flex-wrap gap-x-8">
                {(e.profile === 'patients' ? [['stepFree', c.facts.stepFree], ['relativeRoom', t.relativeRoom]] as const : [['kitchen', t.kitchen], ['separateBeds', t.separateBeds], ['cot', t.cot], ['parking', t.parking], ['sameFloor', t.sameFloor]] as const).map(([k, label]) => <Check key={k} label={label} checked={e[k]} onChange={(on) => patch({ [k]: on })} />)}
              </div>
              <p className="mt-1 text-sm text-muted">{t.needsNote}</p>
            </Group>
          )}

          <Group title={t.prefs}>
            <div className="grid gap-5 sm:grid-cols-2">
              <div className="sm:col-span-2"><Select id="area" label={<>{t.area}<Opt /></>} value={e.area} onChange={(v) => patch({ area: v as Enquiry['area'] })} options={[['', c.acc.areaAny], ...AREAS.map((a) => [a, area(a)] as [string, string])]} /></div>
              {text('budget', t.budget, { attrs: { inputMode: 'decimal', dir: 'ltr' } })}
              <Select id="budgetPer" label={t.budgetPer} value={e.budgetPer} onChange={(v) => patch({ budgetPer: v as Enquiry['budgetPer'] })} options={PERIODS.map((p) => [p, t.per[p]])} />
              <div className="sm:col-span-2">{text('access', t.access, { rows: 2, hint: t.accessHint })}</div>
              <div className="sm:col-span-2">{text('notes', t.notes, { rows: 3, hint: t.noSensitive, strongHint: true })}</div>
            </div>
          </Group>

          {status === 'failed' && <SendFailed />}
          <div className="border-t border-line pt-7">
            <SubmitNotice />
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

function Success() {
  const { c } = useI18n()
  const { sent, restart } = useEnquiry()
  const s = c.contact.success
  const data = useMemo(() => sent!.data, [sent])
  const { stay, reach, phone } = useSummary(data)
  const title = useRef<HTMLHeadingElement>(null)
  useEffect(() => title.current?.focus({ preventScroll: true }), [])
  return (
    <div className="wrap max-w-5xl pb-16 sm:pb-24 pt-12 sm:pt-20">
      <h1 ref={title} tabIndex={-1} className="h1 max-w-3xl outline-none">{s.title}</h1>
      <p className="lead mt-5 max-w-2xl">{s.text}</p>
      <div className="mt-9 grid items-center gap-6 rounded-2xl bg-navy p-6 text-ivory sm:grid-cols-[auto_1fr] sm:gap-12 sm:p-8">
        <p><span className="block text-sm text-champagne">{s.reference}</span><bdi dir="ltr" className="font-serif text-2xl sm:text-3xl">{sent!.reference}</bdi></p>
        <p className="font-semibold">{s.confirm}</p>
      </div>
      <p className="mt-3 text-sm text-muted">{s.demo} <Link to={`/admin/enquiries/${sent!.reference}`} className="link">{s.demoAdmin}</Link></p>
      {phone && !data.email.trim() && <div className="mt-8 border-s-2 border-champagne ps-5"><p>{s.phoneOnly}</p><DirectContact /></div>}
      <h2 className="h2 mb-6 mt-14">{c.contact.summary}</h2>
      <div className="grid gap-x-12 border-t border-line sm:grid-cols-2"><Rows rows={stay} /><Rows rows={reach} /></div>
      <h2 className="h2 mb-6 mt-14">{s.nextTitle}</h2>
{/* Only the first step is done. The next ones are taken by BHS, then by the client, then by BHS again. */}
      <ol className="grid gap-x-4 sm:grid-cols-5">
        {s.next.map((x, i) => (
          <li key={x} aria-current={i === 0 ? 'step' : undefined} className="flex gap-4 max-sm:pb-5 sm:block">
            <span className="flex items-center max-sm:flex-col" aria-hidden><KeyTag className={i ? 'bg-champagne-soft' : ''}>{i + 1}</KeyTag>{i < s.next.length - 1 && <span className="flex-1 bg-champagne max-sm:w-px sm:h-px" />}</span>
            <span className={`block sm:mt-3 sm:pe-3 ${i ? '' : 'font-semibold text-navy'}`}>{x}{i === 0 && <span className="block text-sm font-normal text-muted">{s.now}</span>}</span>
          </li>
        ))}
      </ol>
      <div className="mt-12 flex flex-wrap gap-4"><ButtonLink to="/accommodation">{s.browse}</ButtonLink><button type="button" className={btn('outline')} onClick={restart}>{s.again}</button></div>
    </div>
  )
}
