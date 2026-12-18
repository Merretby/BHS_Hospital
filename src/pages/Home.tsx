import { Link } from 'react-router-dom'
import { ArrowRight, Briefcase, Check, Headset, KeyRound, MapPin, Quote, Star } from 'lucide-react'
import { useI18n } from '../i18n'
import { APARTMENTS } from '../data/apartments'
import { LOCATIONS } from '../data/locations'
import { TESTIMONIALS } from '../data/testimonials'
import { SERVICES } from '../data/services'
import { SearchBar } from '../components/search/SearchBar'
import { PropertyCard } from '../components/property/PropertyCard'
import { SectionHeading } from '../components/common/Section'
import { DemoBadge } from '../components/common/Badges'
import { ButtonLink } from '../components/ui/Button'

export default function Home() {
  const { t, L } = useI18n()
  const featured = APARTMENTS.filter((p) => p.featured).slice(0, 6)
  const why = [
    { k: 'a', icon: KeyRound },
    { k: 'b', icon: MapPin },
    { k: 'c', icon: Briefcase },
    { k: 'd', icon: Headset },
  ] as const

  return (
    <>
      {/* HERO */}
      <section className="relative isolate">
        <div className="absolute inset-0 -z-10 overflow-hidden">
          <img src="/images/u1600210492486-724fe5c67fb0.jpg" alt="" className="size-full object-cover" fetchPriority="high" />
          <div className="absolute inset-0 bg-gradient-to-r from-brand-950/85 via-brand-950/55 to-brand-950/10 rtl:bg-gradient-to-l" />
        </div>
        <div className="container-x pb-10 pt-16 md:pb-14 md:pt-28">
          <div className="max-w-2xl">
            <p className="mb-4 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-sm font-semibold text-white backdrop-blur">
              <span className="size-1.5 rounded-full bg-leaf-500" aria-hidden />
              {t('home.heroEyebrow')}
            </p>
            <h1 className="font-display text-[2.6rem] leading-[1.05] text-white sm:text-6xl lg:text-7xl">{t('home.heroTitle')}</h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-white/85 md:text-lg">{t('home.heroText')}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink to="/apartments" size="lg">{t('home.heroCta1')}</ButtonLink>
              <a href="#find-your-stay" className="inline-flex h-13 items-center gap-2 rounded-lg border border-white/40 px-7 font-semibold text-white transition hover:bg-white/10">
                {t('home.heroCta2')}
              </a>
            </div>
          </div>
          <div id="find-your-stay" className="mt-14 scroll-mt-28 md:mt-20">
            <SearchBar initial={{ destination: 'brussels', checkIn: '', checkOut: '', adults: 2, children: 0, rooms: 1, work: false }} />
          </div>
        </div>
      </section>

      {/* FEATURED */}
      <section className="container-x py-20">
        <SectionHeading
          title={t('home.featuredTitle')}
          text={t('home.featuredText')}
          action={
            <Link to="/apartments" className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:text-brand-800">
              {t('common.seeAll')} <ArrowRight className="size-4 rtl:-scale-x-100" />
            </Link>
          }
        />
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {featured.map((p) => (
            <PropertyCard key={p.id} property={p} />
          ))}
        </div>
        <p className="mt-6 flex justify-center"><DemoBadge label={t('demo.data')} /></p>
      </section>

      {/* DISCOVER BRUSSELS */}
      <section className="bg-mist py-20">
        <div className="container-x grid items-center gap-12 lg:grid-cols-2">
          <div className="grid grid-cols-2 gap-4">
            <img src="/images/brussels-grand-place.jpg" alt={t('poi.grandPlace')} className="col-span-2 aspect-[16/9] w-full rounded-2xl object-cover shadow-card" loading="lazy" />
            <img src="/images/brussels-cinquantenaire.jpg" alt={t('poi.cinquantenaire')} className="aspect-square w-full rounded-2xl object-cover shadow-card" loading="lazy" />
            <img src="/images/brussels-atomium.jpg" alt={t('poi.atomium')} className="aspect-square w-full rounded-2xl object-cover shadow-card" loading="lazy" />
          </div>
          <div>
            <p className="eyebrow mb-2">{t('home.discoverEyebrow')}</p>
            <h2 className="font-display text-3xl leading-tight md:text-[2.6rem]">{t('home.discoverTitle')}</h2>
            <p className="mt-5 leading-relaxed text-ink-soft">{t('home.discoverText')}</p>
            <ul className="mt-6 space-y-3">
              {(['a', 'b', 'c'] as const).map((k) => (
                <li key={k} className="flex items-start gap-3">
                  <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-leaf-100 text-leaf-700"><Check className="size-3.5" /></span>
                  <span className="text-ink">{t(`home.discoverPoints.${k}`)}</span>
                </li>
              ))}
            </ul>
            <ButtonLink to="/search" className="mt-8">{t('home.bookingCta')}</ButtonLink>
          </div>
        </div>
      </section>

      {/* WHY */}
      <section className="container-x py-20">
        <SectionHeading title={t('home.whyTitle')} align="center" />
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {why.map(({ k, icon: Icon }) => (
            <div key={k} className="rounded-2xl border border-line p-6 transition hover:border-brand-200 hover:shadow-card">
              <div className="mb-5 grid size-12 place-items-center rounded-xl bg-brand-50 text-brand-600"><Icon className="size-6" /></div>
              <h3 className="text-lg font-semibold">{t(`home.why.${k}.title`)}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">{t(`home.why.${k}.text`)}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CORPORATE */}
      <section className="container-x pb-20">
        <div className="grid overflow-hidden rounded-3xl bg-brand-950 lg:grid-cols-2">
          <div className="p-8 md:p-14">
            <p className="mb-3 text-sm font-semibold text-leaf-500">{t('home.corporateEyebrow')}</p>
            <h2 className="font-display text-3xl leading-tight text-white md:text-[2.6rem]">{t('home.corporateTitle')}</h2>
            <p className="mt-5 leading-relaxed text-white/75">{t('home.corporateText')}</p>
            <ul className="mt-6 grid gap-2.5 sm:grid-cols-2">
              {(['a', 'b', 'c', 'd'] as const).map((k) => (
                <li key={k} className="flex items-center gap-2 text-sm text-white/90"><Check className="size-4 text-leaf-500" />{t(`corporate.benefits.${k}`)}</li>
              ))}
            </ul>
            <ButtonLink to="/corporate" variant="light" className="mt-8">{t('home.corporateCta')}</ButtonLink>
          </div>
          <img src="/images/brussels-berlaymont.jpg" alt={t('poi.berlaymont')} className="h-72 w-full object-cover lg:h-full" loading="lazy" />
        </div>
      </section>

      {/* SERVICES */}
      <section className="bg-mist py-20">
        <div className="container-x">
          <SectionHeading
            title={t('home.servicesTitle')}
            text={t('home.servicesText')}
            action={<Link to="/services" className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700">{t('common.learnMore')} <ArrowRight className="size-4 rtl:-scale-x-100" /></Link>}
          />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {SERVICES.map(({ id, icon: Icon }) => (
              <Link key={id} to="/services" className="group flex gap-4 rounded-2xl bg-white p-6 shadow-card transition hover:shadow-lift">
                <div className="grid size-11 shrink-0 place-items-center rounded-xl bg-brand-600 text-white"><Icon className="size-5" /></div>
                <div>
                  <h3 className="font-semibold group-hover:text-brand-700">{t(`services.items.${id}.title`)}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">{t(`services.items.${id}.text`)}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* NEIGHBOURHOODS */}
      <section className="container-x py-20">
        <SectionHeading title={t('home.neighbourhoodsTitle')} text={t('home.neighbourhoodsText')} />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {LOCATIONS.slice(0, 4).map((l, i) => (
            <Link key={l.id} to={`/search?destination=${l.id}`} className={`group relative isolate overflow-hidden rounded-2xl ${i === 0 ? 'sm:col-span-2 sm:row-span-2' : ''}`}>
              <img src={l.image} alt="" loading="lazy" className={`w-full object-cover transition duration-500 group-hover:scale-105 ${i === 0 ? 'h-64 sm:h-full' : 'h-64'}`} />
              <div className="absolute inset-0 bg-gradient-to-t from-brand-950/85 via-brand-950/10 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-5 text-white">
                <h3 className="text-xl font-semibold">{t(`loc.${l.id}.name` as 'loc.ixelles.name')}</h3>
                <p className="mt-1 text-sm text-white/80">{t(`loc.${l.id}.text` as 'loc.ixelles.text')}</p>
              </div>
            </Link>
          ))}
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          {LOCATIONS.slice(4).map((l) => (
            <Link key={l.id} to={`/search?destination=${l.id}`} className="group flex items-center gap-4 rounded-2xl border border-line p-3 transition hover:border-brand-300 hover:shadow-card">
              <img src={l.image} alt="" loading="lazy" className="size-16 rounded-xl object-cover" />
              <div className="min-w-0">
                <h3 className="font-semibold group-hover:text-brand-700">{t(`loc.${l.id}.name` as 'loc.ixelles.name')}</h3>
                <p className="line-clamp-1 text-sm text-ink-soft">{t(`loc.${l.id}.text` as 'loc.ixelles.text')}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* TESTIMONIALS */}
      <section className="bg-brand-50/60 py-20">
        <div className="container-x">
          <SectionHeading title={t('home.testimonialsTitle')} align="center" />
          <div className="grid gap-6 md:grid-cols-3">
            {TESTIMONIALS.map((tm) => (
              <figure key={tm.id} className="flex flex-col rounded-2xl bg-white p-7 shadow-card">
                <Quote className="size-8 text-brand-200 rtl:-scale-x-100" aria-hidden />
                <div className="mt-3 flex gap-0.5" aria-label={`${tm.rating}/5`}>
                  {Array.from({ length: 5 }, (_, i) => <Star key={i} className={`size-4 ${i < tm.rating ? 'fill-leaf-500 text-leaf-500' : 'text-line'}`} aria-hidden />)}
                </div>
                <blockquote className="mt-4 flex-1 leading-relaxed text-ink">{L(tm.quote)}</blockquote>
                <figcaption className="mt-6 border-t border-line pt-4">
                  <span className="block font-semibold">{tm.name}</span>
                  <span className="text-sm text-muted">{L(tm.role)}</span>
                </figcaption>
              </figure>
            ))}
          </div>
          <p className="mt-6 flex justify-center"><DemoBadge label={t('home.testimonialsNote')} /></p>
        </div>
      </section>

      {/* CONTACT CTA */}
      <section className="container-x py-20">
        <div className="relative isolate overflow-hidden rounded-3xl px-8 py-14 text-center md:px-16">
          <img src="/images/u1505691938895-1758d7feb511.jpg" alt="" className="absolute inset-0 -z-10 size-full object-cover" loading="lazy" />
          <div className="absolute inset-0 -z-10 bg-brand-900/80" />
          <h2 className="mx-auto max-w-2xl font-display text-3xl text-white md:text-[2.6rem]">{t('home.contactTitle')}</h2>
          <p className="mx-auto mt-4 max-w-xl text-white/80">{t('home.contactText')}</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <ButtonLink to="/contact" variant="light">{t('home.contactCta')}</ButtonLink>
            <ButtonLink to="/search" className="border border-white/30">{t('home.bookingCta')}</ButtonLink>
          </div>
        </div>
      </section>
    </>
  )
}
