import { ArrowRight, ArrowUpDown, Bath, BedDouble, Check, CookingPot, SquareParking, Users, Wifi } from 'lucide-react'
import { useI18n } from '../i18n'
import { findDetail } from '../data/details'
import { isOfficial, type Property } from '../types'
import { withQuery } from '../utils/criteria'
import { Img, KeyTag, L, btn } from './ui'

/** Property and enquiry links both carry the current search. */
export const enquiryPath = (query: string, extra: Record<string, string>) => {
  const q = new URLSearchParams(query)
  q.delete('sort')
  for (const [k, v] of Object.entries(extra)) q.set(k, v)
  return `/contact?${q}`
}

export function PropertyCard({ p, query }: { p: Property; query: string }) {
  const { c, d, n, area, nameOf, room } = useI18n()
  const official = isOfficial(p.photos[0].id)
  const detail = findDetail(p.slug)
  const text = detail ? d.properties[detail.slug].short : p.kind === 'hotel' ? c.acc.cardText.hotel : p.sample ? c.acc.cardText[p.type ?? 'apartment'] : c.acc.cardText.residence
  const amenities = [
    p.kitchen && { icon: CookingPot, label: c.facts.kitchen },
    p.lift && { icon: ArrowUpDown, label: c.facts.lift },
    p.parking && { icon: SquareParking, label: c.facts.parking },
    p.wifi && { icon: Wifi, label: c.facts.wifi },
  ].filter((a) => !!a)
  const known = p.guests !== undefined && p.bedrooms !== undefined
  const offer = p.kind === 'hotel' ? c.acc.offerHotel : c.acc.offerApartment
  return (
    <article className="group card relative flex flex-col overflow-hidden transition-[border-color,box-shadow] duration-200 hover:border-champagne hover:shadow-panel has-[h3_a:focus-visible]:outline-2 has-[h3_a:focus-visible]:outline-offset-4 has-[h3_a:focus-visible]:outline-gold">
      <div className="relative overflow-hidden">
        <Img id={p.photos[0].id} alt={official ? `${nameOf(p)}, ${room(p.photos[0].room)}` : `${room(p.photos[0].room)} (${c.common.representative})`} sizes="(min-width: 1024px) 520px, (min-width: 640px) 50vw, 100vw" className="aspect-[3/2] w-full transition-transform duration-500 ease-out group-hover:scale-[1.02]" />
        <KeyTag className="absolute start-3 top-3">{area(p.area)}</KeyTag>
        {!official && <span className="absolute bottom-2 end-2 rounded bg-navy/75 px-2 py-0.5 text-xs text-ivory">{c.common.representative}</span>}
      </div>
      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <p className="flex flex-wrap justify-between gap-x-3 text-sm text-muted"><span>{c.facts.kinds[p.kind]}</span>{p.sample && <span className="text-gold">{c.common.sample}</span>}</p>
        {/* The link stretches over the whole card, so the photo opens the page too */}
        <h3 className="mt-1 text-2xl"><L to={withQuery(`/accommodation/${p.slug}`, query)} className="outline-none after:absolute after:inset-0">{nameOf(p)}</L></h3>
        <p className="mt-2 text-[0.95rem]">{text}</p>
        {known ? (
          <>
            <ul className="mt-5 grid grid-cols-3 divide-x divide-line rounded-lg border border-line text-center text-sm text-navy rtl:divide-x-reverse">
              {([[Users, n('guests', p.guests!)], [BedDouble, n('bedrooms', p.bedrooms!)], [Bath, n('bathrooms', p.bathrooms ?? 1)]] as const).map(([Icon, label]) => <li key={label} className="flex flex-col items-center gap-1 px-1 py-2.5 leading-tight"><Icon className="size-[1.1rem] text-gold" strokeWidth={1.5} aria-hidden />{label}</li>)}
            </ul>
            <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-sm">
              {amenities.map(({ icon: Icon, label }) => <li key={label} className="flex items-center gap-1.5"><Icon className="size-4 text-muted" strokeWidth={1.5} aria-hidden />{label}</li>)}
            </ul>
          </>
        ) : (
          <div className="mt-5 rounded-lg bg-ivory px-4 py-3 text-sm">
            <p className="font-semibold text-navy">{c.acc.offerTitle}</p>
            <ul className="mt-1.5 space-y-1">{offer.map((x) => <li key={x} className="flex items-start gap-2"><Check className="mt-0.5 size-4 shrink-0 text-gold" strokeWidth={1.75} aria-hidden />{x}</li>)}</ul>
          </div>
        )}
        <div className="mt-auto pt-6">
          <L to={enquiryPath(query, { property: p.slug })} className={btn('primary', 'relative z-10 w-full px-4')}>{c.common.requestRates}</L>
          <p className="mt-3 flex items-center justify-center gap-2 text-sm font-semibold text-navy" aria-hidden>{c.common.viewDetails}<ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-1 rtl:-scale-x-100 rtl:group-hover:-translate-x-1" strokeWidth={1.75} /></p>
        </div>
      </div>
    </article>
  )
}
