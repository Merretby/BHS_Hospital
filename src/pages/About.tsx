import { FOUNDER_APPROVED, SITE, telHref } from '../config/site'
import { useI18n } from '../i18n'
import { Faq } from '../components/Faq'
import { Founder } from '../components/Founder'
import { Seo } from '../components/Seo'
import { btn, ButtonLink, PageHead, WhatsAppIcon, WhatsAppLink } from '../components/ui'

export default function About() {
  const { c, x, img } = useI18n()
  const a = c.about
  return (
    <>
      <Seo {...c.meta.about} />
      <PageHead title={a.title} lead={a.lead} photo={img('about.header', 'brussels-grand-place')} />
      <section className="wrap grid gap-8 py-12 sm:pb-16 sm:pt-24 lg:grid-cols-[1fr_1.4fr] lg:gap-16">
        <h2 className="h2">{a.bodyTitle}</h2>
        <div>
          {a.body.map((p, i) => <p key={p} className={i ? 'mt-4' : 'font-serif text-2xl leading-snug text-navy sm:text-[1.75rem]'}>{p}</p>)}
          {x.stats.length > 0 && <dl className="mt-8 grid gap-x-10 border-t border-line sm:grid-cols-2">{x.stats.map((s) => <div key={s.id} className="flex items-center gap-5 border-b border-line py-5"><dt className="order-2 text-[0.95rem]">{s.label}</dt><dd className="font-serif text-4xl text-gold" dir="ltr">{s.value}</dd></div>)}</dl>}
          <ButtonLink to="/accommodation" tone="outline" className="mt-7">{c.nav.cta}</ButtonLink>
        </div>
      </section>
      {FOUNDER_APPROVED && <Founder />}
      <section id="faq" className="wrap grid gap-10 border-t border-line py-14 sm:py-20 lg:grid-cols-[1fr_1.9fr] lg:gap-16">
        <div>
          <h2 className="h2">{a.faqTitle}</h2>
          <p className="mb-4 mt-6 font-semibold text-navy">{a.askTitle}</p>
          <WhatsAppLink kind="new" className={btn('outline')}><WhatsAppIcon />{c.common.whatsappMessage}</WhatsAppLink>
          <p className="mt-4"><a className="link" href={telHref(SITE.officePhone)}><bdi dir="ltr">{SITE.officePhone}</bdi></a></p>
        </div>
        <Faq items={x.faq} />
      </section>
    </>
  )
}
