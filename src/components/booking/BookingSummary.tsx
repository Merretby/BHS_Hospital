import { MapPin } from 'lucide-react'
import type { Booking } from '../../types'
import { useI18n } from '../../i18n'
import { getPropertyById } from '../../data/apartments'
import { PriceSummary } from './PriceSummary'

export function StatusPill({ b }: { b: Booking }) {
  const { t } = useI18n()
  return b.status === 'confirmed' ? (
    <span className="rounded-full bg-leaf-100 px-2.5 py-1 text-xs font-bold text-leaf-700">{t('confirmation.statusConfirmed')}</span>
  ) : (
    <span className="rounded-full bg-red-50 px-2.5 py-1 text-xs font-bold text-red-700">{t('confirmation.statusCancelled')}</span>
  )
}

/** Full, printable summary of a demo booking. */
export function BookingSummary({ b }: { b: Booking }) {
  const { t, tn, date, lang } = useI18n()
  const p = getPropertyById(b.propertyId)
  const dn = new Intl.DisplayNames([lang], { type: 'region' })
  const row = 'flex justify-between gap-4 py-1.5 text-sm'
  return (
    <div className="print-plain overflow-hidden rounded-2xl border border-line bg-white">
      <div className="bg-amber-50 px-5 py-2.5 text-center text-xs font-bold tracking-wide text-amber-900 ring-1 ring-amber-200">{t('demo.notReal')}</div>
      <div className="grid md:grid-cols-[260px_1fr]">
        {p && <img src={p.images[0]} alt={p.name} className="h-48 w-full object-cover md:h-full" />}
        <div className="p-5 md:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs text-muted">{t('confirmation.reference')}</p>
              <p className="font-mono text-lg font-bold tracking-wide text-brand-800" dir="ltr">{b.reference}</p>
            </div>
            <StatusPill b={b} />
          </div>
          {p && (
            <>
              <h3 className="mt-4 text-lg font-semibold">{p.name}</h3>
              <p className="flex items-center gap-1.5 text-sm text-ink-soft"><MapPin className="size-3.5" />{p.address}</p>
            </>
          )}
          <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-mist p-4 text-sm sm:grid-cols-4">
            <div><p className="text-xs text-muted">{t('search.checkIn')}</p><p className="font-semibold">{date(b.checkIn, 'medium')}</p>{p && <p className="text-xs text-muted">{t('details.from', { t: p.checkIn })}</p>}</div>
            <div><p className="text-xs text-muted">{t('search.checkOut')}</p><p className="font-semibold">{date(b.checkOut, 'medium')}</p>{p && <p className="text-xs text-muted">{t('details.until', { t: p.checkOut })}</p>}</div>
            <div><p className="text-xs text-muted">{t('price.nights')}</p><p className="font-semibold">{tn('nights', b.price.nights)}</p></div>
            <div><p className="text-xs text-muted">{t('search.guests')}</p><p className="font-semibold">{tn('adults', b.adults)}{b.children ? `, ${tn('children', b.children)}` : ''}</p></div>
          </div>
        </div>
      </div>
      <div className="grid gap-6 border-t border-line p-5 md:grid-cols-3 md:p-6">
        <div>
          <h4 className="mb-2 text-sm font-bold text-brand-800">{t('confirmation.guestDetails')}</h4>
          <p className="text-sm font-semibold">{b.guest.firstName} {b.guest.lastName}</p>
          <p className="text-sm text-ink-soft" dir="ltr">{b.guest.email}</p>
          <p className="text-sm text-ink-soft" dir="ltr">{b.guest.phone}</p>
          <p className="text-sm text-ink-soft">{dn.of(b.guest.country) ?? b.guest.country}</p>
          <p className="mt-2 text-sm text-ink-soft">{t('booking.purpose')}: {t(`booking.purposes.${b.guest.purpose}`)}</p>
          {b.guest.arrival && <p className="text-sm text-ink-soft">{t('booking.arrival')}: {b.guest.arrival}</p>}
          {b.guest.requests && <p className="mt-2 text-sm text-ink-soft">“{b.guest.requests}”</p>}
        </div>
        <div>
          <h4 className="mb-2 text-sm font-bold text-brand-800">{b.customerType === 'corporate' ? t('confirmation.companyDetails') : t('booking.customer')}</h4>
          {b.customerType === 'corporate' && b.corporate ? (
            <div className="text-sm text-ink-soft">
              <p className="font-semibold text-ink">{b.corporate.company}</p>
              {b.corporate.registration && <p dir="ltr">{b.corporate.registration}</p>}
              <p dir="ltr">{b.corporate.businessEmail}</p>
              <p>{t('booking.traveller')}: {b.corporate.traveller}</p>
              {b.corporate.address && <p>{b.corporate.address}</p>}
              {b.corporate.reference && <p>{t('booking.reference')}: {b.corporate.reference}</p>}
            </div>
          ) : (
            <p className="text-sm text-ink-soft">{t('booking.individual')}</p>
          )}
          <p className="mt-3 text-sm"><span className="text-muted">{t('booking.payment')}:</span> {t(`booking.methods.${b.payment}.name`)}</p>
          <p className="mt-1 text-xs text-muted">{t('confirmation.createdAt', { d: date(b.createdAt.slice(0, 10), 'medium') })}</p>
        </div>
        <div>
          <h4 className="mb-2 text-sm font-bold text-brand-800">{t('confirmation.priceDetails')}</h4>
          <div className={row}><span className="text-ink-soft">{t('price.nights')}</span><span>{tn('nights', b.price.nights)}</span></div>
          <PriceSummary price={b.price} grand />
        </div>
      </div>
    </div>
  )
}
