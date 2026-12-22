import type { ReactNode } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { fill, useI18n } from '../i18n'
import { findDetail } from '../data/details'
import { findProperty, PROPERTIES } from '../data/properties'
import type { Property } from '../types'
import { withQuery } from '../utils/criteria'
import { Gallery } from '../components/Gallery'
import { useLightbox } from '../components/Lightbox'
import { PropertyExperience } from '../components/property/PropertyExperience'
import { enquiryPath, PropertyCard } from '../components/PropertyCard'
import { Seo } from '../components/Seo'
import { ButtonLink, KeyTag, L, WhatsAppIcon, WhatsAppLink } from '../components/ui'
import NotFound from './NotFound'

/** Splits facts into what can be shown and what is still waiting for validation. */
function useFacts(p: Property) {
  const { c, n, area } = useI18n()
  const f = c.facts
  const yesNo = (v?: boolean) => (v === undefined ? undefined : v ? c.common.yes : c.common.no)
  const apartment: [string, string | undefined][] = [
    [f.type, p.type ? f.types[p.type] : f.kinds[p.kind]],
    [c.acc.area, area(p.area)],
    [f.size, p.size === undefined ? undefined : fill(f.sqm, { n: p.size })],
    [f.guests, p.guests === undefined ? undefined : n('guests', p.guests)],
    [f.bedrooms, p.bedrooms === undefined ? undefined : n('bedrooms', p.bedrooms)],
    [f.beds, p.beds && f.bedOptions[p.beds]],
    [f.bathrooms, p.bathrooms === undefined ? undefined : n('bathrooms', p.bathrooms)],
    [f.floor, p.floor === undefined ? undefined : p.floor === 0 ? f.ground : fill(f.floorN, { n: p.floor })],
    [f.lift, yesNo(p.lift)],
    [f.stepFree, yesNo(p.stepFree)],
    [f.internalStairs, yesNo(p.internalStairs)],
    [f.kitchen, yesNo(p.kitchen)],
    [f.laundry, p.laundry && f.laundryOptions[p.laundry]],
    [f.wifi, yesNo(p.wifi)],
    [f.parking, yesNo(p.parking)],
    [f.housekeeping, undefined],
  ]
  const hotel: [string, string | undefined][] = [[f.type, f.kinds.hotel], [c.acc.area, area(p.area)], [f.roomTypes, undefined], [f.breakfast, undefined], [f.cancellation, undefined], [f.receptionHours, undefined], [f.stepFree, undefined], [f.parking, undefined]]
  const all = p.kind === 'hotel' ? hotel : apartment
  return { known: all.filter((r): r is [string, string] => !!r[1]), pending: all.filter((r) => !r[1]).map((r) => r[0]) }
}

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="border-t border-line py-10"><h2 className="h3 mb-5">{title}</h2>{children}</section>
)

export default function PropertyPage() {
  const property = findProperty(useParams().slug)
  if (!property) return <NotFound />
  const detail = findDetail(property.slug)
  return detail ? <PropertyExperience key={property.slug} p={property} detail={detail} /> : <Detail key={property.slug} p={property} />
}

function Detail({ p }: { p: Property }) {
  const { c, d, area, nameOf } = useI18n()
  const [params] = useSearchParams()
  const { known, pending } = useFacts(p)
  const { open, lightbox } = useLightbox(p.photos)
  const t = c.property
  const query = params.toString()
  const name = nameOf(p)
  const texts = d.properties[p.slug]
  const lead = texts?.lead || (p.sample ? t.sampleLead : fill(p.kind === 'hotel' ? t.hotelLead : t.residenceLead, { name }))
  const quote = enquiryPath(query, { property: p.slug })
  const similar = PROPERTIES.filter((x) => x.kind === p.kind && x.slug !== p.slug).sort((a, b) => Number(b.area === p.area) - Number(a.area === p.area)).slice(0, 3)
  const back = withQuery('/accommodation', p.kind === 'hotel' && !query.includes('kind=') ? 'kind=hotel' : query)

  return (
    <>
      <Seo title={`${name} | BHS Hospitality`} description={lead} />
      <div className="wrap pb-24 pt-6 max-lg:pb-10">
        <L to={back} className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-navy hover:underline"><ArrowLeft className="size-4 rtl:-scale-x-100" aria-hidden />{t.back}</L>
        <header className="mb-8 mt-3 flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="flex flex-wrap items-center gap-x-4 gap-y-2"><KeyTag>{area(p.area)}</KeyTag>{c.facts.kinds[p.kind]}{p.sample && <span className="text-gold">{c.common.sample}</span>}</p>
            <h1 className="h1 mt-4">{name}</h1>
          </div>
          <ButtonLink to={quote} className="max-lg:hidden">{c.common.requestQuote}</ButtonLink>
        </header>
        <Gallery photos={p.photos} name={name} onOpen={open} />{lightbox}

        <div className="mt-10 grid grid-cols-1 gap-x-16 lg:grid-cols-[minmax(0,1fr)_22rem]">
          <div>
            <p className="mb-10 font-serif text-2xl leading-snug text-navy">{lead}</p>
            {p.sample && <p className="mb-10 rounded-xl bg-champagne-soft px-5 py-4">{t.sampleNote}</p>}
            <Section title={t.info}>
              <dl className="grid gap-x-12 sm:grid-cols-2">
                {known.map(([k, v]) => <div key={k} className="flex justify-between gap-6 border-b border-line py-3"><dt>{k}</dt><dd className="text-end font-semibold text-navy">{v}</dd></div>)}
              </dl>
              {pending.length > 0 && (
                <div className="mt-7 text-[0.95rem]">
                  <h3 className="text-lg">{t.pendingTitle}</h3>
                  <p className="mt-1">{t.pendingText}</p>
                  <ul className="mt-3 flex flex-wrap gap-2">{pending.map((k) => <li key={k} className="rounded-md border border-dashed border-[#b9a67f] px-3 py-1 text-sm">{k}</li>)}</ul>
                </div>
              )}
            </Section>

            {p.kind === 'hotel' && (
              <>
                <Section title={t.hotelRooms}>
                  <div className="overflow-x-auto"><table className="w-full min-w-[540px] text-start text-[0.95rem]">
                    <thead><tr className="border-b border-navy">{t.hotelRoomsList.map((h) => <th key={h} scope="col" className="py-3 pe-4 text-start font-semibold text-navy">{h}</th>)}</tr></thead>
                    <tbody>{[0, 1, 2].map((r) => <tr key={r} className="border-b border-line">{t.hotelRoomsList.map((h) => <td key={h} className="py-3.5 pe-4 text-muted">{c.common.pending}</td>)}</tr>)}</tbody>
                  </table></div>
                </Section>
                <Section title={t.hotelGroup}>
                  <p className="mb-5 max-w-xl">{t.hotelGroupText}</p>
                  <L to={enquiryPath(query, { property: p.slug, profile: 'embassies' })} className="link">{t.hotelGroupCta}</L>
                </Section>
              </>
            )}

            {p.kind === 'apartment' && (
              <Section title={t.keysTitle}>
                <p className="max-w-2xl whitespace-pre-line">{texts?.arrival || t.keysGeneric}</p>
              </Section>
            )}

            <Section title={t.areaTitle}><p className="max-w-2xl"><strong className="font-semibold text-navy">{area(p.area)}.</strong> {c.areas[p.area].text}</p><p className="mt-2 text-[0.95rem] text-muted">{t.areaNote}</p></Section>
          </div>

          <aside className="lg:order-none">
            <div className="rounded-xl border border-line bg-paper p-6 shadow-panel lg:sticky lg:top-28">
              <h2 className="text-2xl">{t.panelTitle}</h2>
              <p className="mt-2">{t.panelText}</p>
              <ButtonLink to={quote} className="mt-5 w-full">{fill(t.quoteFor, { name })}</ButtonLink>
              <WhatsAppLink kind="new" className="mt-3 flex min-h-11 items-center justify-center gap-2 text-sm font-semibold text-navy hover:underline"><WhatsAppIcon />{c.common.whatsappMessage}</WhatsAppLink>
              <p className="mt-3 border-t border-line pt-3 text-sm text-muted">{t.panelNote}</p>
            </div>
          </aside>
        </div>
      </div>

      <section className="border-t border-line py-16"><div className="wrap">
        <h2 className="h2 mb-8">{t.similar}</h2>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{similar.map((x) => <PropertyCard key={x.slug} p={x} query={query} />)}</div>
      </div></section>
      <div className="sticky bottom-0 z-30 border-t border-line bg-ivory p-3 lg:hidden"><ButtonLink to={quote} className="w-full">{c.common.requestQuote}</ButtonLink></div>
    </>
  )
}
