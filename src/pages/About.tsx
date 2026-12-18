import { Compass, Globe2, Handshake, Info, Target, Users } from 'lucide-react'
import { useI18n } from '../i18n'
import { PageHero } from '../components/common/Section'
import { ButtonLink } from '../components/ui/Button'

/** Content sourced from https://www.bhsagency.com/ (À propos) — medical-tourism material intentionally omitted. */
export default function About() {
  const { t, num } = useI18n()
  const blocks = [
    { k: 'who', icon: Users, image: '/images/u1502672260266-1c1ef2d93688.jpg' },
    { k: 'mission', icon: Target, image: '/images/u1622866306950-81d17097d458.jpg' },
    { k: 'multilingual', icon: Globe2, image: '/images/u1590490360182-c33d57733427.jpg' },
    { k: 'discover', icon: Compass, image: '/images/brussels-grand-place.jpg' },
  ] as const
  return (
    <>
      <PageHero eyebrow={t('about.eyebrow')} title={t('about.title')} text={t('about.intro')} image="/images/u1631679706909-1844bbd07221.jpg">
        <p className="mt-6 text-sm font-semibold text-brand-200">{t('company.name')}</p>
      </PageHero>

      <section className="container-x py-20">
        <div className="space-y-20">
          {blocks.map(({ k, icon: Icon, image }, i) => (
            <div key={k} className="grid items-center gap-10 md:grid-cols-2 md:gap-16">
              <img src={image} alt="" loading="lazy" className={`aspect-[5/4] w-full rounded-2xl object-cover shadow-card ${i % 2 ? 'md:order-2' : ''}`} />
              <div>
                <span className="mb-5 grid size-12 place-items-center rounded-xl bg-brand-50 text-brand-600"><Icon className="size-6" /></span>
                <h2 className="font-display text-3xl md:text-4xl">{t(`about.${k}Title` as 'about.whoTitle')}</h2>
                <p className="mt-4 text-lg leading-relaxed text-ink-soft">{t(`about.${k}` as 'about.who')}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-brand-950 py-20 text-white">
        <div className="container-x">
          <div className="mx-auto mb-12 max-w-2xl text-center">
            <h2 className="font-display text-3xl md:text-4xl">{t('about.processTitle')}</h2>
            <p className="mt-3 text-white/75">{t('about.processText')}</p>
          </div>
          <ol className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {(['a', 'b', 'c', 'd'] as const).map((k, i) => (
              <li key={k} className="rounded-2xl bg-white/5 p-6 ring-1 ring-white/10">
                <span className="grid size-10 place-items-center rounded-full bg-leaf-500 font-bold">{num(i + 1)}</span>
                <p className="mt-4 text-lg font-semibold">{t(`about.process.${k}`)}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="container-x grid gap-6 py-20 md:grid-cols-2">
        <div className="rounded-2xl border border-line p-8">
          <Handshake className="size-7 text-brand-600" />
          <h2 className="mt-4 font-display text-2xl">{t('about.networkTitle')}</h2>
          <p className="mt-3 leading-relaxed text-ink-soft">{t('about.network')}</p>
        </div>
        <div className="rounded-2xl border border-line p-8">
          <Globe2 className="size-7 text-brand-600" />
          <h2 className="mt-4 font-display text-2xl">{t('about.whyBelgium')}</h2>
          <p className="mt-3 leading-relaxed text-ink-soft">{t('about.whyBelgiumText')}</p>
        </div>
      </section>

      <section className="container-x pb-20 text-center">
        <div className="flex flex-wrap justify-center gap-3">
          <ButtonLink to="/apartments">{t('home.heroCta1')}</ButtonLink>
          <ButtonLink to="/contact" variant="outline">{t('nav.contact')}</ButtonLink>
        </div>
        <p className="mt-6 inline-flex items-center gap-1.5 text-xs text-muted"><Info className="size-3.5" />{t('company.source')}</p>
      </section>
    </>
  )
}
