import { SITE, telHref } from '../config/site'
import { useI18n } from '../i18n'
import { Faq } from '../components/Faq'
import { Seo } from '../components/Seo'
import { btn, ButtonLink, Img, PageHead, WhatsAppIcon, WhatsAppLink } from '../components/ui'

export default function About() {
  const { c, x, img } = useI18n()
  const founder = img('about.founder', '')
  const a = c.about
  return (
    <>
      <Seo {...c.meta.about} />
      <PageHead title={a.title} lead={a.lead} photo={img('about.header', 'brussels-grand-place')} />
      <section className="wrap grid gap-8 py-12 sm:py-24 lg:grid-cols-[1fr_1.4fr] lg:gap-16">
        <h2 className="h2">{a.bodyTitle}</h2>
        <div>
          {a.body.map((p, i) => <p key={p} className={i ? 'mt-4' : 'font-serif text-2xl leading-snug text-navy sm:text-[1.75rem]'}>{p}</p>)}
          {x.stats.length > 0 && <dl className="mt-8 grid gap-x-10 border-t border-line sm:grid-cols-2">{x.stats.map((s) => <div key={s.id} className="flex items-center gap-5 border-b border-line py-5"><dt className="order-2 text-[0.95rem]">{s.label}</dt><dd className="font-serif text-4xl text-gold" dir="ltr">{s.value}</dd></div>)}</dl>}
          <ButtonLink to="/accommodation" tone="outline" className="mt-7">{c.nav.cta}</ButtonLink>
        </div>
      </section>
      <section className="frame"><div className="rounded-2xl bg-navy px-6 py-10 text-ivory/85 sm:px-12 sm:py-20 xl:px-20 grid gap-12 lg:grid-cols-[1fr_1.4fr] lg:gap-20">
        <div>
          {founder ? <Img id={founder} alt={a.founderTitle} sizes="320px" className="aspect-[4/5] w-full max-w-72 rounded-2xl" /> : <div className="grid aspect-square max-w-48 place-items-center rounded-2xl border border-champagne/60 font-serif text-6xl text-champagne" aria-hidden dir="ltr">FE</div>}
          <h2 className="h2 mt-6 text-ivory">{a.founderTitle}</h2>
          <p className="mt-2 text-champagne">{a.founderRole}</p>
          {!founder && <p className="mt-4 inline-block rounded-md border border-dashed border-champagne/60 px-3 py-1 text-sm">{a.founderPending}</p>}
        </div>
        <div className="self-center">
          <p className="lead">{a.founderText}</p>
          <ul className="mt-6">{a.founderQuestions.map((q) => <li key={q} className="border-t border-ivory/20 py-5 font-serif text-xl text-ivory sm:text-2xl">{q}</li>)}</ul>
        </div>
      </div></section>
      <section id="faq" className="wrap grid gap-10 py-14 sm:py-20 lg:grid-cols-[1fr_1.9fr] lg:gap-16">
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
