import { Link } from 'react-router-dom'
import { SITE, telHref } from '../config/site'
import { useI18n } from '../i18n'
import { LanguageSelector, Logo, NAV } from './Header'
import { L, WhatsAppIcon, WhatsAppLink } from './ui'

export function Footer() {
  const { c, x } = useI18n()
  const social = Object.entries(SITE.social).filter(([, url]) => url.startsWith('https://'))
  const a = 'inline-flex min-h-11 sm:min-h-9 items-center gap-2 text-ivory/85 hover:text-ivory hover:underline hover:decoration-champagne hover:underline-offset-4'
  const h = 'mb-1 sm:mb-3 text-lg text-champagne'
  return (
    <footer className="bg-navy text-ivory/85">
      <div className="wrap grid gap-8 py-10 sm:gap-10 sm:py-14 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1.4fr_1fr]">
        <div>
          <Logo light />
          <p className="mt-5 max-w-xs text-[0.95rem]">{c.footer.text}</p>
          <LanguageSelector up className="mt-5 w-fit" />
          {social.length > 0 && <ul className="mt-3 flex flex-wrap gap-x-5">{social.map(([name, url]) => <li key={name}><a className={a} href={url} target="_blank" rel="noopener noreferrer">{name}<span className="sr-only"> ({c.common.newWindow})</span></a></li>)}</ul>}
        </div>
        <div>
          <h2 className={h}>{c.footer.explore}</h2>
          <ul className="max-sm:grid max-sm:grid-cols-2 max-sm:gap-x-6">{NAV.map(([k, to]) => <li key={k}><L to={to} className={a}>{c.nav[k]}</L></li>)}<li><Link to="/espace-client" className={a}>{c.footer.portal}</Link></li><li><Link to="/espace-partenaire" className={a}>{c.footer.partners}</Link></li></ul>
        </div>
        <div>
          <h2 className={h}>{c.footer.contact}</h2>
          <ul>
            <li><a className={a} href={telHref(SITE.officePhone)}>{c.common.office} <bdi dir="ltr">{SITE.officePhone}</bdi></a></li>
            <li><a className={a} href={`mailto:${SITE.email}`}><bdi dir="ltr">{SITE.email}</bdi></a></li>
            <li><WhatsAppLink kind="new" className={a}><WhatsAppIcon className="size-4 text-champagne" />{c.footer.newEnquiry}</WhatsAppLink></li>
            <li><WhatsAppLink kind="guest" className={a}><WhatsAppIcon className="size-4 text-champagne" />{c.footer.guestHelp}</WhatsAppLink></li>
            <li className="text-sm text-ivory/70"><bdi dir="ltr">{SITE.mobilePhone}</bdi></li>
            {SITE.address && <li className="mt-2 text-[0.95rem]"><bdi>{SITE.address}</bdi></li>}
            {x.hours && <li className="whitespace-pre-line text-sm text-ivory/70">{x.hours}</li>}
          </ul>
        </div>
        <div>
          <h2 className={h}>{c.footer.legal}</h2>
          <ul>
            <li><L to="/privacy-policy" className={a}>{c.footer.privacy}</L></li>
            <li><L to="/cookie-policy" className={a}>{c.footer.cookies}</L></li>
            <li><L to="/legal-notice" className={a}>{c.footer.notice}</L></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-ivory/15"><p className="wrap flex flex-wrap justify-between gap-2 py-5 text-sm text-ivory/75"><span>© 2026 {SITE.name}</span><span>{c.common.demoNote}</span></p></div>
    </footer>
  )
}
