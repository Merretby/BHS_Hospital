import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { CalendarCheck, Menu, X } from 'lucide-react'
import { useI18n, type TKey } from '../../i18n'
import { useStore } from '../../context/StoreContext'
import { Logo } from '../common/Logo'
import { ButtonLink } from '../ui/Button'
import { LanguageSwitcher } from './LanguageSwitcher'

export const NAV: { to: string; key: TKey }[] = [
  { to: '/', key: 'nav.home' },
  { to: '/apartments', key: 'nav.apartments' },
  { to: '/corporate', key: 'nav.corporate' },
  { to: '/services', key: 'nav.services' },
  { to: '/about', key: 'nav.about' },
  { to: '/contact', key: 'nav.contact' },
]

export function Header() {
  const { t, tn } = useI18n()
  const { bookings } = useStore()
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()
  useEffect(() => setOpen(false), [pathname])
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : ''
  }, [open])
  const upcoming = bookings.filter((b) => b.status === 'confirmed').length

  const link = ({ isActive }: { isActive: boolean }) =>
    `relative whitespace-nowrap px-1 py-2 text-[14px] font-semibold transition-colors ${isActive ? 'text-brand-700 after:absolute after:inset-x-1 after:-bottom-[19px] after:h-0.5 after:bg-brand-600' : 'text-ink hover:text-brand-700'}`

  return (
    <header className="no-print sticky top-0 z-50 border-b border-line bg-white/95 backdrop-blur">
      <div className="container-x flex h-[72px] items-center justify-between gap-4">
        <Link to="/" className="shrink-0" aria-label="BHS Hospitality — home">
          <Logo className="h-9 w-auto sm:h-10" />
        </Link>
        <nav className="hidden items-center gap-4 xl:flex 2xl:gap-6" aria-label="Main">
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.to === '/'} className={link}>{t(n.key)}</NavLink>
          ))}
        </nav>
        <div className="flex items-center gap-1 sm:gap-2">
          <LanguageSwitcher />
          <NavLink to="/my-bookings" className={({ isActive }) => `hidden h-10 items-center gap-2 rounded-lg px-2.5 text-sm font-semibold sm:flex ${isActive ? 'bg-brand-50 text-brand-800' : 'text-ink hover:bg-mist'}`}>
            <CalendarCheck className="size-[18px] text-brand-600" aria-hidden />
            <span className="hidden whitespace-nowrap lg:inline xl:hidden 2xl:inline">{t('nav.myBookings')}</span>
            {upcoming > 0 && <span className="grid size-5 place-items-center rounded-full bg-leaf-500 text-[11px] font-bold text-white" aria-label={tn('units', upcoming)}>{upcoming}</span>}
          </NavLink>
          <ButtonLink to="/search" size="sm" className="max-md:hidden">{t('nav.bookStay')}</ButtonLink>
          <button className="grid size-10 place-items-center rounded-lg text-ink hover:bg-mist xl:hidden" onClick={() => setOpen(true)} aria-label={t('nav.openMenu')} aria-expanded={open}>
            <Menu className="size-6" />
          </button>
        </div>
      </div>

      {open && (
        <div className="fixed inset-0 z-[60] xl:hidden" role="dialog" aria-modal="true" aria-label={t('nav.openMenu')}>
          <div className="absolute inset-0 bg-brand-950/50" onClick={() => setOpen(false)} />
          <div className="animate-fade-in absolute inset-y-0 end-0 flex w-full max-w-sm flex-col bg-white shadow-lift">
            <div className="flex h-[72px] items-center justify-between border-b border-line px-5">
              <Logo className="h-9 w-auto" />
              <button onClick={() => setOpen(false)} className="grid size-10 place-items-center rounded-lg hover:bg-mist" aria-label={t('nav.closeMenu')}>
                <X className="size-6" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-3 py-4" aria-label="Mobile">
              {[...NAV, { to: '/my-bookings', key: 'nav.myBookings' as TKey }].map((n) => (
                <NavLink key={n.to} to={n.to} end={n.to === '/'} className={({ isActive }) => `block rounded-lg px-3 py-3 text-base font-semibold ${isActive ? 'bg-brand-50 text-brand-800' : 'text-ink hover:bg-mist'}`}>
                  {t(n.key)}
                </NavLink>
              ))}
            </nav>
            <div className="space-y-4 border-t border-line p-5">
              <LanguageSwitcher inline />
              <ButtonLink to="/search" className="w-full">{t('nav.bookStay')}</ButtonLink>
            </div>
          </div>
        </div>
      )}
    </header>
  )
}
