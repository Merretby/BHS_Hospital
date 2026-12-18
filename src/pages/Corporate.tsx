import { Briefcase, Building2, CalendarRange, Check, Truck } from 'lucide-react'
import { useI18n } from '../i18n'
import { PageHero, SectionHeading } from '../components/common/Section'
import { CorporateEnquiryForm } from '../components/forms/EnquiryForms'
import { DemoBadge } from '../components/common/Badges'

const SECTIONS = [
  { k: 'travel', icon: Briefcase, image: '/images/u1600121848594-d8644e57abab.jpg' },
  { k: 'relocation', icon: Truck, image: '/images/u1560185007-cde436f6a4d0.jpg' },
  { k: 'extended', icon: CalendarRange, image: '/images/u1567767292278-a4f21aa2d36e.jpg' },
  { k: 'housing', icon: Building2, image: '/images/u1524758631624-e2822e304c36.jpg' },
] as const

export default function Corporate() {
  const { t } = useI18n()
  return (
    <>
      <PageHero eyebrow={t('corporate.eyebrow')} title={t('corporate.title')} text={t('corporate.text')} image="/images/brussels-berlaymont.jpg">
        <a href="#enquiry" className="mt-8 inline-flex h-13 items-center rounded-lg bg-white px-7 font-semibold text-brand-800 hover:bg-brand-50">{t('corporate.cta')}</a>
      </PageHero>

      <section className="container-x space-y-16 py-20">
        {SECTIONS.map(({ k, icon: Icon, image }, i) => (
          <div key={k} className="grid items-center gap-8 md:grid-cols-2 md:gap-14">
            <img src={image} alt="" loading="lazy" className={`aspect-[4/3] w-full rounded-2xl object-cover shadow-card ${i % 2 ? 'md:order-2' : ''}`} />
            <div>
              <div className="mb-4 grid size-12 place-items-center rounded-xl bg-brand-50 text-brand-600"><Icon className="size-6" /></div>
              <h2 className="font-display text-3xl">{t(`corporate.sections.${k}.title`)}</h2>
              <p className="mt-3 text-lg leading-relaxed text-ink-soft">{t(`corporate.sections.${k}.text`)}</p>
            </div>
          </div>
        ))}
      </section>

      <section className="bg-brand-950 py-20 text-white">
        <div className="container-x">
          <h2 className="mb-10 text-center font-display text-3xl md:text-4xl">{t('corporate.benefitsTitle')}</h2>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {(['a', 'b', 'c', 'd', 'e', 'f'] as const).map((k) => (
              <li key={k} className="flex items-center gap-3 rounded-xl bg-white/5 p-5 ring-1 ring-white/10">
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-leaf-500 text-white"><Check className="size-4" /></span>
                <span className="font-semibold">{t(`corporate.benefits.${k}`)}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section id="enquiry" className="container-x scroll-mt-24 py-20">
        <div className="mx-auto max-w-3xl">
          <SectionHeading title={t('corporate.formTitle')} text={t('corporate.formText')} />
          <div className="card p-6 md:p-8">
            <div className="mb-5"><DemoBadge /></div>
            <CorporateEnquiryForm />
          </div>
        </div>
      </section>
    </>
  )
}
