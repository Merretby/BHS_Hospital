import { ArrowDown } from 'lucide-react'
import { useI18n } from '../i18n'
import { PROFILE_PHOTOS, PROFILES } from '../utils/enquiry'
import { Seo } from '../components/Seo'
import { ButtonLink, Img, PageHead } from '../components/ui'

export default function WhoWeServe() {
  const { c, img } = useI18n()
  return (
    <>
      <Seo {...c.meta.who} />
      <PageHead title={c.who.title} lead={c.who.lead}>
        <nav aria-label={c.nav.who} className="mt-6 grid gap-2 sm:mt-8 sm:grid-cols-2 lg:grid-cols-4">
          {PROFILES.map((id) => <a key={id} href={`#${id}`} className="card flex min-h-14 sm:min-h-16 items-center justify-between gap-4 px-5 py-3 font-semibold leading-snug text-navy transition-colors hover:border-champagne">{c.who.profiles[id].name}<ArrowDown className="size-4 shrink-0 text-gold" strokeWidth={1.75} aria-hidden /></a>)}
        </nav>
      </PageHead>
      <div className="wrap space-y-12 pb-16 sm:pb-24 pt-6 sm:space-y-24">
        {PROFILES.map((id, i) => {
          const p = c.who.profiles[id]
          return (
            <section key={id} id={id} aria-labelledby={`${id}-title`} className="grid items-center gap-6 sm:gap-8 lg:grid-cols-2 lg:gap-16">
              <Img id={img(`who.${id}`, PROFILE_PHOTOS[id])} alt="" sizes="(min-width: 1024px) 580px, 100vw" className={`aspect-[16/9] w-full sm:aspect-[16/11] rounded-2xl ${i % 2 ? 'lg:order-2' : ''}`} />
              <div>
                <h2 id={`${id}-title`} className="h2">{p.name}</h2>
                <p className="mt-4">{p.text}</p>
                <ul className="mt-5 grid gap-x-8 border-t border-line sm:grid-cols-2">{p.points.map((x) => <li key={x} className="border-b border-line py-2.5 text-[0.95rem] text-navy">{x}</li>)}</ul>
                {id === 'patients' && <p className="mt-5 rounded-lg bg-champagne-soft px-4 py-3 text-[0.95rem]">{c.who.medicalNote}</p>}
                <ButtonLink to={`/contact?profile=${id}`} className="mt-7">{p.cta}</ButtonLink>
              </div>
            </section>
          )
        })}
      </div>
    </>
  )
}
