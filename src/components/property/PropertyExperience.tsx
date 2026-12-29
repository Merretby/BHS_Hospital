import { useSearchParams } from 'react-router-dom'
import { KeyRound, X } from 'lucide-react'
import { categoryForBedrooms, findCategory, type CategoryId, type Detail } from '../../data/details'
import { PHONE_CROPS, photoSrc } from '../../data/media'
import { fill, useI18n } from '../../i18n'
import type { Property } from '../../types'
import { withQuery } from '../../utils/criteria'
import { Gallery } from '../Gallery'
import { useLightbox } from '../Lightbox'
import { enquiryPath } from '../PropertyCard'
import { Seo } from '../Seo'
import { ButtonLink, Img, KeyTag, L } from '../ui'
import { CategoryCard, type Bed } from './CategoryCard'
import { ArrivalSection, FacilitiesSection, GroupSection, RateSection, ServicesSection } from './Sections'

/** The written descriptions of services and facilities name these two buildings, so other properties show titles and conditions only. */
const FLORENCE = 'thon-residence-florence'
const BRISTOL = 'thon-hotel-bristol-stephanie'

/** Complete page for a property with accommodation categories. The chosen category lives in the address, so reloads, shares and language changes keep it. */
export function PropertyExperience({ p, detail }: { p: Property; detail: Detail }) {
  const { c, d, nameOf, area } = useI18n()
  const [params, setParams] = useSearchParams()
  const { open, lightbox } = useLightbox(detail.gallery)
  const name = nameOf(p)
  const own = d.properties[detail.slug]
  const t = {
    lead: own.lead || fill(p.kind === 'hotel' ? c.property.hotelLead : c.property.residenceLead, { name }),
    district: own.district || area(p.area),
    arrival: own.arrival.split('\n').filter((x) => x.trim()),
  }

  const category = params.has('category') ? findCategory(p.slug, params.get('category')) : categoryForBedrooms(p.slug, params.get('bedrooms'))
  const bedParam = params.get('bed')
  const bed: Bed = category?.bedChoice && (bedParam === 'double' || bedParam === 'twin') ? bedParam : ''
  const select = (id: CategoryId | '', nextBed: Bed = '') => {
    const q = new URLSearchParams(params)
    // An empty value means "removed by the visitor", so a bedroom filter does not select it again
    q.set('category', id)
    if (nextBed) q.set('bed', nextBed)
    else q.delete('bed')
    setParams(q, { replace: true, preventScrollReset: true })
  }

  const search = new URLSearchParams(params)
  search.delete('category')
  search.delete('bed')
  const base = search.toString()
  const quoteFor = (id?: string, b: Bed = '') => enquiryPath(base, { property: p.slug, ...(id ? { category: id } : {}), ...(b ? { bed: b } : {}) })
  const quote = quoteFor(category?.id, bed)
  const group = detail.groupStays ? `${quote}&group=1` : undefined
  const catalogue = withQuery('/accommodation', p.kind === 'hotel' && !base.includes('kind=') ? 'kind=hotel' : base)

  const nav = [
    ['gallery', d.sections.gallery], ['categories', p.kind === 'hotel' ? d.sections.rooms : d.sections.apartments],
    detail.services && ['services', d.sections.services], detail.facilities && ['facilities', d.sections.facilities], detail.groupStays && ['groups', d.sections.groups], ['arrival', d.sections.arrival],
  ].filter((x): x is string[] => !!x)

  return (
    <>
      <Seo title={`${name} | BHS Hospitality`} description={t.lead} />

      <div className="frame">
        <picture>
          {PHONE_CROPS.includes(detail.hero) && <source media="(max-width: 639px)" srcSet={`/images/${detail.hero}-m.webp`} />}
          <img src={photoSrc(detail.hero, 1600)} alt={name} fetchPriority="high" className="aspect-[4/5] max-h-[52svh] w-full rounded-2xl object-cover sm:aspect-[16/9] lg:aspect-auto lg:h-[38rem] lg:max-h-none" />
        </picture>
      </div>
      <header className="wrap relative -mt-16 sm:-mt-24 lg:-mt-32">
        <div className="card grid gap-x-16 gap-y-5 sm:gap-y-7 p-5 shadow-panel sm:p-10 lg:grid-cols-[1.5fr_1fr] lg:items-end">
          <div>
            <nav aria-label={d.breadcrumb}>
              <ol className="flex flex-wrap items-center gap-x-2 text-sm text-muted [&>li:not(:first-child)]:before:me-2 [&>li:not(:first-child)]:before:content-['/']">
                <li><L to="/" className="hover:text-navy hover:underline">{c.nav.home}</L></li>
                <li><L to={catalogue} className="hover:text-navy hover:underline">{c.acc.tabs[p.kind]}</L></li>
                <li aria-current="page" className="text-navy max-sm:sr-only"><bdi>{name}</bdi></li>
              </ol>
            </nav>
            <h1 className="h1 mt-2 sm:mt-4"><bdi>{name}</bdi></h1>
            <p className="mt-4"><KeyTag>{t.district}</KeyTag></p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row lg:flex-col">
            <ButtonLink to={quote} className="max-lg:hidden">{d.requestRate}</ButtonLink>
            {group && <ButtonLink tone="outline" to={group} className="sm:flex-1 lg:flex-none">{d.planGroup}</ButtonLink>}
            <a href="#gallery" className="link self-center py-2 max-sm:self-start">{d.explore}</a>
          </div>
          <div className="border-t border-line pt-6 lg:col-span-2"><p className="lead max-w-4xl">{t.lead}</p></div>
        </div>
      </header>

      {p.slug === FLORENCE && detail.arrival.keys && (
        <section className="wrap mt-6" aria-labelledby="key-box">
          <div className="flex gap-4 rounded-xl border border-champagne bg-champagne-soft p-5 sm:items-center sm:gap-6 sm:p-7">
            <span className="grid size-11 shrink-0 place-items-center rounded-full bg-navy text-champagne" aria-hidden><KeyRound className="size-5" strokeWidth={1.5} /></span>
            <div className="flex-1"><h2 id="key-box" className="text-xl">{d.arrival.boxTitle}</h2><p className="mt-1 max-w-3xl">{d.arrival.boxText}</p></div>
            <a href="#arrival" className="link shrink-0 self-center max-sm:hidden">{d.arrival.keysTitle}</a>
          </div>
        </section>
      )}

      <div className="sticky top-[4.25rem] z-30 mt-10 border-y border-line bg-ivory max-lg:hidden sm:top-[5.25rem]">
        <div className="wrap flex min-h-16 items-center justify-between gap-8">
          <nav aria-label={name} className="flex gap-7">{nav.map(([id, label]) => <a key={id} href={`#${id}`} className="py-4 text-navy hover:text-gold">{label}</a>)}</nav>
          <div className="flex items-center gap-4 text-sm">
            {category ? <span className="flex items-center gap-1"><span className="text-muted">{d.selection}:</span> <strong className="font-semibold text-navy"><bdi>{d.categories[category.id].name}</bdi></strong><button type="button" className="grid size-9 place-items-center text-muted hover:text-navy" onClick={() => select('')} aria-label={d.clear}><X className="size-4" /></button></span> : <span className="text-muted">{d.noSelection}</span>}
            <ButtonLink to={quote} className="min-h-11">{d.requestRate}</ButtonLink>
          </div>
        </div>
      </div>

      <div className="wrap scroll-mt-40 pt-8 sm:pt-12 lg:pt-14"><Gallery photos={detail.gallery} name={name} onOpen={open} /></div>

      <div id="categories" className="wrap scroll-mt-36 space-y-12 pt-12 sm:space-y-16 sm:pt-24">
        {detail.groups.map((g) => (
          <section key={g.id} aria-labelledby={`group-${g.id}`}>
            <h2 id={`group-${g.id}`} className="h2">{d.groups[g.id].title}</h2>
            <p className="lead mt-3 max-w-2xl">{d.groups[g.id].text}</p>
            <div className={`mt-8 grid grid-cols-1 gap-6 ${g.categories.length > 1 ? 'lg:grid-cols-2' : ''}`}>
              {g.categories.map((k) => <CategoryCard key={k.id} category={k} kind={p.kind} wide={g.categories.length === 1} selected={category?.id === k.id} bed={category?.id === k.id ? bed : ''} quote={quoteFor(k.id, category?.id === k.id ? bed : '')} onSelect={(on, b) => select(on ? k.id : '', b)} onOpen={open} />)}
            </div>
          </section>
        ))}
        {detail.official && <p className="max-w-3xl text-sm text-muted">{d.factsNote}</p>}
      </div>

      {detail.services && <ServicesSection services={detail.services} own={p.slug === FLORENCE} />}
      {detail.facilities && <FacilitiesSection own={p.slug === BRISTOL} facilities={detail.facilities} onOpen={open} />}
      {detail.groupStays && group && <GroupSection photo={detail.groupStays.photo} to={group} />}
      <ArrivalSection arrival={detail.arrival} kind={p.kind} steps={t.arrival} own={p.slug === FLORENCE || p.slug === BRISTOL} />
      <section className="wrap pb-16"><h2 className="h3">{c.property.areaTitle}</h2><p className="mt-3 max-w-2xl"><strong className="font-semibold text-navy">{area(p.area)}.</strong> {c.areas[p.area].text}</p></section>
      <RateSection kind={p.kind} to={quote} group={group} />

      <div className="sticky bottom-0 z-30 border-t border-line bg-ivory p-3 lg:hidden">
        {category && <p className="mb-2 flex items-center justify-center gap-2 text-sm text-navy"><Img id={category.photos[0].id} alt="" sizes="48px" className="h-7 w-10 rounded" /><bdi className="font-semibold">{d.categories[category.id].name}</bdi></p>}
        <ButtonLink to={quote} className="w-full">{d.requestRate}</ButtonLink>
      </div>
      {lightbox}
    </>
  )
}
