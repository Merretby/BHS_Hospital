import { useRef, useState, type FormEvent, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowRight, Check as Tick } from 'lucide-react'
import { ReachFields, Select, SendFailed, SubmitNotice, TextField, useSending } from '../components/EnquiryFields'
import { Seo } from '../components/Seo'
import { DateFields, DateToggles } from '../components/StayFields'
import { btn, Button, L, PageHead, Stepper } from '../components/ui'
import { useEnquiry } from '../context/EnquiryContext'
import { useI18n } from '../i18n'
import type { Kind } from '../types'
import { AREAS } from '../utils/criteria'
import { EMPTY_ENQUIRY, PERIODS, validateReach, validateStay, type Enquiry, type Errors } from '../utils/enquiry'

const LINKS = ['/who-we-serve#companies', '/accommodation', '/who-we-serve'] as const

export default function ExtendedStays() {
  const { c, img } = useI18n()
  const x = c.extended
  return (
    <>
      <Seo {...c.meta.extended} />
      <PageHead title={x.title} lead={x.lead} photo={img('extended.header', 'living-sunny')}>
        <a href="#extended-form" className={btn('gold', 'mt-6')}>{x.cta}</a>
      </PageHead>

      <section className="wrap py-10 sm:py-16">
        <h2 className="h2 max-w-3xl">{x.needsTitle}</h2>
        <div className="mt-6 grid gap-x-10 sm:mt-10 md:grid-cols-3">
          {x.needs.map((s, i) => (
            <article key={s.title} className="flex flex-col border-t border-line py-6">
              <h3 className="h3">{s.title}</h3>
              <p className="mb-3 mt-2">{s.text}</p>
              <L to={LINKS[i]} className="link mt-auto inline-flex min-h-11 items-center gap-2 self-start">{s.link}<ArrowRight className="size-4 rtl:-scale-x-100" aria-hidden /></L>
            </article>
          ))}
        </div>
      </section>

      <section className="frame">
        <div className="grid gap-10 rounded-2xl bg-navy px-6 py-10 text-ivory/85 sm:px-12 sm:py-16 lg:grid-cols-2 lg:gap-16 xl:px-20">
          <div>
            <h2 className="h2 text-ivory">{x.quoteTitle}</h2>
            <ul className="mt-6 grid gap-x-8 border-t border-ivory/20 sm:grid-cols-2">{x.quote.map((q) => <li key={q} className="flex gap-3 border-b border-ivory/20 py-3 text-ivory"><Tick className="mt-1 size-4 shrink-0 text-champagne" strokeWidth={1.75} aria-hidden />{q}</li>)}</ul>
          </div>
          <div className="lg:self-center">
            <h2 className="h3 text-ivory">{x.moreTitle}</h2>
            <p className="lead mt-3">{x.moreText}</p>
          </div>
        </div>
      </section>

      <section id="extended-form" className="wrap scroll-mt-28 py-14 sm:py-24">
        <div className="mx-auto max-w-4xl">
          <h2 className="h2">{x.cta}</h2>
          <p className="mb-8 mt-3">{c.search.hint}</p>
          <LongStayForm />
        </div>
      </section>
    </>
  )
}

const Group = ({ title, children }: { title: string; children: ReactNode }) => (
  <fieldset className="min-w-0 border-t border-line pt-7 first-of-type:border-t-0 first-of-type:pt-0"><legend className="float-start mb-5 w-full font-serif text-xl text-navy">{title}</legend><div className="clear-both space-y-5">{children}</div></fieldset>
)

/** One short form. The answers go to the same request list as the main enquiry form. */
function LongStayForm() {
  const { c, d, n, area, lang } = useI18n()
  const { complete } = useEnquiry()
  const navigate = useNavigate()
  const t = c.contact
  const [e, setE] = useState<Enquiry>({ ...EMPTY_ENQUIRY, longStay: true })
  const [errors, setErrors] = useState<Errors>({})
  const form = useRef<HTMLFormElement>(null)
  const { status, send } = useSending(() => {
    complete(e)
    navigate(`/${lang}/contact`)
  })
  const patch = (p: Partial<Enquiry>) => {
    setE((s) => ({ ...s, ...p }))
    setErrors((old) => {
      const next = { ...old }
      for (const k of Object.keys(p)) delete next[k as keyof Errors]
      if ('unsure' in p) { delete next.checkOut; delete next.duration }
      if ('phone' in p && next.email === 'reach') delete next.email
      return next
    })
  }
  const submit = (ev: FormEvent) => {
    ev.preventDefault()
    const found = { ...validateStay(e), ...validateReach(e) }
    setErrors(found)
    if (!Object.keys(found).length) return send()
    requestAnimationFrame(() => form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus())
  }
  return (
    <form ref={form} noValidate onSubmit={submit} className="card min-w-0 space-y-9 p-5 sm:p-10">
      <div>
        <p className="text-sm text-muted">{d.form.required}</p>
        <p role="alert" className={Object.keys(errors).length ? 'mt-4 rounded-lg border border-error/40 bg-error/5 px-4 py-3 font-semibold text-error' : 'sr-only'}>{Object.keys(errors).length ? t.errors.summary : ''}</p>
      </div>
      <Group title={t.when}>
        <div className="max-w-xl"><DateFields required idPrefix="stay" value={e} onChange={patch} errors={errors} /></div>
        <DateToggles value={e} onChange={patch} />
      </Group>
      <Group title={t.what}>
        <div className="grid gap-5 sm:grid-cols-2">
          <Select id="area" label={t.area} value={e.area} onChange={(v) => patch({ area: v as Enquiry['area'] })} options={[['', c.acc.areaAny], ...AREAS.map((a) => [a, area(a)] as [string, string])]} />
          <Select id="kind" label={c.extended.category} value={e.kind} onChange={(v) => patch({ kind: v as Kind | '' })} options={[['', t.kindAny], ['apartment', c.acc.tabs.apartment], ['hotel', c.acc.tabs.hotel]]} />
          {e.kind !== 'hotel' && <Select id="bedrooms" label={t.bedrooms} value={String(e.bedrooms)} onChange={(v) => patch({ bedrooms: v === '' ? '' : (Number(v) as 0) })} options={[['', c.search.bedroomsAny], ...[0, 1, 2, 3].map((b) => [String(b), n('bedrooms', b)] as [string, string])]} />}
        </div>
        <div className="grid max-w-2xl gap-5 sm:grid-cols-2 sm:gap-12">
          <Stepper id="adults" label={t.adults} value={e.adults} min={1} max={60} onChange={(adults) => patch({ adults })} />
          <Stepper id="children" label={t.children} hint={t.childrenHint} value={e.children} min={0} max={20} onChange={(children) => patch({ children })} />
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField k="budget" label={t.budget} value={e} onChange={patch} errors={errors} attrs={{ inputMode: 'decimal', dir: 'ltr' }} />
          <Select id="budgetPer" label={t.budgetPer} value={e.budgetPer} onChange={(v) => patch({ budgetPer: v as Enquiry['budgetPer'] })} options={PERIODS.map((p) => [p, t.per[p]])} />
        </div>
        <TextField k="notes" label={c.extended.extra} value={e} onChange={patch} rows={3} hint={t.noSensitive} strongHint />
      </Group>
      <Group title={c.extended.contactTitle}>
        <ReachFields value={e} onChange={patch} errors={errors} />
      </Group>
      {status === 'failed' && <SendFailed />}
      <div className="border-t border-line pt-7">
        <SubmitNotice />
        <Button type="submit" disabled={status === 'sending'} className="mt-6 w-full sm:w-auto sm:px-10">{status === 'sending' ? t.sending : c.extended.cta}</Button>
      </div>
    </form>
  )
}
