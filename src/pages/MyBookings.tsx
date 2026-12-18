import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { CalendarCheck, CalendarX, Eye, Heart, History, Printer, Search, XCircle } from 'lucide-react'
import { useI18n, type TKey } from '../i18n'
import { useStore } from '../context/StoreContext'
import { useToast } from '../context/ToastContext'
import { APARTMENTS, getPropertyById } from '../data/apartments'
import type { Booking } from '../types'
import { todayISO } from '../utils/dates'
import { BookingSummary, StatusPill } from '../components/booking/BookingSummary'
import { PropertyCard } from '../components/property/PropertyCard'
import { EmptyState } from '../components/common/Section'
import { Modal } from '../components/ui/Modal'
import { Button, ButtonLink } from '../components/ui/Button'
import { DemoBadge } from '../components/common/Badges'

type Tab = 'upcoming' | 'past' | 'cancelled' | 'favourites'

export default function MyBookings() {
  const { t, tn, date, price } = useI18n()
  const { bookings, cancelBooking, getBooking, favourites } = useStore()
  const toast = useToast()
  const navigate = useNavigate()
  const [sp, setSp] = useSearchParams()
  const [tab, setTab] = useState<Tab>('upcoming')
  const [viewing, setViewing] = useState<Booking | null>(null)
  const [confirmCancel, setConfirmCancel] = useState<Booking | null>(null)
  const [lookup, setLookup] = useState({ ref: '', email: '' })
  const [lookupError, setLookupError] = useState<TKey | ''>('')

  // open a booking passed in the URL (from the confirmation page)
  useEffect(() => {
    const ref = sp.get('ref')
    const b = ref ? getBooking(ref) : undefined
    if (b) {
      setViewing(b)
      setTab(b.status === 'cancelled' ? 'cancelled' : b.checkOut < todayISO() ? 'past' : 'upcoming')
    }
  }, [sp, getBooking])

  const today = todayISO()
  const groups = useMemo(() => {
    const sorted = [...bookings].sort((a, b) => a.checkIn.localeCompare(b.checkIn))
    return {
      upcoming: sorted.filter((b) => b.status === 'confirmed' && b.checkOut >= today),
      past: sorted.filter((b) => b.status === 'confirmed' && b.checkOut < today).reverse(),
      cancelled: sorted.filter((b) => b.status === 'cancelled'),
    }
  }, [bookings, today])

  const closeView = () => {
    setViewing(null)
    if (sp.get('ref')) {
      sp.delete('ref')
      setSp(sp, { replace: true })
    }
  }

  const onLookup = (e: FormEvent) => {
    e.preventDefault()
    if (!lookup.ref.trim() || !lookup.email.trim()) return setLookupError('errors.required')
    const b = getBooking(lookup.ref)
    if (!b || b.guest.email.toLowerCase() !== lookup.email.trim().toLowerCase()) return setLookupError('errors.notFound')
    setLookupError('')
    setViewing(b)
  }

  const doCancel = () => {
    if (!confirmCancel) return
    cancelBooking(confirmCancel.reference)
    toast(t('my.cancelled_toast'))
    if (viewing?.reference === confirmCancel.reference) setViewing({ ...confirmCancel, status: 'cancelled' })
    setConfirmCancel(null)
  }

  const tabs: { id: Tab; icon: typeof Heart; count: number }[] = [
    { id: 'upcoming', icon: CalendarCheck, count: groups.upcoming.length },
    { id: 'past', icon: History, count: groups.past.length },
    { id: 'cancelled', icon: CalendarX, count: groups.cancelled.length },
    { id: 'favourites', icon: Heart, count: favourites.length },
  ]
  const empty: Record<Exclude<Tab, 'favourites'>, TKey> = { upcoming: 'my.emptyUpcoming', past: 'my.emptyPast', cancelled: 'my.emptyCancelled' }

  const BookingRow = ({ b }: { b: Booking }) => {
    const p = getPropertyById(b.propertyId)
    return (
      <article className="card flex flex-col overflow-hidden sm:flex-row">
        {p && <img src={p.images[0]} alt="" className="h-40 w-full object-cover sm:h-auto sm:w-52" />}
        <div className="flex flex-1 flex-col gap-4 p-5 md:flex-row md:items-center">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-sm font-bold text-brand-800" dir="ltr">{b.reference}</span>
              <StatusPill b={b} />
            </div>
            <h3 className="mt-1.5 font-semibold">{p?.name}</h3>
            <p className="text-sm text-ink-soft">{date(b.checkIn, 'medium')} → {date(b.checkOut, 'medium')} · {tn('nights', b.price.nights)}</p>
            <p className="text-sm text-ink-soft">{tn('guests', b.adults + b.children)} · {b.customerType === 'corporate' ? `${t('booking.corporate')} — ${b.corporate?.company}` : t('booking.individual')}</p>
          </div>
          <div className="md:text-end">
            <p className="text-xs text-muted">{t('common.total')}</p>
            <p className="text-xl font-bold">{price(b.price.total, { cents: true })}</p>
            <div className="mt-3 flex flex-wrap gap-2 md:justify-end">
              <Button size="sm" variant="outline" onClick={() => setViewing(b)}><Eye className="size-4" />{t('my.view')}</Button>
              <Button size="sm" variant="ghost" onClick={() => navigate(`/confirmation/${b.reference}?print=1`)} aria-label={t('confirmation.print')}><Printer className="size-4" /></Button>
              {b.status === 'confirmed' && b.checkOut >= today && (
                <Button size="sm" variant="danger" onClick={() => setConfirmCancel(b)}><XCircle className="size-4" />{t('common.cancel')}</Button>
              )}
            </div>
          </div>
        </div>
      </article>
    )
  }

  return (
    <div className="bg-mist/50 pb-20">
      <div className="border-b border-line bg-white">
        <div className="container-x py-10">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-display text-4xl">{t('my.title')}</h1>
            <DemoBadge label={t('my.session')} />
          </div>
          <p className="mt-2 max-w-2xl text-ink-soft">{t('my.intro')}</p>
        </div>
      </div>

      <div className="container-x mt-8 grid items-start gap-8 lg:grid-cols-[1fr_320px]">
        <div>
          <div className="mb-6 flex gap-1 overflow-x-auto rounded-xl border border-line bg-white p-1" role="tablist">
            {tabs.map(({ id, icon: Icon, count }) => (
              <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className={`flex shrink-0 items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition ${tab === id ? 'bg-brand-600 text-white' : 'text-ink-soft hover:bg-mist'}`}>
                <Icon className="size-4" />{t(`my.${id}`)}
                <span className={`rounded-full px-1.5 text-xs ${tab === id ? 'bg-white/20' : 'bg-mist'}`}>{count}</span>
              </button>
            ))}
          </div>

          <div role="tabpanel" className="space-y-4">
            {tab === 'favourites' ? (
              favourites.length ? (
                <div className="grid gap-6 sm:grid-cols-2">
                  {APARTMENTS.filter((p) => favourites.includes(p.id)).map((p) => <PropertyCard key={p.id} property={p} />)}
                </div>
              ) : (
                <EmptyState icon={<Heart className="size-6" />} title={t('my.emptyFav')} action={<ButtonLink to="/apartments">{t('my.browse')}</ButtonLink>} />
              )
            ) : groups[tab].length ? (
              groups[tab].map((b) => <BookingRow key={b.reference} b={b} />)
            ) : (
              <EmptyState icon={<CalendarCheck className="size-6" />} title={t(empty[tab])} action={tab === 'upcoming' ? <ButtonLink to="/search">{t('nav.bookStay')}</ButtonLink> : undefined} />
            )}
          </div>
        </div>

        <aside className="card p-6 lg:sticky lg:top-24">
          <h2 className="flex items-center gap-2 font-semibold"><Search className="size-5 text-brand-600" />{t('my.lookupTitle')}</h2>
          <form onSubmit={onLookup} noValidate className="mt-4 space-y-4">
            <div>
              <label htmlFor="lk-ref" className="field-label">{t('my.reference')}</label>
              <input id="lk-ref" dir="ltr" className="field font-mono uppercase" placeholder="BHS-DEMO-XXXX-XXXX" value={lookup.ref} onChange={(e) => setLookup({ ...lookup, ref: e.target.value })} />
            </div>
            <div>
              <label htmlFor="lk-email" className="field-label">{t('my.email')}</label>
              <input id="lk-email" type="email" dir="ltr" className="field" value={lookup.email} onChange={(e) => setLookup({ ...lookup, email: e.target.value })} />
            </div>
            {lookupError && <p role="alert" className="text-sm font-medium text-red-600">{t(lookupError)}</p>}
            <Button type="submit" className="w-full">{t('my.find')}</Button>
          </form>
          <p className="mt-4 text-xs text-muted">{t('my.session')}</p>
          <Link to="/contact" className="mt-2 block text-sm font-semibold text-brand-700 hover:underline">{t('contact.bookingCta')}</Link>
        </aside>
      </div>

      <Modal open={!!viewing} onClose={closeView} title={viewing?.reference} size="lg">
        {viewing && (
          <div className="p-4 sm:p-6">
            <BookingSummary b={getBooking(viewing.reference) ?? viewing} />
            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <Button variant="outline" onClick={() => navigate(`/confirmation/${viewing.reference}?print=1`)}><Printer className="size-4" />{t('confirmation.print')}</Button>
              {(getBooking(viewing.reference) ?? viewing).status === 'confirmed' && viewing.checkOut >= today && (
                <Button variant="danger" onClick={() => setConfirmCancel(getBooking(viewing.reference) ?? viewing)}>{t('my.cancel')}</Button>
              )}
            </div>
          </div>
        )}
      </Modal>

      <Modal open={!!confirmCancel} onClose={() => setConfirmCancel(null)} title={t('my.cancelConfirmTitle')} size="sm">
        <div className="p-6">
          <p className="text-ink-soft">{t('my.cancelConfirmText', { ref: confirmCancel?.reference ?? '' })}</p>
          <div className="mt-6 flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setConfirmCancel(null)}>{t('my.keep')}</Button>
            <Button variant="danger" className="bg-red-600 text-white hover:bg-red-700" onClick={doCancel}>{t('my.cancel')}</Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
