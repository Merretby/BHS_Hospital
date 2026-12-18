import { useI18n } from '../i18n'
import { SERVICES } from '../data/services'
import { PageHero } from '../components/common/Section'
import { Info } from 'lucide-react'
import { ButtonLink } from '../components/ui/Button'

export default function Services() {
  const { t, num } = useI18n()
  return (
    <>
      <PageHero eyebrow={t('services.eyebrow')} title={t('services.title')} text={t('services.text')} image="/images/u1617806118233-18e1de247200.jpg" />
      <section className="container-x py-20">
        <p className="mb-8 inline-flex items-center gap-1.5 text-xs text-muted"><Info className="size-3.5" />{t('company.source')}</p>
        <div className="grid gap-x-8 gap-y-14 md:grid-cols-2 lg:grid-cols-3">
          {SERVICES.map(({ id, icon: Icon, image }, i) => (
            <article key={id}>
              <div className="relative">
                <img src={image} alt="" loading="lazy" className="aspect-[4/3] w-full rounded-2xl object-cover" />
                <span className="absolute -bottom-6 start-6 grid size-12 place-items-center rounded-xl bg-brand-600 text-white shadow-lift"><Icon className="size-6" /></span>
              </div>
              <p className="mt-10 font-display text-sm text-brand-600">{num(i + 1).padStart(2, '0')}</p>
              <h2 className="mt-1 text-xl font-semibold">{t(`services.items.${id}.title`)}</h2>
              <p className="mt-2 leading-relaxed text-ink-soft">{t(`services.items.${id}.text`)}</p>
            </article>
          ))}
        </div>
      </section>
      <section className="bg-mist py-20">
        <div className="container-x">
          <h2 className="mb-10 text-center font-display text-3xl md:text-4xl">{t('services.how')}</h2>
          <ol className="grid gap-6 md:grid-cols-4">
            {(['a', 'b', 'c', 'd'] as const).map((k, i) => (
              <li key={k} className="relative rounded-2xl bg-white p-6 shadow-card">
                <span className="grid size-10 place-items-center rounded-full bg-brand-600 font-bold text-white">{num(i + 1)}</span>
                <p className="mt-4 font-semibold">{t(`services.howSteps.${k}`)}</p>
              </li>
            ))}
          </ol>
          <div className="mt-10 flex justify-center gap-3">
            <ButtonLink to="/search">{t('nav.bookStay')}</ButtonLink>
            <ButtonLink to="/contact" variant="outline">{t('nav.contact')}</ButtonLink>
          </div>
        </div>
      </section>
    </>
  )
}
