import { useCallback, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import {
  ArrowLeft, Bath, BedDouble, CalendarDays, Car, Check, ChevronDown, Clock, Footprints, Grid2x2, Home as HomeIcon, MapPin,
  Maximize2, ShieldCheck, Share2, TrainFront, Users, XCircle,
} from 'lucide-react'
import { useI18n } from '../i18n'
import { APARTMENTS, getPropertyBySlug } from '../data/apartments'
import { AMENITY_GROUPS, AMENITY_ICONS, type AmenityGroup } from '../data/amenities'
import { useStore } from '../context/StoreContext'
import { useToast } from '../context/ToastContext'
import { useClickOutside } from '../hooks/useClickOutside'
import { useMediaQuery } from '../hooks/useMediaQuery'
import { parseSearch, searchToQuery } from '../utils/search'
import { computePrice } from '../utils/pricing'
import { isAvailable, isNightUnavailable } from '../utils/availability'
import { nightsBetween, todayISO } from '../utils/dates'
import { RatingBadge, DemoBadge } from '../components/common/Badges'
import { EmptyState } from '../components/common/Section'
import { FavouriteButton } from '../components/property/FavouriteButton'
import { Lightbox } from '../components/property/Lightbox'
import { BrusselsMap } from '../components/property/BrusselsMap'
import { PropertyCard } from '../components/property/PropertyCard'
import { DateRangeCalendar } from '../components/search/DateRangeCalendar'
import { PriceSummary } from '../components/booking/PriceSummary'
import { Counter } from '../components/ui/Counter'
import { Button, ButtonLink } from '../components/ui/Button'
import { Modal } from '../components/ui/Modal'

const MODE_ICON = { walk: Footprints, metro: TrainFront, car: Car }

export default function PropertyDetails() {
  const { slug = '' } = useParams()
  const p = getPropertyBySlug(slug)
  const { t } = useI18n()
  if (!p) {
    return (
      <div className="container-x py-20">
        <EmptyState icon={<HomeIcon className="size-6" />} title={t('details.notFound')} action={<ButtonLink to="/apartments">{t('my.browse')}</ButtonLink>} />
      </div>
    )
  }
  return <Details key={p.id} slug={slug} />
}

function Details({ slug }: { slug: string }) {
  const p = getPropertyBySlug(slug)!
  const { t, tn, L, price, date } = useI18n()
  const { bookings } = useStore()
  const toast = useToast()
  const navigate = useNavigate()
  const [sp, setSp] = useSearchParams()
  const search = useMemo(() => parseSearch(sp), [sp])
  const isDesktop = useMediaQuery('(min-width: 1024px)')

  const [lightbox, setLightbox] = useState<number | null>(null)
  const [calOpen, setCalOpen] = useState(false)
  const [sheet, setSheet] = useState(false)
  const [guestsOpen, setGuestsOpen] = useState(false)
  const [error, setError] = useState('')
  const calRef = useRef<HTMLDivElement>(null)
  const guestsRef = useRef<HTMLDivElement>(null)
  useClickOutside(calRef, () => setCalOpen(false), calOpen && isDesktop)
  useClickOutside(guestsRef, () => setGuestsOpen(false), guestsOpen)

  const { checkIn, checkOut, adults, children } = search
  const update = (patch: Partial<typeof search>) => {
    const next = { ...search, ...patch }
    const q = new URLSearchParams(searchToQuery(next))
    if (!next.checkIn) q.delete('checkIn')
    setSp(q, { replace: true, preventScrollReset: true })
    setError('')
  }
  // keep partially selected check-in locally until a check-out is chosen
  const [pendingIn, setPendingIn] = useState('')
  const blocked = useCallback((iso: string) => isNightUnavailable(p, iso, bookings), [p, bookings])

  const nights = nightsBetween(checkIn, checkOut)
  const breakdown = computePrice(p, checkIn, checkOut)
  const guests = adults + children

  const validate = () => {
    if (!checkIn || !checkOut) return t('errors.dates')
    if (checkIn < todayISO()) return t('errors.past')
    if (nights < p.minNights) return t('errors.minNights', { n: p.minNights })
    if (guests > p.maxGuests) return t('errors.capacity', { n: p.maxGuests })
    if (!isAvailable(p, checkIn, checkOut, bookings)) return t('errors.unavailable')
    return ''
  }
  const liveError = checkIn && checkOut ? validate() : ''

  const reserve = () => {
    const err = validate()
    setError(err)
    if (err) {
      if (!checkIn || !checkOut) setCalOpen(true)
      return
    }
    navigate(`/booking/${p.slug}?${searchToQuery({ ...search, rooms: 1 })}`)
  }

  const share = async () => {
    const url = window.location.href
    try {
      if (navigator.share) await navigator.share({ title: p.name, text: t('details.shareText'), url })
      else {
        await navigator.clipboard.writeText(url)
        toast(t('details.linkCopied'))
      }
    } catch {
      /* user dismissed the share sheet */
    }
  }

  const backQuery = searchToQuery(search)
  const similar = APARTMENTS.filter((x) => x.id !== p.id && (x.neighbourhood === p.neighbourhood || x.category === p.category)).slice(0, 3)
  const groups = (Object.keys(AMENITY_GROUPS) as AmenityGroup[])
    .map((g) => ({ g, items: AMENITY_GROUPS[g].filter((a) => p.amenities.includes(a)) }))
    .filter((x) => x.items.length)

  const calendar = (
    <DateRangeCalendar
      months={isDesktop ? 2 : 1}
      checkIn={checkOut ? checkIn : pendingIn || checkIn}
      checkOut={pendingIn ? '' : checkOut}
      isBlocked={blocked}
      onChange={(a, b) => {
        if (a && !b) {
          setPendingIn(a)
          return
        }
        setPendingIn('')
        update({ checkIn: a, checkOut: b })
        if (isDesktop) setCalOpen(false)
      }}
    />
  )

  const bookingPanel = (
    <div className="card p-6">
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-sm text-ink-soft"><span className="text-2xl font-bold text-ink">{price(p.price)}</span> {t('common.perNight')}</p>
        <RatingBadge rating={p.rating} compact />
      </div>
      <div className="mt-5 rounded-xl border border-line">
        <div ref={calRef} className="relative">
          <button type="button" onClick={() => setCalOpen((o) => !o)} className="grid w-full grid-cols-2 text-start" aria-expanded={calOpen}>
            <span className="border-e border-line p-3">
              <span className="block text-[11px] font-bold uppercase text-muted">{t('search.checkIn')}</span>
              <span className="text-sm font-semibold">{checkIn && checkOut ? date(checkIn, 'short') : pendingIn ? date(pendingIn, 'short') : t('search.addDate')}</span>
            </span>
            <span className="p-3">
              <span className="block text-[11px] font-bold uppercase text-muted">{t('search.checkOut')}</span>
              <span className="text-sm font-semibold">{checkOut && !pendingIn ? date(checkOut, 'short') : t('search.addDate')}</span>
            </span>
          </button>
          {calOpen && isDesktop && (
            <div className="animate-fade-in absolute end-0 top-full z-40 mt-2 w-[40rem] rounded-2xl border border-line bg-white p-5 shadow-lift">
              {calendar}
              <p className="mt-2 text-center text-xs text-muted">{t('calendar.minStay', { n: p.minNights })} · <span className="line-through">{t('calendar.unavailable')}</span></p>
            </div>
          )}
        </div>
        <div ref={guestsRef} className="relative border-t border-line">
          <button type="button" onClick={() => setGuestsOpen((o) => !o)} className="flex w-full items-center justify-between p-3 text-start" aria-expanded={guestsOpen}>
            <span>
              <span className="block text-[11px] font-bold uppercase text-muted">{t('search.guests')}</span>
              <span className="text-sm font-semibold">{tn('guests', guests)}</span>
            </span>
            <ChevronDown className={`size-5 text-muted transition ${guestsOpen ? 'rotate-180' : ''}`} />
          </button>
          {guestsOpen && (
            <div className="animate-fade-in absolute inset-x-0 top-full z-40 mt-2 rounded-xl border border-line bg-white px-4 py-1 shadow-lift">
              <Counter id="pd-a" label={t('search.adults')} hint={t('search.adultsHint')} value={adults} min={1} max={p.maxGuests - children} onChange={(v) => update({ adults: v })} />
              <Counter id="pd-c" label={t('search.children')} hint={t('search.childrenHint')} value={children} min={0} max={p.maxGuests - adults} onChange={(v) => update({ children: v })} />
              <p className="pb-3 text-xs text-muted">{t('card.maxGuests', { n: p.maxGuests })}</p>
            </div>
          )}
        </div>
      </div>

      <Button size="lg" className="mt-4 w-full" onClick={reserve} disabled={!!liveError}>{t('common.reserveNow')}</Button>
      {(error || liveError) && <p role="alert" className="mt-2 flex items-start gap-1.5 text-sm font-medium text-red-600"><XCircle className="mt-0.5 size-4 shrink-0" />{error || liveError}</p>}
      <p className="mt-2 text-center text-xs text-muted">{t('price.noCharge')}</p>

      {nights > 0 ? (
        <div className="mt-5 border-t border-line pt-4">
          <div className="mb-2 flex justify-between text-sm"><span className="text-ink-soft">{t('price.nights')}</span><span className="font-semibold">{tn('nights', nights)}</span></div>
          <PriceSummary price={breakdown} />
        </div>
      ) : (
        <p className="mt-5 border-t border-line pt-4 text-sm text-ink-soft">{t('card.selectDates')}</p>
      )}
      <p className="mt-3 rounded-lg bg-leaf-50 px-3 py-2 text-xs text-leaf-700">{t('price.longStay')}</p>
    </div>
  )

  const facts = [
    { icon: HomeIcon, label: t('details.type'), value: t(`ptype.${p.type}`) },
    { icon: BedDouble, label: t('details.bedrooms'), value: p.bedrooms === 0 ? t('card.studio') : String(p.bedrooms) },
    { icon: Bath, label: t('details.bathrooms'), value: String(p.bathrooms) },
    { icon: Users, label: t('details.occupancy'), value: tn('guests', p.maxGuests) },
    { icon: Maximize2, label: t('details.size'), value: t('card.sqm', { n: p.size }) },
    { icon: Clock, label: t('details.checkIn'), value: t('details.from', { t: p.checkIn }) },
    { icon: Clock, label: t('details.checkOut'), value: t('details.until', { t: p.checkOut }) },
  ]

  return (
    <div className="pb-24 lg:pb-20">
      <div className="container-x pt-6">
        <Link to={`/search?${backQuery}`} className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:underline">
          <ArrowLeft className="size-4 rtl:-scale-x-100" /> {t('details.back')}
        </Link>

        {/* Header */}
        <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-800">{t(`ptype.${p.type}`)}</span>
              <DemoBadge label={t('demo.data')} />
            </div>
            <h1 className="font-display text-3xl md:text-[2.75rem] md:leading-tight">{p.name}</h1>
            <p className="mt-2 flex items-center gap-1.5 text-ink-soft"><MapPin className="size-4 text-brand-600" />{t(`loc.${p.neighbourhood}.name` as 'loc.ixelles.name')} · {p.address}</p>
          </div>
          <div className="flex items-center gap-2">
            <RatingBadge rating={p.rating} reviews={p.reviews} />
            <button onClick={share} className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-3.5 py-2 text-sm font-semibold hover:bg-mist">
              <Share2 className="size-4" /> {t('common.share')}
            </button>
            <FavouriteButton id={p.id} withLabel />
          </div>
        </div>

        {/* Gallery */}
        <div className="relative mt-6 grid gap-2 overflow-hidden rounded-2xl md:h-[460px] md:grid-cols-4 md:grid-rows-2">
          {p.images.slice(0, 5).map((src, i) => (
            <button key={src + i} onClick={() => setLightbox(i)} className={`group overflow-hidden bg-mist ${i === 0 ? 'aspect-[4/3] md:col-span-2 md:row-span-2 md:aspect-auto' : 'hidden md:block'}`} aria-label={t('details.photoOf', { i: i + 1, n: p.images.length })}>
              <img src={src} alt={`${p.name} — ${i + 1}`} className="size-full object-cover transition duration-500 group-hover:scale-[1.03]" loading={i === 0 ? 'eager' : 'lazy'} />
            </button>
          ))}
          <Button variant="light" size="sm" className="absolute bottom-4 end-4" onClick={() => setLightbox(0)}>
            <Grid2x2 className="size-4" /> {t('details.photos')} ({p.images.length})
          </Button>
        </div>
      </div>

      <div className="container-x mt-10 grid gap-12 lg:grid-cols-[1fr_380px]">
        <div className="min-w-0 space-y-12">
          {/* Overview */}
          <section>
            <h2 className="mb-4 font-display text-2xl">{t('details.overview')}</h2>
            <p className="text-lg leading-relaxed text-ink">{L(p.short)}</p>
            <p className="mt-3 leading-relaxed text-ink-soft">{t(`categoryLong.${p.category}`)}</p>
            <p className="mt-3 leading-relaxed text-ink-soft">{t(`loc.${p.neighbourhood}.text` as 'loc.ixelles.text')}</p>
            <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
              {facts.map((f) => (
                <div key={f.label} className="rounded-xl border border-line p-3.5">
                  <dt className="flex items-center gap-1.5 text-xs text-muted"><f.icon className="size-3.5" />{f.label}</dt>
                  <dd className="mt-1 font-semibold">{f.value}</dd>
                </div>
              ))}
            </dl>
          </section>

          {/* Amenities */}
          <section>
            <h2 className="mb-5 font-display text-2xl">{t('details.amenities')}</h2>
            <div className="grid gap-x-8 gap-y-7 sm:grid-cols-2">
              {groups.map(({ g, items }) => (
                <div key={g}>
                  <h3 className="mb-3 text-sm font-bold text-brand-800">{t(`amenityGroup.${g}`)}</h3>
                  <ul className="space-y-2.5">
                    {items.map((a) => {
                      const Icon = AMENITY_ICONS[a]
                      return <li key={a} className="flex items-center gap-3 text-[15px]"><Icon className="size-5 text-brand-600" />{t(`amenity.${a}`)}</li>
                    })}
                  </ul>
                </div>
              ))}
            </div>
          </section>

          {/* Location */}
          <section>
            <h2 className="mb-2 font-display text-2xl">{t('details.location')}</h2>
            <p className="mb-5 text-ink-soft"><span className="font-semibold text-ink">{t('details.address')}:</span> {p.address}</p>
            <BrusselsMap pins={[{ property: p, available: true }]} focus={p.id} height="h-80" query={backQuery} />
            <h3 className="mb-3 mt-6 font-semibold">{t('details.nearby')}</h3>
            <ul className="grid gap-2 sm:grid-cols-2">
              {p.pois.map((poi) => {
                const Icon = MODE_ICON[poi.mode]
                return (
                  <li key={poi.id} className="flex items-center justify-between gap-3 rounded-lg bg-mist px-4 py-3 text-sm">
                    <span className="font-medium">{t(`poi.${poi.id}`)}</span>
                    <span className="flex shrink-0 items-center gap-1.5 text-ink-soft"><Icon className="size-4" />{t(`mode.${poi.mode}`, { n: poi.minutes })}</span>
                  </li>
                )
              })}
            </ul>
          </section>

          {/* Policies */}
          <section>
            <div className="mb-5 flex flex-wrap items-center gap-3">
              <h2 className="font-display text-2xl">{t('details.policies')}</h2>
              <DemoBadge label={t('details.policiesNote')} />
            </div>
            <div className="grid gap-5 md:grid-cols-2">
              <div className="rounded-2xl border border-line p-5">
                <h3 className="flex items-center gap-2 font-semibold"><ShieldCheck className="size-5 text-brand-600" />{t('details.cancellation')}</h3>
                <p className="mt-3 text-sm font-semibold text-brand-800">{t(`policy.${p.cancellation}.name`)}</p>
                <p className="mt-1 text-sm leading-relaxed text-ink-soft">{t(`policy.${p.cancellation}.text`)}</p>
                <p className="mt-3 text-sm text-ink-soft">{p.payAtProperty ? t('policy.payAtProperty') : t('policy.noPayAtProperty')}</p>
              </div>
              <div className="rounded-2xl border border-line p-5">
                <h3 className="flex items-center gap-2 font-semibold"><CalendarDays className="size-5 text-brand-600" />{t('rules.title')}</h3>
                <ul className="mt-3 space-y-2 text-sm text-ink-soft">
                  <li className="flex gap-2"><Check className="size-4 shrink-0 text-leaf-600" />{t('details.checkIn')} {t('details.from', { t: p.checkIn })} · {t('details.checkOut')} {t('details.until', { t: p.checkOut })}</li>
                  <li className="flex gap-2"><Check className="size-4 shrink-0 text-leaf-600" />{t('calendar.minStay', { n: p.minNights })}</li>
                  {(['smoking', 'parties', 'quiet', 'pets', 'id'] as const).map((r) => <li key={r} className="flex gap-2"><Check className="size-4 shrink-0 text-leaf-600" />{t(`rules.${r}`)}</li>)}
                </ul>
              </div>
            </div>
          </section>
        </div>

        <aside className="hidden lg:block">
          <div className="sticky top-24">{bookingPanel}</div>
        </aside>
      </div>

      {/* Similar */}
      <section className="container-x mt-20">
        <h2 className="mb-6 font-display text-3xl">{t('details.similar')}</h2>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {similar.map((x) => <PropertyCard key={x.id} property={x} query={backQuery} checkIn={checkIn} checkOut={checkOut} />)}
        </div>
      </section>

      {/* Mobile booking bar */}
      <div className="no-print fixed inset-x-0 bottom-0 z-40 flex items-center justify-between gap-4 border-t border-line bg-white px-4 py-3 shadow-lift lg:hidden">
        <div>
          <p className="text-sm"><span className="text-lg font-bold">{price(p.price)}</span> {t('common.perNight')}</p>
          <p className="text-xs text-muted">{nights > 0 ? `${tn('nights', nights)} · ${price(breakdown.total, { cents: true })}` : t('card.selectDates')}</p>
        </div>
        <Button onClick={() => setSheet(true)}>{t('common.reserveNow')}</Button>
      </div>
      {!isDesktop && (
        <Modal open={sheet} onClose={() => setSheet(false)} title={p.name}>
          <div className="px-5 pt-5">{calendar}</div>
          <div className="p-4">{bookingPanel}</div>
        </Modal>
      )}

      {lightbox !== null && <Lightbox images={p.images} start={lightbox} title={p.name} onClose={() => setLightbox(null)} />}
    </div>
  )
}
