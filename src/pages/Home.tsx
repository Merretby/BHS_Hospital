import { ArrowRight, CalendarClock, HandCoins, KeyRound, MapPin, MessageCircle, SlidersHorizontal } from 'lucide-react'
import { findProperty } from '../data/properties'
import { useI18n } from '../i18n'
import { EMPTY_CRITERIA } from '../utils/criteria'
import { PROFILE_PHOTOS, PROFILES } from '../utils/enquiry'
import { Banner } from '../components/Banner'
import { PropertyCard } from '../components/PropertyCard'
import { SearchPanel } from '../components/SearchPanel'
import { Seo } from '../components/Seo'
import { ButtonLink, Img, KeyTag, L, WhatsAppIcon, WhatsAppLink } from '../components/ui'

const WHY_ICONS = [MapPin, KeyRound, HandCoins, SlidersHorizontal, CalendarClock, MessageCircle]

export default function Home() {
  const { c, n, x, img } = useI18n()
  const featured = x.featured.map((s) => findProperty(s)).filter((p) => !!p)
  const h = c.home
  const alt = (room: keyof typeof c.rooms) => `${c.rooms[room]} (${c.common.representative})`
  return (
    <>
      <Seo {...c.meta.home} />
      <section className="relative">
        <Banner slides={x.banner} seconds={x.bannerSeconds} className="relative aspect-[3/2] w-full sm:aspect-[16/9] lg:absolute lg:end-0 lg:top-0 lg:aspect-auto lg:h-[38rem] lg:w-[56%] lg:rounded-es-[2.5rem]" />
        <div className="wrap lg:flex lg:h-[38rem] lg:items-center lg:pb-24">
          <div className="pb-6 pt-6 sm:pb-8 sm:pt-8 lg:w-[40%] lg:py-0">
            <h1 className="h1">{h.title}</h1>
            <p className="lead mt-3 max-w-xl sm:mt-5">{h.lead}</p>
          </div>
        </div>
        <div className="wrap relative z-10 lg:-mt-28"><SearchPanel initial={EMPTY_CRITERIA} /><p className="mt-4 max-w-3xl px-1 text-[0.95rem] sm:px-2">{c.search.hint}</p></div>
      </section>

      <section className="wrap py-14 sm:py-28">
        <h2 className="h2">{h.spaceTitle}</h2>
        <div className="mt-7 grid gap-12 sm:mt-10 lg:grid-cols-[1.45fr_1fr] lg:gap-10">
          <div>
            <L to="/accommodation" tabIndex={-1} aria-hidden className="block overflow-hidden rounded-2xl"><Img id={img('home.apartments', 'living-beige')} alt="" sizes="(min-width: 1024px) 700px, 100vw" className="aspect-[16/10] w-full transition-transform duration-500 ease-out hover:scale-[1.02]" /></L>
            <h3 className="h3 mt-6">{h.apartments.title}</h3>
            <p className="mt-2 max-w-xl">{h.apartments.text}</p>
            <ul className="mt-5 flex flex-wrap gap-2 text-[0.95rem]">
              {[0, 1, 2, 3].map((b) => <li key={b}><L to={`/accommodation?bedrooms=${b}`} className="inline-flex min-h-11 items-center rounded-lg border border-line bg-paper px-4 text-navy transition-colors hover:border-navy">{n('bedrooms', b)}</L></li>)}
            </ul>
            <L to="/accommodation" className="link mt-3 inline-flex min-h-11 items-center gap-2">{h.apartments.cta}<ArrowRight className="size-4 rtl:-scale-x-100" aria-hidden /></L>
          </div>
          <div className="lg:pt-24">
            <L to="/accommodation?kind=hotel" tabIndex={-1} aria-hidden className="block overflow-hidden rounded-2xl"><Img id={img('home.hotels', 'hotel-calm')} alt="" sizes="(min-width: 1024px) 480px, 100vw" className="aspect-[16/10] w-full sm:aspect-[4/3] transition-transform duration-500 ease-out hover:scale-[1.02]" /></L>
            <h3 className="h3 mt-6">{h.hotels.title}</h3>
            <p className="mt-2">{h.hotels.text}</p>
            <L to="/accommodation?kind=hotel" className="link mt-3 inline-flex min-h-11 items-center gap-2">{h.hotels.cta}<ArrowRight className="size-4 rtl:-scale-x-100" aria-hidden /></L>
          </div>
        </div>
      </section>

      {featured.length > 0 && (
        <section className="wrap pb-14 sm:pb-28">
          <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
            <h2 className="h2">{h.featuredTitle}</h2>
            <L to="/accommodation" className="link inline-flex min-h-11 items-center gap-2">{h.featuredCta}<ArrowRight className="size-4 rtl:-scale-x-100" aria-hidden /></L>
          </div>
          {/* Phones: swipe sideways, the next card shows at the edge */}
          <div className={`mt-6 grid gap-6 max-sm:-mx-5 max-sm:snap-x max-sm:snap-mandatory max-sm:scroll-px-5 max-sm:auto-cols-[86%] max-sm:grid-flow-col max-sm:gap-4 max-sm:overflow-x-auto max-sm:[scrollbar-width:none] max-sm:px-5 max-sm:pb-4 max-sm:*:snap-start sm:mt-8 sm:grid-cols-2 ${featured.length > 2 ? 'lg:grid-cols-3' : ''}`}>{featured.map((p) => <PropertyCard key={p.slug} p={p} query="" />)}</div>
        </section>
      )}

      {x.promos.map((p) => (
        <section key={p.id} className="frame mb-20">
          <div className="grid overflow-hidden rounded-2xl bg-champagne-soft lg:grid-cols-2">
            <Img id={p.image} alt="" sizes="(min-width: 1024px) 50vw, 100vw" className="h-56 w-full sm:h-72 lg:h-full lg:min-h-80" />
            <div className="flex flex-col items-start justify-center px-6 py-10 sm:px-12 xl:px-20">
              <h2 className="h2">{p.title}</h2>
              <p className="lead mt-4 whitespace-pre-line">{p.text}</p>
              {p.cta && <ButtonLink to={p.link} className="mt-7">{p.cta}</ButtonLink>}
            </div>
          </div>
        </section>
      ))}

      <section className="frame">
        <div className="rounded-2xl bg-navy px-6 py-10 text-ivory/85 sm:px-12 sm:py-20 xl:px-20">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <h2 className="h2 text-ivory">{h.howTitle}</h2>
              <p className="lead mt-3">{h.howLead}</p>
            </div>
            <ButtonLink tone="gold" to="/contact">{c.common.requestQuote}</ButtonLink>
          </div>
          <ol className="mt-9 grid gap-8 sm:mt-12 sm:gap-10 md:grid-cols-3 md:gap-10 lg:gap-16">
            {h.steps.map((s, i) => (
              <li key={i}>
                {/* Key tag on a line: the stay moves from one to the next */}
                <div className="flex items-center" aria-hidden><KeyTag className="px-3 text-base">{i + 1}</KeyTag><span className="h-px flex-1 bg-champagne/50" /></div>
                <h3 className="h3 mt-4 text-ivory sm:mt-6">{s.title}</h3>
                <p className="mt-2 sm:mt-3">{s.text}</p>
              </li>
            ))}
          </ol>
          <p className="mt-9 border-t border-ivory/20 pt-6 sm:mt-12">{c.contact.terms}</p>
        </div>
      </section>

      <section className="wrap py-14 sm:py-28">
        <div className="grid gap-9 sm:gap-12 lg:grid-cols-[1fr_1.7fr] lg:gap-16">
          <Img id={img('home.why', 'dining-light')} alt={alt('dining')} sizes="(min-width: 1024px) 420px, 100vw" className="aspect-[4/5] w-full rounded-2xl max-lg:aspect-[5/4] sm:max-lg:aspect-[16/9] lg:h-full lg:aspect-auto" />
          <div>
            <h2 className="h2">{h.whyTitle}</h2>
            <dl className="mt-7 grid gap-x-10 sm:mt-9 sm:grid-cols-2">
              {h.why.map((w, i) => {
                const Icon = WHY_ICONS[i % WHY_ICONS.length]
                return <div key={i} className="border-t border-line py-5"><dt className="flex items-center gap-3 font-serif text-xl text-navy"><Icon className="size-5 shrink-0 text-gold" strokeWidth={1.5} aria-hidden />{w.title}</dt><dd className="mt-2">{w.text}</dd></div>
              })}
            </dl>
          </div>
        </div>
        <ul className="mt-9 flex flex-wrap justify-between gap-x-8 gap-y-3 rounded-xl bg-champagne-soft px-5 py-5 font-semibold text-navy max-lg:justify-start sm:mt-12 sm:px-8">{h.whyLine.split(' • ').map((x) => <li key={x} className="flex items-center gap-2.5 before:size-1.5 before:shrink-0 before:rounded-full before:bg-gold">{x}</li>)}</ul>
      </section>

      <section className="border-t border-line py-14 sm:py-20">
        <div className="wrap">
          <h2 className="h2">{h.whoTitle}</h2>
          <ul className="mt-7 grid gap-3 sm:mt-10 sm:gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {PROFILES.map((p) => (
              <li key={p}>
                <L to={`/who-we-serve#${p}`} className="group card flex h-full overflow-hidden sm:flex-col transition-[border-color,box-shadow] duration-200 hover:border-champagne hover:shadow-panel">
                  <span className="block overflow-hidden max-sm:relative max-sm:w-28 max-sm:shrink-0"><Img id={img(`who.${p}`, PROFILE_PHOTOS[p])} alt="" sizes="(min-width: 1024px) 320px, 50vw" className="size-full transition-transform duration-500 max-sm:absolute max-sm:inset-0 sm:aspect-[3/2] sm:h-auto ease-out group-hover:scale-[1.02]" /></span>
                  <span className="flex flex-1 flex-col p-4 sm:p-5">
                  <span className="font-serif text-lg leading-snug text-navy sm:text-xl">{c.who.profiles[p].name}</span>
                  <span className="mt-1.5 text-sm sm:mt-3 sm:text-[0.95rem]">{c.who.profiles[p].points.slice(0, 2).join(' · ')}</span>
                  <span className="mt-auto hidden items-center gap-2 pt-2.5 sm:flex sm:pt-5 text-sm font-semibold text-gold group-hover:text-navy">{h.whoCta}<ArrowRight className="size-4 transition-transform group-hover:translate-x-1 rtl:-scale-x-100 rtl:group-hover:-translate-x-1" aria-hidden /></span>
                  </span>
                  <ArrowRight className="me-4 size-4 shrink-0 self-center text-gold sm:hidden rtl:-scale-x-100" aria-hidden />
                </L>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="frame pb-5" id="guest-assistance">
        <div className="grid items-center gap-7 rounded-2xl bg-champagne-soft px-6 py-9 sm:gap-10 sm:px-12 sm:py-16 lg:grid-cols-2 lg:gap-16 xl:px-20">
          <div>
            <h2 className="h2">{h.stayTitle}</h2>
            <p className="lead mt-4 max-w-lg">{h.stayText}</p>
          </div>
          <ul className="border-t border-navy/20">
            {([['extend', h.stayExtend, h.stayExtendText], ['issue', h.stayIssue, h.stayIssueText], ['guest', h.stayWa, h.stayWaText]] as const).map(([k, title, text]) => (
              <li key={k} className="border-b border-navy/20">
                <WhatsAppLink kind={k} className="group flex items-center justify-between gap-4 py-4 text-navy">
                  <span><span className="block font-semibold group-hover:underline group-hover:underline-offset-4">{title}</span><span className="block text-[0.95rem] text-ink">{text}</span></span>
                  <WhatsAppIcon className="size-6 text-navy" />
                </WhatsAppLink>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  )
}
