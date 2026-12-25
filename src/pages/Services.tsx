import { Check } from 'lucide-react'
import { useI18n } from '../i18n'
import { Seo } from '../components/Seo'
import { ButtonLink, Img, PageHead } from '../components/ui'

type Status = 'included' | 'optional' | 'confirm'
const CORE = ['rate', 'payment', 'changes'] as const
const EXTRA = [
  { id: 'transport', photo: 'brussels-cinquantenaire', status: ['optional', 'confirm'] },
  { id: 'meetings', photo: 'meeting-space', status: ['optional', 'confirm'] },
  { id: 'local', photo: 'brussels-grand-place', status: ['confirm'] },
] as const
const MARK: Record<Status, string> = { included: 'bg-navy border-navy', optional: 'bg-champagne border-champagne', confirm: 'bg-transparent border-gold' }

export default function Services() {
  const { c, img } = useI18n()
  const s = c.services
  const Mark = ({ k }: { k: Status }) => <span className={`inline-block size-3 shrink-0 rounded-full border-2 ${MARK[k]}`} aria-hidden />
  const Statuses = ({ list }: { list: readonly Status[] }) => <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm font-semibold text-navy">{list.map((k) => <li key={k} className="flex items-center gap-2"><Mark k={k} />{s.legend[k]}</li>)}</ul>
  return (
    <>
      <Seo {...c.meta.services} />
      <PageHead title={s.title} lead={s.lead} photo={img('services.header', 'hotel-salon')} />
      <div className="wrap py-8 sm:py-16">
        <dl className="card grid px-6 md:grid-cols-3">
          {(['included', 'optional', 'confirm'] as const).map((k) => <div key={k} className="border-line py-5 max-md:not-first:border-t md:not-first:border-s md:not-first:ps-6 md:pe-6"><dt className="flex items-center gap-2.5 font-semibold text-navy"><Mark k={k} />{s.legend[k]}</dt><dd className="mt-1 text-[0.95rem]">{s.legendText[k]}</dd></div>)}
        </dl>
      </div>
      <section className="wrap">
        <h2 className="h2">{s.coreTitle}</h2>
        <div className="mt-6 grid gap-4 sm:mt-8 sm:gap-5 lg:grid-cols-3">
          {CORE.map((id) => (
            <article key={id} className="card flex flex-col p-5 sm:p-8">
              <h3 className="h3">{s.items[id].title}</h3>
              <p className="mb-6 mt-3">{s.items[id].text}</p>
              <ul className="mt-auto space-y-2 border-t border-line pt-5 text-[0.95rem] text-navy">{s.items[id].points.map((x) => <li key={x} className="flex gap-2.5"><Check className="mt-1 size-4 shrink-0 text-gold" strokeWidth={1.75} aria-hidden />{x}</li>)}</ul>
            </article>
          ))}
        </div>
      </section>
      <section className="wrap py-14 sm:py-20">
        <h2 className="h2">{s.extraTitle}</h2>
        <div className="mt-7 grid gap-10 sm:mt-10 lg:grid-cols-3 lg:gap-8">
          {EXTRA.map(({ id, photo, status }) => (
            <article key={id}>
              <Img id={img(`services.${id}`, photo)} alt="" sizes="(min-width: 1024px) 380px, 100vw" className="aspect-[16/10] w-full rounded-2xl" />
              <h3 className="h3 mb-2 mt-5">{s.items[id].title}</h3>
              <Statuses list={status} />
              <p className="mt-3">{s.items[id].text}</p>
              <ul className="mt-4 border-t border-line text-[0.95rem] text-navy">{s.items[id].points.map((x) => <li key={x} className="border-b border-line py-2">{x}</li>)}</ul>
            </article>
          ))}
        </div>
      </section>
      <section className="frame pb-5"><div className="rounded-2xl bg-champagne-soft px-6 py-12 sm:px-12 xl:px-20 flex flex-wrap items-center justify-between gap-6"><div className="max-w-xl"><h2 className="h2">{s.ctaTitle}</h2><p className="mt-3">{s.ctaText}</p></div><ButtonLink to="/contact">{c.common.requestQuote}</ButtonLink></div></section>
    </>
  )
}
