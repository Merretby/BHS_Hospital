import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { ArrowRight, ChevronDown, Globe, Menu, Phone, Search, UserRound, X } from 'lucide-react'
import { SITE, telHref } from '../config/site'
import { useClickOutside } from '../hooks/useClickOutside'
import { photoSrc } from '../data/media'
import { findProperty } from '../data/properties'
import { LANG_NAMES, useI18n } from '../i18n'
import { btn, ButtonLink, Img, L, WhatsAppIcon, WhatsAppLink } from './ui'

export const NAV = [
  ['home', '/'], ['accommodation', '/accommodation'], ['who', '/who-we-serve'], ['services', '/our-services'], ['extended', '/extended-stays'], ['about', '/about-us'], ['contact', '/contact'],
] as const

/** Official BHS logo, unaltered, with the activity name set beside it. */
export function Logo({ light }: { light?: boolean }) {
  return (
    <L to="/" className="flex shrink-0 items-center gap-3" dir="ltr" aria-label="BHS Hospitality">
      <img src={SITE.logo ? photoSrc(SITE.logo) : '/brand/bhs-logo.png'} alt="" width={SITE.logo ? undefined : 285} height={SITE.logo ? undefined : 119} className={`h-10 w-auto sm:h-[3.25rem] ${light && !SITE.logo ? 'brightness-0 invert' : ''}`} />
      <span className={`border-s ps-3 text-base ${light ? 'border-ivory/40 text-ivory' : 'hidden border-champagne text-navy min-[480px]:block'}`}>Hospitality</span>
    </L>
  )
}

/** Shows the current language only. Opening it lists the others; page, search and form are kept. */
export function LanguageSelector({ up, className = '' }: { up?: boolean; className?: string }) {
  const { lang, c } = useI18n()
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  const { pathname, search, hash } = useLocation()
  const rest = pathname.replace(/^\/[^/]+/, '')
  useClickOutside(box, useCallback(() => setOpen(false), []), open)
  // One published language: nothing to choose
  if (SITE.languages.length < 2) return null
  return (
    <div
      ref={box} className={`relative text-sm ${className}`} onBlur={(e) => e.relatedTarget && !box.current?.contains(e.relatedTarget) && setOpen(false)}
      onKeyDown={(e) => {
        if (e.key !== 'Escape' || !open) return
        e.stopPropagation()
        setOpen(false)
        button.current?.focus()
      }}
    >
      <button ref={button} type="button" className="flex min-h-10 items-center gap-2 font-semibold text-ivory" onClick={() => setOpen(!open)} aria-expanded={open} aria-label={`${c.nav.language}: ${LANG_NAMES[lang]}`}>
        <Globe className="size-4 text-champagne" strokeWidth={1.5} aria-hidden />{LANG_NAMES[lang]}<ChevronDown className={`size-4 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} strokeWidth={1.75} aria-hidden />
      </button>
      {open && (
        <ul className={`absolute z-50 min-w-52 animate-[drop_.18s_ease-out] overflow-hidden rounded-lg border border-line bg-paper py-1 text-navy shadow-panel ${up ? 'bottom-full mb-1 start-0' : 'end-0 top-full mt-1'}`}>
          {SITE.languages.filter((l) => l !== lang).map((l) => (
            <li key={l}>
              <Link to={`/${l}${rest}${search}${hash}`} replace preventScrollReset state={{ keepScroll: true }} hrefLang={l} onClick={() => setOpen(false)} className="flex min-h-11 items-center justify-between gap-6 px-4 hover:bg-champagne-soft">
                <bdi lang={l} className="text-base font-semibold">{LANG_NAMES[l]}</bdi><span className="text-muted">{c.contact.languages[l]}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

const row = 'flex min-h-11 items-center justify-between gap-6 border-b border-line text-[0.95rem] text-navy hover:text-gold'

/** Accommodation panel: hover or keyboard on desktop. The link itself always works. */
function AccommodationMenu({ active, href }: { active: boolean; href: (to: string) => string }) {
  const { c, n, x, nameOf } = useI18n()
  const promoted = findProperty(x.featured[0]) ?? findProperty('thon-residence-florence')
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const timer = useRef(0)
  const set = (v: boolean, delay = 0) => {
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setOpen(v), delay)
  }
  const { pathname, search } = useLocation()
  useEffect(() => setOpen(false), [pathname, search])
  useEffect(() => () => clearTimeout(timer.current), [])
  return (
    <div
      ref={box} className="flex h-full items-center" onPointerEnter={(e) => e.pointerType === 'mouse' && set(true, 80)} onPointerLeave={(e) => e.pointerType === 'mouse' && set(false, 160)}
      onBlur={(e) => !box.current?.contains(e.relatedTarget) && set(false)} onKeyDown={(e) => e.key === 'Escape' && set(false)}
    >
      <NavLink to={href('/accommodation')} className={navItem(active)}>{c.nav.accommodation}</NavLink>
      <button type="button" className="-ms-2 grid h-11 w-7 place-items-center text-navy" aria-expanded={open} aria-controls="acc-menu" aria-label={`${c.nav.accommodation}: ${c.nav.openMenu}`} onClick={() => set(!open)}><ChevronDown className={`size-4 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} strokeWidth={1.75} /></button>
      {open && (
        <div id="acc-menu" className="wrap absolute inset-x-0 top-full animate-[drop_.18s_ease-out]">
          <div className="grid grid-cols-[1fr_1fr_1.1fr] gap-10 rounded-b-xl border border-t-0 border-line bg-paper p-8 shadow-panel">
            <div>
              <p className="font-serif text-xl text-navy">{c.acc.tabs.apartment}</p>
              <ul className="mt-3">{[0, 1, 2, 3].map((b) => <li key={b}><L to={`/accommodation?bedrooms=${b}`} className={row}>{n('bedrooms', b)}<ArrowRight className="size-4 rtl:-scale-x-100" strokeWidth={1.5} aria-hidden /></L></li>)}</ul>
            </div>
            <div>
              <p className="font-serif text-xl text-navy">{c.acc.tabs.hotel}</p>
              <ul className="mt-3">{(['louise', 'european-quarter', 'city-centre'] as const).map((a) => <li key={a}><L to={`/accommodation?kind=hotel&area=${a}`} className={row}>{c.areas[a].name}<ArrowRight className="size-4 rtl:-scale-x-100" strokeWidth={1.5} aria-hidden /></L></li>)}<li><L to="/accommodation?kind=hotel" className={row}>{c.acc.areaAny}<ArrowRight className="size-4 rtl:-scale-x-100" strokeWidth={1.5} aria-hidden /></L></li></ul>
            </div>
            {promoted && <L to={`/accommodation/${promoted.slug}`} className="group relative block min-h-56 overflow-hidden rounded-lg">
              <Img id={promoted.photos[0].id} alt="" sizes="440px" className="absolute inset-0 size-full" />
              <span className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-3 bg-navy/85 px-4 py-3 text-ivory"><span className="font-serif text-lg">{nameOf(promoted)}</span><ArrowRight className="size-4 shrink-0 rtl:-scale-x-100" strokeWidth={1.75} aria-hidden /></span>
            </L>}
          </div>
        </div>
      )}
    </div>
  )
}

const navItem = (active: boolean) => `relative flex h-full items-center whitespace-nowrap px-1.5 text-[0.95rem] transition-colors after:absolute after:inset-x-1.5 min-[1400px]:px-2.5 min-[1400px]:text-base min-[1400px]:after:inset-x-2.5 after:bottom-0 after:h-[3px] after:rounded-t-sm after:transition-colors ${active ? 'text-navy after:bg-champagne' : 'text-ink after:bg-transparent hover:text-navy hover:after:bg-line'}`

export function Header() {
  const { c, lang } = useI18n()
  const [open, setOpen] = useState(false)
  const [menuTop, setMenuTop] = useState(0)
  const bar = useRef<HTMLElement>(null)
  const { pathname, search } = useLocation()
  const toggle = useRef<HTMLButtonElement>(null)
  useEffect(() => setOpen(false), [pathname])
  useEffect(() => {
    if (!open) return
    document.body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      setOpen(false)
      toggle.current?.focus()
    }
    // The menu does not exist on desktop widths, so close it when the window grows
    const mq = window.matchMedia('(min-width: 80rem)')
    const onWide = () => mq.matches && setOpen(false)
    mq.addEventListener('change', onWide)
    document.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = ''
      mq.removeEventListener('change', onWide)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])
  const href = (to: string) => `/${lang}${to === '/' ? '' : to}`
  // The contact line above may or may not be scrolled away, so the panel starts where the bar really ends
  const toggleMenu = () => {
    setMenuTop(bar.current?.getBoundingClientRect().bottom ?? 0)
    setOpen(!open)
  }
  const small = 'inline-flex min-h-10 items-center gap-2 text-ivory/85 hover:text-ivory'

  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-navy focus:px-4 focus:py-2 focus:text-ivory">{c.nav.skip}</a>
      {/* Contact line: scrolls away, the navigation below stays */}
      <div className="relative z-50 bg-navy text-sm text-ivory/85">
        <div className="wrap flex min-h-10 items-center justify-between gap-6">
          <p className="truncate max-md:hidden">{c.footer.text.split(/(?<=\.) /)[0]}</p>
          <div className="flex items-center gap-5 max-md:w-full max-md:justify-between lg:gap-7">
            <a href={telHref(SITE.officePhone)} className={small}><Phone className="size-4 text-champagne" strokeWidth={1.5} aria-hidden /><bdi dir="ltr">{SITE.officePhone}</bdi></a>
            <WhatsAppLink kind="guest" className={`${small} max-lg:hidden`}><WhatsAppIcon className="size-4 text-champagne" />{c.footer.guestHelp}</WhatsAppLink>
            <Link to="/espace-client" className={`${small} max-md:hidden`}><UserRound className="size-4 text-champagne" strokeWidth={1.5} aria-hidden />{c.footer.portal}</Link>
            <LanguageSelector />
          </div>
        </div>
      </div>
      <header ref={bar} className="sticky top-0 z-40 border-b border-line bg-ivory">
        <div className="wrap flex h-[4.25rem] items-center justify-between gap-3 sm:h-[5.25rem]">
          <Logo />
          <nav aria-label={c.nav.main} className="hidden h-full items-center xl:flex">
            {NAV.map(([k, to]) => k === 'accommodation'
              ? <AccommodationMenu key={k} href={href} active={pathname.startsWith(href(to))} />
              : <NavLink key={k} to={href(to)} end={to === '/'} className={({ isActive }) => navItem(isActive)}>{c.nav[k]}</NavLink>)}
          </nav>
          <div className="flex items-center gap-1 sm:gap-3">
            <ButtonLink to="/accommodation" className="min-h-11 whitespace-nowrap px-3.5 text-sm sm:px-5 sm:text-[0.95rem]"><Search className="size-4 max-[380px]:hidden" strokeWidth={2} aria-hidden /><span className="sm:hidden">{c.nav.ctaShort}</span><span className="max-sm:hidden">{c.nav.cta}</span></ButtonLink>
            <button ref={toggle} type="button" className="-me-2 grid size-11 place-items-center rounded-lg text-navy xl:hidden" onClick={toggleMenu} aria-expanded={open} aria-controls="mobile-menu" aria-label={open ? c.nav.closeMenu : c.nav.openMenu}>{open ? <X strokeWidth={1.75} /> : <Menu strokeWidth={1.75} />}</button>
          </div>
        </div>
        {open && (
          <div id="mobile-menu" style={{ top: menuTop }} className="fixed inset-x-0 bottom-0 overflow-y-auto bg-ivory xl:hidden">
            <div className="wrap flex min-h-full flex-col pb-8 pt-3">
              <nav aria-label={c.nav.main}>
                {NAV.map(([k, to]) => <NavLink key={k} to={href(to)} end={to === '/'} onClick={() => setOpen(false)} className={({ isActive }) => `flex min-h-13 items-center justify-between border-b border-line font-serif text-xl text-navy ${isActive ? 'border-champagne' : ''}`}>{c.nav[k]}<ArrowRight className="size-5 text-gold rtl:-scale-x-100" strokeWidth={1.5} aria-hidden /></NavLink>)}
              </nav>
              <div className="mt-3 flex flex-wrap items-center gap-x-6 text-navy">
                <Link to="/espace-client" className="inline-flex min-h-11 items-center gap-2 font-semibold"><UserRound className="size-5 text-gold" strokeWidth={1.5} aria-hidden />{c.footer.portal}</Link>
                <a href={telHref(SITE.officePhone)} className="inline-flex min-h-11 items-center gap-2 font-semibold"><Phone className="size-5 text-gold" strokeWidth={1.5} aria-hidden /><bdi dir="ltr">{SITE.officePhone}</bdi></a>
              </div>
              {SITE.languages.length > 1 && (
                <ul aria-label={c.nav.language} className="mt-3 flex gap-2">
                  {SITE.languages.map((l) => <li key={l} className="flex-1"><Link to={`/${l}${pathname.replace(/^\/[^/]+/, '')}${search}`} replace preventScrollReset state={{ keepScroll: true }} hrefLang={l} lang={l} aria-current={l === lang || undefined} onClick={() => setOpen(false)} className={`grid min-h-11 place-items-center rounded-lg border px-2 text-[0.95rem] ${l === lang ? 'border-navy bg-navy font-semibold text-ivory' : 'border-line bg-paper text-navy'}`}>{LANG_NAMES[l]}</Link></li>)}
                </ul>
              )}
              <div className="mt-auto space-y-3 pt-6">
                <WhatsAppLink kind="new" className={btn('primary', 'w-full')}><WhatsAppIcon />{c.footer.newEnquiry}</WhatsAppLink>
                <WhatsAppLink kind="guest" className={btn('outline', 'w-full')}><WhatsAppIcon />{c.footer.guestHelp}</WhatsAppLink>
              </div>
            </div>
          </div>
        )}
      </header>
    </>
  )
}
