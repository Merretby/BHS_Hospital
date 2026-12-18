import { useEffect } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import { CalendarCheck, CheckCircle2, Home as HomeIcon, Printer, SearchX } from 'lucide-react'
import { useI18n } from '../i18n'
import { useStore } from '../context/StoreContext'
import { BookingSummary } from '../components/booking/BookingSummary'
import { Button, ButtonLink } from '../components/ui/Button'
import { EmptyState } from '../components/common/Section'

export default function Confirmation() {
  const { ref = '' } = useParams()
  const [sp] = useSearchParams()
  const { t } = useI18n()
  const { getBooking } = useStore()
  const b = getBooking(ref)
  const autoPrint = sp.get('print') === '1'

  useEffect(() => {
    if (b && autoPrint) {
      const id = window.setTimeout(() => window.print(), 400)
      return () => window.clearTimeout(id)
    }
  }, [b, autoPrint])

  if (!b) {
    return (
      <div className="container-x py-20">
        <EmptyState icon={<SearchX className="size-6" />} title={t('confirmation.notFound')} action={<ButtonLink to="/my-bookings">{t('nav.myBookings')}</ButtonLink>} />
      </div>
    )
  }

  const confirmed = b.status === 'confirmed'
  return (
    <div className="bg-mist/50 py-12">
      <div className="container-x max-w-5xl">
        <div className="mb-8 text-center">
          <div className={`mx-auto mb-4 grid size-16 place-items-center rounded-full ${confirmed ? 'bg-leaf-100 text-leaf-700' : 'bg-red-50 text-red-600'}`}>
            <CheckCircle2 className="size-9" />
          </div>
          <h1 className="font-display text-3xl md:text-4xl">{confirmed ? t('confirmation.title') : t('confirmation.statusCancelled')}</h1>
          <p className="mx-auto mt-3 max-w-2xl text-ink-soft">{t('confirmation.text')}</p>
          <p className="mx-auto mt-5 inline-block rounded-lg border-2 border-amber-300 bg-amber-50 px-5 py-2.5 text-sm font-extrabold tracking-wide text-amber-900">{t('demo.notReal')}</p>
        </div>
        <BookingSummary b={b} />
        <div className="no-print mt-8 flex flex-wrap justify-center gap-3">
          <ButtonLink to={`/my-bookings?ref=${b.reference}`}><CalendarCheck className="size-5" />{t('confirmation.viewBooking')}</ButtonLink>
          <Button variant="outline" onClick={() => window.print()}><Printer className="size-5" />{t('confirmation.print')}</Button>
          <ButtonLink to="/" variant="ghost"><HomeIcon className="size-5" />{t('common.returnHome')}</ButtonLink>
        </div>
      </div>
    </div>
  )
}
