import { Link } from 'react-router-dom'
import { useI18n } from '../../i18n'
import { LOCATION_IDS } from '../../data/locations'
import { Logo } from '../common/Logo'
import { NAV } from './Header'

export function Footer() {
  const { t } = useI18n()
  const col = 'space-y-2.5 text-sm'
  const a = 'text-white/70 transition hover:text-white'
  return (
    <footer className="no-print bg-brand-950 text-white">
      <div className="container-x grid gap-10 py-14 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <Logo variant="white" className="h-9 w-auto" />
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-white/70">{t('footer.tagline')}</p>
          <address className="mt-5 space-y-1.5 text-sm not-italic text-white/70">
            <p>{t('company.address')}</p>
            <p dir="ltr" className="text-start"><a href="tel:+3228990599" className={a}>{t('company.phone1')}</a> · <a href="tel:+32483020225" className={a}>{t('company.phone2')}</a></p>
            <p><a href="mailto:contact@bhsagency.com" className={a}>{t('company.email')}</a></p>
          </address>
        </div>
        <div>
          <h3 className="mb-4 text-sm font-semibold text-brand-200">{t('footer.explore')}</h3>
          <ul className={col}>
            {NAV.slice(0, 4).map((n) => <li key={n.to}><Link to={n.to} className={a}>{t(n.key)}</Link></li>)}
            <li><Link to="/search" className={a}>{t('nav.bookStay')}</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="mb-4 text-sm font-semibold text-brand-200">{t('footer.neighbourhoods')}</h3>
          <ul className={col}>
            {LOCATION_IDS.map((l) => (
              <li key={l}><Link to={`/search?destination=${l}`} className={a}>{t(`loc.${l}.name` as 'loc.ixelles.name')}</Link></li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="mb-4 text-sm font-semibold text-brand-200">{t('footer.help')}</h3>
          <ul className={col}>
            <li><Link to="/my-bookings" className={a}>{t('nav.myBookings')}</Link></li>
            <li><Link to="/contact" className={a}>{t('nav.contact')}</Link></li>
            <li><Link to="/about" className={a}>{t('nav.about')}</Link></li>
            <li><Link to="/corporate#enquiry" className={a}>{t('corporate.formTitle')}</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="container-x space-y-2 py-6 text-xs leading-relaxed text-white/55">
          <p>{t('footer.disclaimer')}</p>
          <p className="flex flex-wrap gap-x-4 gap-y-1">
            <span>{t('footer.rights', { y: new Date().getFullYear() })}</span>
            <span>{t('footer.brand')}</span>
            <span>{t('footer.photos')}</span>
          </p>
        </div>
      </div>
    </footer>
  )
}
