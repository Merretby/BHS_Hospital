import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import {
  AlertTriangle, ArrowLeft, ArrowRight, Briefcase, Building2, Check, CreditCard, FlaskConical, Home as HomeIcon, Lock, MapPin, User, Wallet,
} from 'lucide-react'
import { useI18n, type TKey } from '../i18n'
import { getPropertyBySlug } from '../data/apartments'
import { useStore } from '../context/StoreContext'
import { useToast } from '../context/ToastContext'
import type { Booking as BookingT, CorporateInfo, CustomerType, GuestInfo, PaymentMethod, Property } from '../types'
import { parseSearch, searchToQuery } from '../utils/search'
import { computePrice } from '../utils/pricing'
import { isAvailable, isNightUnavailable } from '../utils/availability'
import { nightsBetween, todayISO } from '../utils/dates'
import { KEYS, readJSON, writeJSON } from '../utils/storage'
import { makeReference } from '../utils/reference'
import { COUNTRY_CODES, corporateSchema, guestSchema, validate, type FieldErrors } from '../utils/validation'
import { CORP_KEY } from '../components/search/SearchBar'
import { DateRangeCalendar } from '../components/search/DateRangeCalendar'
import { PriceSummary } from '../components/booking/PriceSummary'
import { Field, fieldProps } from '../components/forms/Field'
import { Counter } from '../components/ui/Counter'
import { Button, ButtonLink } from '../components/ui/Button'
import { EmptyState } from '../components/common/Section'
import { RatingBadge } from '../components/common/Badges'
import { useMediaQuery } from '../hooks/useMediaQuery'

const STEPS = ['select', 'details', 'guest', 'customer', 'payment', 'review'] as const
type Step = 1 | 2 | 3 | 4 | 5

interface Draft {
  step: Step
  checkIn: string
  checkOut: string
  adults: number
  children: number
  guest: GuestInfo
  customerType: CustomerType
  corporate: CorporateInfo
  payment: PaymentMethod | ''
  terms: boolean
}

const EMPTY_GUEST: GuestInfo = { firstName: '', lastName: '', email: '', phone: '', country: 'BE', arrival: '', requests: '', purpose: 'leisure' }
const EMPTY_CORP: CorporateInfo = { company: '', registration: '', businessEmail: '', address: '', traveller: '', reference: '' }

export default function Booking() {
  const { slug = '' } = useParams()
  const p = getPropertyBySlug(slug)
  const { t } = useI18n()
  if (!p) {
    return (
      <div className="container-x py-20">
        <EmptyState icon={<HomeIcon className="size-6" />} title={t('booking.notFound')} action={<ButtonLink to="/apartments">{t('my.browse')}</ButtonLink>} />
      </div>
    )
  }
  return <BookingFlow key={p.id} p={p} />
}

function BookingFlow({ p }: { p: Property }) {
  const { t, tn, L, date, price, lang } = useI18n()
  const { bookings, addBooking } = useStore()
  const toast = useToast()
  const navigate = useNavigate()
  const [sp] = useSearchParams()
  const isDesktop = useMediaQuery('(min-width: 768px)')

  // Draft survives language switches (same component) and reloads (sessionStorage).
  const [d, setD] = useState<Draft>(() => {
    const s = parseSearch(sp)
    const saved = readJSON<Draft | null>(KEYS.draft(p.slug), null, sessionStorage)
    const fromUrl = s.hasDates ? { checkIn: s.checkIn, checkOut: s.checkOut, adults: s.adults, children: s.children } : null
    if (saved && (!fromUrl || (saved.checkIn === fromUrl.checkIn && saved.checkOut === fromUrl.checkOut))) return saved
    const corp = readJSON<{ company?: string; businessEmail?: string }>(CORP_KEY, {}, sessionStorage)
    return {
      step: 1,
      checkIn: fromUrl?.checkIn ?? '',
      checkOut: fromUrl?.checkOut ?? '',
      adults: Math.min(s.adults, p.maxGuests),
      children: Math.min(s.children, Math.max(0, p.maxGuests - s.adults)),
      guest: { ...EMPTY_GUEST, purpose: s.work ? 'business' : 'leisure' },
      customerType: s.work ? 'corporate' : 'individual',
      corporate: { ...EMPTY_CORP, company: corp.company ?? '', businessEmail: corp.businessEmail ?? '' },
      payment: '',
      terms: false,
    }
  })
  useEffect(() => writeJSON(KEYS.draft(p.slug), d, sessionStorage), [d, p.slug])

  const [errors, setErrors] = useState<FieldErrors>({})
  const [stayError, setStayError] = useState<TKey | ''>('')
  const [submitting, setSubmitting] = useState(false)
  const set = (patch: Partial<Draft>) => setD((x) => ({ ...x, ...patch }))
  const setGuest = (patch: Partial<GuestInfo>) => setD((x) => ({ ...x, guest: { ...x.guest, ...patch } }))
  const setCorp = (patch: Partial<CorporateInfo>) => setD((x) => ({ ...x, corporate: { ...x.corporate, ...patch } }))

  const nights = nightsBetween(d.checkIn, d.checkOut)
  const breakdown = computePrice(p, d.checkIn, d.checkOut)
  const blocked = useCallback((iso: string) => isNightUnavailable(p, iso, bookings), [p, bookings])
  const [pendingIn, setPendingIn] = useState('')

  const countries = useMemo(() => {
    const dn = new Intl.DisplayNames([lang], { type: 'region' })
    return COUNTRY_CODES.map((c) => ({ c, name: dn.of(c) ?? c })).sort((a, b) => a.name.localeCompare(b.name, lang))
  }, [lang])

  const checkStay = (): TKey | '' => {
    if (!d.checkIn || !d.checkOut || nights < 1) return 'errors.dates'
    if (d.checkIn < todayISO()) return 'errors.past'
    if (nights < p.minNights) return 'errors.minNights'
    if (d.adults < 1) return 'errors.adults'
    if (d.adults + d.children > p.maxGuests) return 'errors.capacity'
    if (!isAvailable(p, d.checkIn, d.checkOut, bookings)) return 'errors.unavailable'
    return ''
  }
  const checkGuest = () => validate(guestSchema, d.guest)
  const checkCorp = () => (d.customerType === 'corporate' ? validate(corporateSchema, d.corporate) : ({ ok: true } as const))
  const checkPayment = (): TKey | '' => {
    if (!d.payment) return 'errors.payment'
    if (d.payment === 'property' && !p.payAtProperty) return 'errors.payment'
    if (d.payment === 'corporate' && d.customerType !== 'corporate') return 'errors.payment'
    return ''
  }

  const go = (step: Step) => {
    set({ step })
    setErrors({})
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const next = () => {
    if (d.step === 1) {
      const e = checkStay()
      setStayError(e)
      if (!e) go(2)
    } else if (d.step === 2) {
      const r = checkGuest()
      if (!r.ok) return setErrors(r.errors)
      go(3)
    } else if (d.step === 3) {
      const r = checkCorp()
      if (!r.ok) return setErrors(r.errors)
      if (d.payment === 'corporate' && d.customerType !== 'corporate') set({ payment: '' })
      go(4)
    } else if (d.step === 4) {
      const e = checkPayment()
      if (e) return setErrors({ payment: e })
      go(5)
    }
  }

  const confirm = () => {
    // full re-validation before saving — a user can jump back and edit anything
    const stay = checkStay()
    if (stay) {
      setStayError(stay)
      return go(1)
    }
    const g = checkGuest()
    if (!g.ok) {
      go(2)
      return setErrors(g.errors)
    }
    const c = checkCorp()
    if (!c.ok) {
      go(3)
      return setErrors(c.errors)
    }
    const pay = checkPayment()
    if (pay) {
      go(4)
      return setErrors({ payment: pay })
    }
    if (!d.terms) return setErrors({ terms: 'errors.terms' })
    setSubmitting(true)
    window.setTimeout(() => {
      const booking: BookingT = {
        reference: makeReference(bookings.map((b) => b.reference)),
        propertyId: p.id,
        checkIn: d.checkIn,
        checkOut: d.checkOut,
        adults: d.adults,
        children: d.children,
        guest: { ...d.guest, email: d.guest.email.trim().toLowerCase() },
        customerType: d.customerType,
        corporate: d.customerType === 'corporate' ? d.corporate : undefined,
        payment: d.payment as PaymentMethod,
        price: breakdown,
        status: 'confirmed',
        createdAt: new Date().toISOString(),
        demo: true,
      }
      addBooking(booking)
      sessionStorage.removeItem(KEYS.draft(p.slug))
      toast(t('toast.bookingSaved'))
      navigate(`/confirmation/${booking.reference}`, { replace: true })
    }, 700)
  }

  const err = (k: string) => errors[k]
  const stepLabel = (k: (typeof STEPS)[number]) => t(`booking.steps.${k}`)

  return (
    <div className="bg-mist/50 pb-24">
      <div className="border-b border-line bg-white">
        <div className="container-x py-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 className="font-display text-2xl md:text-3xl">{t('booking.title')}</h1>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800 ring-1 ring-amber-200">
              <FlaskConical className="size-3.5" /> {t('demo.notReal')}
            </span>
          </div>
          {/* Stepper */}
          <ol className="mt-5 flex items-center gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none] sm:gap-2" aria-label={t('booking.stepOf', { i: d.step + 1, n: STEPS.length })}>
            {STEPS.map((k, i) => {
              const done = i < d.step
              const current = i === d.step
              const clickable = i > 0 && i < d.step
              return (
                <li key={k} className="flex shrink-0 items-center gap-1.5 sm:gap-2">
                  <button
                    type="button"
                    disabled={!clickable && i !== 0}
                    onClick={() => (i === 0 ? navigate(`/search?${searchToQuery({ ...parseSearch(sp), checkIn: d.checkIn, checkOut: d.checkOut })}`) : clickable && go(i as Step))}
                    aria-current={current ? 'step' : undefined}
                    className={`flex items-center gap-2 rounded-full py-1 pe-3 ps-1 text-sm transition ${current ? 'bg-brand-50 font-semibold text-brand-800' : done ? 'text-ink hover:bg-mist' : 'text-muted'}`}
                  >
                    <span className={`grid size-7 place-items-center rounded-full text-xs font-bold ${done ? 'bg-brand-600 text-white' : current ? 'bg-white text-brand-700 ring-2 ring-brand-600' : 'bg-mist text-muted'}`}>
                      {done ? <Check className="size-4" /> : i + 1}
                    </span>
                    <span className={current ? '' : 'hidden md:inline'}>{stepLabel(k)}</span>
                  </button>
                  {i < STEPS.length - 1 && <span className="h-px w-4 bg-line sm:w-8" aria-hidden />}
                </li>
              )
            })}
          </ol>
        </div>
      </div>

      <div className="container-x mt-8 grid items-start gap-8 lg:grid-cols-[1fr_380px]">
        <div className="card p-6 md:p-8">
          {/* STEP 1 — STAY DETAILS */}
          {d.step === 1 && (
            <section className="animate-fade-in">
              <h2 className="text-xl font-semibold">{t('booking.detailsTitle')}</h2>
              <p className="mt-1 text-sm text-ink-soft">{t('booking.detailsText')}</p>
              <div className="mt-6 grid gap-6 xl:grid-cols-[1fr_260px]">
                <div className="rounded-xl border border-line p-4">
                  <DateRangeCalendar
                    months={isDesktop ? 2 : 1}
                    checkIn={pendingIn || d.checkIn}
                    checkOut={pendingIn ? '' : d.checkOut}
                    isBlocked={blocked}
                    onChange={(a, b) => {
                      setStayError('')
                      if (a && !b) return setPendingIn(a)
                      setPendingIn('')
                      set({ checkIn: a, checkOut: b })
                    }}
                  />
                </div>
                <div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-xl bg-mist p-3">
                      <p className="text-[11px] font-bold uppercase text-muted">{t('search.checkIn')}</p>
                      <p className="text-sm font-semibold">{(pendingIn || d.checkIn) ? date(pendingIn || d.checkIn, 'weekday') : '—'}</p>
                      <p className="text-xs text-muted">{t('details.from', { t: p.checkIn })}</p>
                    </div>
                    <div className="rounded-xl bg-mist p-3">
                      <p className="text-[11px] font-bold uppercase text-muted">{t('search.checkOut')}</p>
                      <p className="text-sm font-semibold">{d.checkOut && !pendingIn ? date(d.checkOut, 'weekday') : '—'}</p>
                      <p className="text-xs text-muted">{t('details.until', { t: p.checkOut })}</p>
                    </div>
                  </div>
                  <div className="mt-4 rounded-xl border border-line px-4 py-1">
                    <Counter id="bk-a" label={t('search.adults')} hint={t('search.adultsHint')} value={d.adults} min={1} max={p.maxGuests - d.children} onChange={(v) => { set({ adults: v }); setStayError('') }} />
                    <Counter id="bk-c" label={t('search.children')} hint={t('search.childrenHint')} value={d.children} min={0} max={p.maxGuests - d.adults} onChange={(v) => { set({ children: v }); setStayError('') }} />
                  </div>
                  <p className="mt-2 text-xs text-muted">{t('card.maxGuests', { n: p.maxGuests })} · {t('calendar.minStay', { n: p.minNights })}</p>
                </div>
              </div>
              {stayError && (
                <p role="alert" className="mt-4 flex items-center gap-2 rounded-lg bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
                  <AlertTriangle className="size-4 shrink-0" />
                  {t(stayError, { n: stayError === 'errors.capacity' ? p.maxGuests : p.minNights })}
                </p>
              )}
            </section>
          )}

          {/* STEP 2 — GUEST */}
          {d.step === 2 && (
            <section className="animate-fade-in">
              <h2 className="text-xl font-semibold">{t('booking.guestTitle')}</h2>
              <p className="mt-1 text-sm text-ink-soft">{t('booking.guestText')}</p>
              <div className="mt-6 grid gap-5 sm:grid-cols-2">
                <Field id="firstName" label={t('booking.firstName')} error={err('firstName')}>
                  <input {...fieldProps('firstName', err('firstName'))} autoComplete="given-name" value={d.guest.firstName} onChange={(e) => setGuest({ firstName: e.target.value })} />
                </Field>
                <Field id="lastName" label={t('booking.lastName')} error={err('lastName')}>
                  <input {...fieldProps('lastName', err('lastName'))} autoComplete="family-name" value={d.guest.lastName} onChange={(e) => setGuest({ lastName: e.target.value })} />
                </Field>
                <Field id="email" label={t('booking.email')} error={err('email')}>
                  <input {...fieldProps('email', err('email'))} type="email" dir="ltr" autoComplete="email" value={d.guest.email} onChange={(e) => setGuest({ email: e.target.value })} />
                </Field>
                <Field id="phone" label={t('booking.phone')} error={err('phone')}>
                  <input {...fieldProps('phone', err('phone'))} type="tel" dir="ltr" autoComplete="tel" placeholder="+32 …" value={d.guest.phone} onChange={(e) => setGuest({ phone: e.target.value })} />
                </Field>
                <Field id="country" label={t('booking.country')} error={err('country')}>
                  <select {...fieldProps('country', err('country'))} value={d.guest.country} onChange={(e) => setGuest({ country: e.target.value })}>
                    <option value="">{t('booking.countryPlaceholder')}</option>
                    {countries.map(({ c, name }) => <option key={c} value={c}>{name}</option>)}
                  </select>
                </Field>
                <Field id="arrival" label={t('booking.arrival')} optional>
                  <select {...fieldProps('arrival')} value={d.guest.arrival} onChange={(e) => setGuest({ arrival: e.target.value })}>
                    <option value="">{t('booking.arrivalUnknown')}</option>
                    {Array.from({ length: 12 }, (_, i) => `${String(i + 12).padStart(2, '0')}:00`).map((h) => <option key={h} value={h}>{h}</option>)}
                  </select>
                </Field>
                <fieldset className="sm:col-span-2">
                  <legend className="field-label">{t('booking.purpose')}</legend>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {(['business', 'leisure', 'relocation', 'other'] as const).map((pp) => (
                      <label key={pp} className={`cursor-pointer rounded-lg border px-3 py-2.5 text-center text-sm font-semibold transition ${d.guest.purpose === pp ? 'border-brand-600 bg-brand-50 text-brand-800' : 'border-line hover:border-brand-300'}`}>
                        <input type="radio" name="purpose" value={pp} checked={d.guest.purpose === pp} onChange={() => setGuest({ purpose: pp })} className="sr-only" />
                        {t(`booking.purposes.${pp}`)}
                      </label>
                    ))}
                  </div>
                </fieldset>
                <Field id="requests" label={t('booking.requests')} optional className="sm:col-span-2">
                  <textarea {...fieldProps('requests')} rows={3} placeholder={t('booking.requestsPlaceholder')} value={d.guest.requests} onChange={(e) => setGuest({ requests: e.target.value })} />
                </Field>
              </div>
            </section>
          )}

          {/* STEP 3 — CUSTOMER TYPE */}
          {d.step === 3 && (
            <section className="animate-fade-in">
              <h2 className="text-xl font-semibold">{t('booking.customerTitle')}</h2>
              <div className="mt-6 grid gap-3 sm:grid-cols-2" role="radiogroup">
                {([
                  { v: 'individual', icon: User, title: t('booking.individual'), text: t('booking.individualText') },
                  { v: 'corporate', icon: Building2, title: t('booking.corporate'), text: t('booking.corporateText') },
                ] as const).map((o) => (
                  <label key={o.v} className={`flex cursor-pointer gap-4 rounded-xl border-2 p-5 transition ${d.customerType === o.v ? 'border-brand-600 bg-brand-50/60' : 'border-line hover:border-brand-300'}`}>
                    <input type="radio" name="customerType" className="sr-only" checked={d.customerType === o.v} onChange={() => { set({ customerType: o.v }); setErrors({}) }} />
                    <span className={`grid size-11 shrink-0 place-items-center rounded-xl ${d.customerType === o.v ? 'bg-brand-600 text-white' : 'bg-mist text-brand-700'}`}><o.icon className="size-5" /></span>
                    <span>
                      <span className="block font-semibold">{o.title}</span>
                      <span className="mt-1 block text-sm text-ink-soft">{o.text}</span>
                    </span>
                  </label>
                ))}
              </div>

              {d.customerType === 'individual' ? (
                <div className="mt-6 rounded-xl bg-mist p-4 text-sm">
                  <p className="font-semibold">{d.guest.firstName} {d.guest.lastName}</p>
                  <p className="text-ink-soft" dir="ltr">{d.guest.email} · {d.guest.phone}</p>
                </div>
              ) : (
                <div className="animate-fade-in mt-6 grid gap-5 sm:grid-cols-2">
                  <Field id="company" label={t('booking.company')} error={err('company')}>
                    <input {...fieldProps('company', err('company'))} autoComplete="organization" value={d.corporate.company} onChange={(e) => setCorp({ company: e.target.value })} />
                  </Field>
                  <Field id="registration" label={t('booking.registration')} optional>
                    <input {...fieldProps('registration')} dir="ltr" placeholder="BE 0123.456.789" value={d.corporate.registration} onChange={(e) => setCorp({ registration: e.target.value })} />
                  </Field>
                  <Field id="businessEmail" label={t('booking.businessEmail')} error={err('businessEmail')}>
                    <input {...fieldProps('businessEmail', err('businessEmail'))} type="email" dir="ltr" value={d.corporate.businessEmail} onChange={(e) => setCorp({ businessEmail: e.target.value })} />
                  </Field>
                  <Field id="traveller" label={t('booking.traveller')} error={err('traveller')}>
                    <input {...fieldProps('traveller', err('traveller'))} value={d.corporate.traveller} placeholder={`${d.guest.firstName} ${d.guest.lastName}`.trim()} onChange={(e) => setCorp({ traveller: e.target.value })} />
                  </Field>
                  <Field id="address" label={t('booking.companyAddress')} optional className="sm:col-span-2">
                    <input {...fieldProps('address')} autoComplete="street-address" value={d.corporate.address} onChange={(e) => setCorp({ address: e.target.value })} />
                  </Field>
                  <Field id="reference" label={t('booking.reference')} optional>
                    <input {...fieldProps('reference')} dir="ltr" value={d.corporate.reference} onChange={(e) => setCorp({ reference: e.target.value })} />
                  </Field>
                </div>
              )}
            </section>
          )}

          {/* STEP 4 — PAYMENT DEMO */}
          {d.step === 4 && (
            <section className="animate-fade-in">
              <h2 className="text-xl font-semibold">{t('booking.paymentTitle')}</h2>
              <p className="mt-3 flex items-start gap-2 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-amber-200">
                <FlaskConical className="mt-0.5 size-4 shrink-0" /> {t('booking.paymentNotice')}
              </p>
              <div className="mt-6 space-y-3" role="radiogroup" aria-invalid={!!err('payment')}>
                {([
                  { v: 'card', icon: CreditCard, name: t('booking.methods.card.name'), text: t('booking.methods.card.text'), enabled: true },
                  { v: 'property', icon: Wallet, name: t('booking.methods.property.name'), text: p.payAtProperty ? t('booking.methods.property.text') : t('booking.methods.propertyOff'), enabled: p.payAtProperty },
                  ...(d.customerType === 'corporate' ? [{ v: 'corporate', icon: Briefcase, name: t('booking.methods.corporate.name'), text: t('booking.methods.corporate.text'), enabled: true }] : []),
                ] as { v: PaymentMethod; icon: typeof CreditCard; name: string; text: string; enabled: boolean }[]).map((m) => (
                  <label key={m.v} className={`flex gap-4 rounded-xl border-2 p-4 transition ${!m.enabled ? 'cursor-not-allowed border-line opacity-55' : d.payment === m.v ? 'cursor-pointer border-brand-600 bg-brand-50/60' : 'cursor-pointer border-line hover:border-brand-300'}`}>
                    <input type="radio" name="payment" className="mt-1 size-4 accent-brand-600" disabled={!m.enabled} checked={d.payment === m.v} onChange={() => { set({ payment: m.v }); setErrors({}) }} />
                    <m.icon className="mt-0.5 size-5 shrink-0 text-brand-600" />
                    <span>
                      <span className="block font-semibold">{m.name}</span>
                      <span className="mt-0.5 block text-sm text-ink-soft">{m.text}</span>
                    </span>
                  </label>
                ))}
              </div>
              {d.payment === 'card' && (
                <div className="animate-fade-in mt-4 rounded-xl border border-dashed border-brand-300 bg-brand-50/40 p-5" aria-hidden>
                  <div className="mx-auto aspect-[1.6] max-w-xs rounded-2xl bg-gradient-to-br from-brand-700 to-brand-950 p-5 text-white shadow-lift" dir="ltr">
                    <div className="flex justify-between text-xs font-semibold opacity-80"><span>BHS · DEMO</span><Lock className="size-4" /></div>
                    <p className="mt-8 font-mono text-lg tracking-widest">•••• •••• •••• DEMO</p>
                    <p className="mt-4 text-xs opacity-70">NO CARD DATA COLLECTED</p>
                  </div>
                  <p className="mt-4 text-center text-sm text-ink-soft">{t('booking.cardMock')}</p>
                </div>
              )}
              {err('payment') && <p role="alert" className="mt-3 text-sm font-medium text-red-600">{t(err('payment'))}</p>}
            </section>
          )}

          {/* STEP 5 — REVIEW */}
          {d.step === 5 && (
            <section className="animate-fade-in">
              <h2 className="text-xl font-semibold">{t('booking.reviewTitle')}</h2>
              <p className="mt-1 text-sm text-ink-soft">{t('booking.reviewText')}</p>
              <dl className="mt-6 divide-y divide-line rounded-xl border border-line">
                {[
                  { label: t('booking.apartment'), value: `${p.name} — ${t(`loc.${p.neighbourhood}.name` as 'loc.ixelles.name')}`, step: 1 },
                  { label: t('booking.dates'), value: `${date(d.checkIn, 'medium')} → ${date(d.checkOut, 'medium')} (${tn('nights', nights)})`, step: 1 },
                  { label: t('booking.guests'), value: `${tn('adults', d.adults)}${d.children ? ` · ${tn('children', d.children)}` : ''}`, step: 1 },
                  { label: t('booking.guest'), value: `${d.guest.firstName} ${d.guest.lastName} · ${d.guest.email} · ${d.guest.phone}`, step: 2 },
                  { label: t('booking.purpose'), value: t(`booking.purposes.${d.guest.purpose}`), step: 2 },
                  { label: t('booking.customer'), value: d.customerType === 'corporate' ? `${t('booking.corporate')} — ${d.corporate.company} (${d.corporate.businessEmail})` : t('booking.individual'), step: 3 },
                  { label: t('booking.payment'), value: d.payment ? t(`booking.methods.${d.payment}.name`) : '—', step: 4 },
                ].map((r) => (
                  <div key={r.label} className="flex flex-wrap items-start justify-between gap-2 px-4 py-3">
                    <dt className="w-36 shrink-0 text-sm text-muted">{r.label}</dt>
                    <dd className="min-w-0 flex-1 break-words text-sm font-medium">{r.value}</dd>
                    <button type="button" onClick={() => go(r.step as Step)} className="text-sm font-semibold text-brand-700 hover:underline">{t('common.edit')}</button>
                  </div>
                ))}
              </dl>
              {d.guest.requests && <p className="mt-4 rounded-lg bg-mist px-4 py-3 text-sm"><span className="font-semibold">{t('booking.requests')}:</span> {d.guest.requests}</p>}

              <div className="mt-6 rounded-xl border border-line p-4 text-sm">
                <p className="font-semibold">{t(`policy.${p.cancellation}.name`)}</p>
                <p className="mt-1 text-ink-soft">{t(`policy.${p.cancellation}.text`)}</p>
                <p className="mt-2 text-xs text-muted">{t('details.policiesNote')}</p>
              </div>

              <label className={`mt-6 flex cursor-pointer items-start gap-3 rounded-xl border p-4 ${err('terms') ? 'border-red-400 bg-red-50' : 'border-line'}`}>
                <input type="checkbox" className="mt-0.5 size-5 shrink-0 accent-brand-600" checked={d.terms} onChange={(e) => { set({ terms: e.target.checked }); setErrors({}) }} aria-invalid={!!err('terms')} />
                <span className="text-sm leading-relaxed">{t('booking.terms')}</span>
              </label>
              {err('terms') && <p role="alert" className="mt-2 text-sm font-medium text-red-600">{t(err('terms'))}</p>}
            </section>
          )}

          {Object.keys(errors).length > 1 && <p role="alert" className="mt-5 text-sm font-medium text-red-600">{t('errors.form')}</p>}

          {/* Navigation */}
          <div className="mt-8 flex flex-col-reverse gap-3 border-t border-line pt-6 sm:flex-row sm:justify-between">
            {d.step > 1 ? (
              <Button variant="ghost" onClick={() => go((d.step - 1) as Step)}><ArrowLeft className="size-4 rtl:-scale-x-100" /> {t('booking.back')}</Button>
            ) : (
              <ButtonLink variant="ghost" to={`/apartments/${p.slug}?${searchToQuery({ ...parseSearch(sp), checkIn: d.checkIn, checkOut: d.checkOut, adults: d.adults, children: d.children })}`}><ArrowLeft className="size-4 rtl:-scale-x-100" /> {t('booking.change')}</ButtonLink>
            )}
            {d.step < 5 ? (
              <Button size="lg" onClick={next}>{t('common.continue')} <ArrowRight className="size-4 rtl:-scale-x-100" /></Button>
            ) : (
              <Button size="lg" onClick={confirm} disabled={submitting}>
                {submitting ? t('booking.confirming') : <><Check className="size-5" /> {t('booking.confirm')}</>}
              </Button>
            )}
          </div>
        </div>

        {/* Summary */}
        <aside className="lg:sticky lg:top-24">
          <div className="card overflow-hidden">
            <img src={p.images[0]} alt="" className="aspect-[16/9] w-full object-cover" />
            <div className="p-5">
              <p className="text-xs font-semibold text-brand-700">{t(`ptype.${p.type}`)}</p>
              <h2 className="mt-1 font-semibold">{p.name}</h2>
              <p className="mt-1 flex items-center gap-1.5 text-sm text-ink-soft"><MapPin className="size-3.5" />{t(`loc.${p.neighbourhood}.name` as 'loc.ixelles.name')}</p>
              <div className="mt-3"><RatingBadge rating={p.rating} reviews={p.reviews} /></div>
              <p className="mt-3 line-clamp-2 text-sm text-ink-soft">{L(p.short)}</p>
              <div className="mt-4 grid grid-cols-2 gap-2 border-t border-line pt-4 text-sm">
                <div><p className="text-xs text-muted">{t('search.checkIn')}</p><p className="font-semibold">{d.checkIn ? date(d.checkIn, 'weekday') : '—'}</p></div>
                <div><p className="text-xs text-muted">{t('search.checkOut')}</p><p className="font-semibold">{d.checkOut ? date(d.checkOut, 'weekday') : '—'}</p></div>
                <div><p className="text-xs text-muted">{t('price.nights')}</p><p className="font-semibold">{nights ? tn('nights', nights) : '—'}</p></div>
                <div><p className="text-xs text-muted">{t('search.guests')}</p><p className="font-semibold">{tn('guests', d.adults + d.children)}</p></div>
              </div>
              <div className="mt-4 border-t border-line pt-4">
                <div className="mb-1 flex justify-between text-sm"><span className="text-ink-soft">{t('price.perNight')}</span><span className="font-semibold">{price(p.price)}</span></div>
                {nights > 0 ? <PriceSummary price={breakdown} grand={d.step >= 4} /> : <p className="text-sm text-muted">{t('card.selectDates')}</p>}
              </div>
            </div>
          </div>
          <p className="mt-3 text-center text-xs text-muted">{t('price.noCharge')} <Link to="/contact" className="font-semibold text-brand-700">{t('nav.contact')}</Link></p>
        </aside>
      </div>
    </div>
  )
}
