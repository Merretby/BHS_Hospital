import { ArrowRight } from 'lucide-react'
import { useI18n } from '../i18n'
import { Seo } from '../components/Seo'
import { ButtonLink, Img, L, PageHead } from '../components/ui'

/** `offer`: part of the stay itself, detailed in the quote. `request`: arranged only when asked for. */
type Status = 'offer' | 'request'
const CORE = [
  { id: 'accommodation', to: '/accommodation' },
  { id: 'extended', to: '/extended-stays' },
  { id: 'assistance', to: '/#guest-assistance' },
] as const
const EXTRA = [
  { id: 'transport', photo: 'brussels-cinquantenaire' },
  { id: 'vip', photo: 'hotel-salon' },
  { id: 'meetings', photo: 'meeting-space' },
] as const
const MARK: Record<Status, string> = { offer: 'bg-navy border-navy', request: 'bg-transparent border-gold' }

export default function Services() {
  const { c, img } = useI18n()
  const s = c.services
  const Mark = ({ k }: { k: Status }) => <span className={`inline-block size-3 shrink-0 rounded-full border-2 ${MARK[k]}`} aria-hidden />
  const Label = ({ k }: { k: Status }) => <p className="flex items-center gap-2 text-sm font-semibold text-navy"><Mark k={k} />{s.legend[k]}</p>
  const cta = { accommodation: c.nav.cta, extended: s.extendedCta, assistance: c.home.stayTitle }
  return (
    <>
      <Seo {...c.meta.services} />
      <PageHead title={s.title} lead={s.lead} photo={img('services.header', 'living-kitchen')} />
      <section className="wrap pt-8 sm:pt-16">
        <h2 className="h2">{s.coreTitle}</h2>
        <div className="mt-4 max-w-2xl"><Label k="offer" /><p className="mt-1.5">{s.legendText.offer}</p></div>
        <div className="mt-6 grid gap-4 sm:mt-8 sm:gap-5 lg:grid-cols-3">
          {CORE.map(({ id, to }) => (
            <article key={id} className="card flex flex-col p-5 sm:p-8">
              <h3 className="h3">{s.items[id].title}</h3>
              <p className="mb-5 mt-3">{s.items[id].text}</p>
              <L to={to} className="link mt-auto inline-flex min-h-11 items-center gap-2 self-start">{cta[id]}<ArrowRight className="size-4 shrink-0 rtl:-scale-x-100" aria-hidden /></L>
            </article>
          ))}
        </div>
      </section>
      <section className="wrap py-14 sm:py-20">
        <h2 className="h2">{s.extraTitle}</h2>
        <p className="mt-3 max-w-2xl">{s.legendText.request}</p>
        <div className="mt-7 grid gap-10 sm:mt-10 lg:grid-cols-3 lg:gap-8">
          {EXTRA.map(({ id, photo }) => (
            <article key={id}>
              <Img id={img(`services.${id}`, photo)} alt="" sizes="(min-width: 1024px) 380px, 100vw" className="aspect-[16/10] w-full rounded-2xl" />
              <h3 className="h3 mb-2 mt-5">{s.items[id].title}</h3>
              <Label k="request" />
              <p className="mt-3">{s.items[id].text}</p>
            </article>
          ))}
        </div>
      </section>
      <section className="frame pb-5"><div className="rounded-2xl bg-champagne-soft px-6 py-12 sm:px-12 xl:px-20 flex flex-wrap items-center justify-between gap-6"><div className="max-w-xl"><h2 className="h2">{s.ctaTitle}</h2><p className="mt-3">{s.ctaText}</p></div><ButtonLink to="/contact">{c.common.requestQuote}</ButtonLink></div></section>
    </>
  )
}
