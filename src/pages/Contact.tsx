import { Building2, CalendarCheck, Clock, Info, Mail, MapPin, Phone } from 'lucide-react'
import { useI18n } from '../i18n'
import { PageHero } from '../components/common/Section'
import { ContactForm } from '../components/forms/EnquiryForms'
import { BrusselsMap } from '../components/property/BrusselsMap'
import { ButtonLink } from '../components/ui/Button'
import { DemoBadge } from '../components/common/Badges'

export default function Contact() {
  const { t } = useI18n()
  const info = [
    { icon: Phone, label: t('contact.phone'), lines: [t('company.phone1'), t('company.phone2')], href: (v: string) => `tel:${v.replace(/\s/g, '')}` },
    { icon: Mail, label: t('contact.email'), lines: [t('company.email')], href: (v: string) => `mailto:${v}` },
    { icon: MapPin, label: t('contact.address'), lines: [t('company.address')], href: () => 'https://www.google.com/maps/search/?api=1&query=Rue+Berckmans+31+1060+Bruxelles' },
    { icon: Clock, label: t('contact.hours'), lines: [] as string[], href: undefined },
  ]
  return (
    <>
      <PageHero eyebrow={t('contact.eyebrow')} title={t('contact.title')} text={t('contact.text')} image="/images/brussels-grand-place.jpg" />
      <section className="container-x grid gap-10 py-16 lg:grid-cols-[1fr_380px]">
        <div className="card p-6 md:p-8">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-2xl">{t('contact.form')}</h2>
            <DemoBadge />
          </div>
          <ContactForm />
        </div>
        <div className="space-y-5">
          <div className="card p-6">
            <h2 className="mb-4 font-semibold">{t('contact.infoTitle')}</h2>
            <ul className="space-y-4">
              {info.map(({ icon: Icon, label, lines, href }) => (
                <li key={label} className="flex items-start gap-3">
                  <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-600"><Icon className="size-5" /></span>
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold">{label}</span>
                    {lines.length === 0 && <span className="block text-sm italic text-muted">[{t('contact.placeholder')}]</span>}
                    {lines.map((l) => (
                      <a key={l} href={href?.(l)} target={href?.(l).startsWith('http') ? '_blank' : undefined} rel="noreferrer" className="block break-words text-sm text-brand-700 hover:underline" dir={label === t('contact.address') ? undefined : 'ltr'}>
                        {l}
                      </a>
                    ))}
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <div className="card p-6">
            <Building2 className="size-6 text-brand-600" />
            <p className="mt-3 font-semibold">{t('contact.corporateText')}</p>
            <ButtonLink to="/corporate#enquiry" variant="outline" size="sm" className="mt-4">{t('contact.corporateCta')}</ButtonLink>
          </div>
          <div className="card p-6">
            <CalendarCheck className="size-6 text-brand-600" />
            <p className="mt-3 font-semibold">{t('contact.bookingText')}</p>
            <ButtonLink to="/my-bookings" variant="outline" size="sm" className="mt-4">{t('contact.bookingCta')}</ButtonLink>
          </div>
        </div>
      </section>
      <section className="container-x pb-20">
        <h2 className="mb-2 font-display text-2xl">{t('contact.location')}</h2>
        <p className="mb-1 font-semibold">{t('company.address')}</p>
        <p className="mb-5 text-ink-soft">{t('contact.locationText')}</p>
        <BrusselsMap height="h-80" office={{ x: 41, y: 60, label: 'BHS' }} />
        <p className="mt-4 inline-flex items-center gap-1.5 text-xs text-muted"><Info className="size-3.5" />{t('company.source')}</p>
      </section>
    </>
  )
}
