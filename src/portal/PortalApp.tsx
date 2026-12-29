import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, Navigate, NavLink, useLocation } from 'react-router-dom'
import { BedDouble, Bell, CalendarDays, ChevronDown, CircleHelp, Heart, House, LogOut, Menu, Plus, Receipt, Settings, UserRound, Users, UsersRound, type LucideIcon } from 'lucide-react'
import { I18nProvider, savedLang } from '../i18n'
import { useCms } from '../admin/core'
import { portalLang, tx } from '../admin/i18n'
import { Avatar, Btn, Modal, Panel, UiProvider } from '../admin/ui'
import { isOrg } from '../clients/model'
import { accounts, accountStatus, allowed, currentAccount, enter, portalView, roleName, type Account } from '../clients/portal'
import { Brand, CreateAccount, Entry, FIRST, FirstLogin, SIGN_UP } from './Entry'
import { useClickOutside } from '../hooks/useClickOutside'
import { Help } from './Help'
import { big, colon, LangButton, list, type Screen } from './kit'
import { NewRequest } from './NewRequest'
import { Billing, Home, Information, Members, Preferences, SettingsPage, Travellers } from './screens'
import { itemsOf, Stays } from './stays'
import { StayCalendar } from './StayCalendar'
import { PORTAL_TEXTS } from './texts'

interface Tab { path: string; label: string; short?: string; icon: LucideIcon; Page: (p: Screen) => ReactNode; /** Listed under "Mon compte" */ mine?: boolean; /** Opened by a button, not by the menu */ hidden?: boolean }
/** Only what this account may open. The routes are built from the same list. */
function tabsFor(a: Account): Tab[] {
  const org = isOrg(a.client.category)
  return [
    { path: '', label: 'Accueil', icon: House, Page: Home },
    ...(allowed(a, 'seeStays') ? [{ path: 'sejours', label: a.role === 'traveller' ? 'Mes séjours' : a.role === 'finance' ? 'Séjours' : 'Demandes & séjours', short: 'Séjours', icon: BedDouble, Page: Stays }, { path: 'calendrier', label: 'Calendrier', icon: CalendarDays, Page: StayCalendar }] : []),
    ...(allowed(a, 'requests') ? [{ path: 'demande', label: 'Demander un hébergement', icon: Plus, Page: NewRequest, hidden: true }] : []),
    ...(allowed(a, 'travellers') ? [{ path: 'voyageurs', label: 'Voyageurs', icon: Users, Page: Travellers }] : []),
    ...(allowed(a, 'seeBilling') ? [{ path: 'facturation', label: 'Facturation', short: 'Factures', icon: Receipt, Page: Billing }] : []),
    { path: 'aide', label: 'Aide', icon: CircleHelp, Page: Help },
    { path: 'informations', label: a.role === 'traveller' || !org ? 'Informations personnelles' : 'Informations de l’organisation', icon: UserRound, Page: Information, mine: true },
    ...(allowed(a, 'seeMembers') ? [{ path: 'membres', label: 'Contacts & Membres', icon: UsersRound, Page: Members, mine: true }] : []),
    ...(allowed(a, 'seePrefs') ? [{ path: 'preferences', label: 'Préférences d’hébergement', icon: Heart, Page: Preferences, mine: true }] : []),
    { path: 'parametres', label: 'Paramètres du compte', icon: Settings, Page: SettingsPage, mine: true },
  ]
}
const PATHS = ['membres', 'voyageurs', 'preferences', 'facturation', 'sejours', 'calendrier', 'demande']
const link = (t: Tab) => `/espace-client${t.path && `/${t.path}`}`

export default function PortalApp() {
  useCms()
  const lang = savedLang()
  portalLang(lang, PORTAL_TEXTS[lang])
  const { pathname } = useLocation()
  const here = pathname.replace(/^\/espace-client\/?/i, '').replace(/\/$/, '')
  const a = currentAccount()
  let page: ReactNode
  let name = ''
  if (!a) page = here === SIGN_UP ? <CreateAccount /> : here === FIRST ? <FirstLogin /> : here ? <Navigate to="/espace-client" replace /> : <Entry />
  else if (accountStatus(a) !== 'active') page = <Closed a={a} />
  else {
    const tabs = tabsFor(a)
    const tab = tabs.find((t) => t.path === here)
    name = tab?.label ?? ''
    page = <Frame a={a} tabs={tabs} key={a.id}>{tab ? <tab.Page a={a} v={portalView(a)} title={tab.label} /> : PATHS.includes(here) ? <NoAccess a={a} /> : <Navigate to="/espace-client" replace />}</Frame>
  }
  return <I18nProvider lang={lang} fixed><meta name="robots" content="noindex" /><title>{`${name && `${tx(name)} | `}${tx('Espace client')} | BHS Hospitality`}</title><div className="portal"><UiProvider>{page}</UiProvider></div></I18nProvider>
}

function Closed({ a }: { a: Account }) {
  return (
    <main className="grid min-h-dvh place-items-center bg-ivory p-4"><div className="max-w-lg rounded-xl border border-line bg-white p-7">
      <div className="flex flex-wrap items-center justify-between gap-3"><Brand /><LangButton /></div><h1 className="mt-6 text-[1.75rem]">{tx('Compte non disponible')}</h1>
      <p className="mt-2">{tx(accountStatus(a) === 'suspended' ? 'L’accès de {name} est suspendu. Contactez BHS ou l’administrateur de votre organisation.' : 'Le compte de {name} n’est pas encore activé.', { name: a.name })}</p>
      <Btn tone="primary" className="mt-5" onClick={() => enter(null)}>{tx('Retour à la connexion')}</Btn>
    </div></main>
  )
}
const NoAccess = ({ a }: { a: Account }) => <><h1 className="mb-5 text-[2rem]">{tx('Accès refusé')}</h1><Panel><p>{tx('Votre rôle ({role}) ne donne pas accès à cette page.', { role: tx(roleName(a)) })}</p><Link to="/espace-client" className={big('primary', 'mt-4')}>{tx('Retour à l’accueil')}</Link></Panel></>

const ROW = 'flex min-h-12 w-full items-center gap-3 rounded-lg px-3 text-start text-navy transition-colors hover:bg-ivory'
const DemoLine = ({ a }: { a: Account }) => <p className="mt-10 border-t border-line pt-4 text-sm text-muted">{tx(a.client.own ? 'Démonstration. Votre compte et vos modifications restent dans ce navigateur, et aucune demande n’est transmise à BHS.' : 'Démonstration avec des clients fictifs. Vos modifications restent dans ce navigateur, et aucune demande n’est transmise à BHS.')}</p>

function MenuList({ tabs }: { tabs: Tab[] }) {
  // The bar at the start of the row marks the page that is open
  return <ul className="grid gap-0.5">{tabs.map((t) => <li key={t.path}><NavLink to={link(t)} end className={({ isActive }) => `flex min-h-11 w-full items-center gap-3.5 border-s-4 py-1.5 pe-4 ps-6 text-[0.95rem] leading-snug transition-colors focus-visible:-outline-offset-2 max-lg:min-h-12 max-lg:ps-3 ${isActive ? 'border-[#2f9e5b] bg-champagne-soft font-semibold text-[#17663a]' : 'border-transparent text-navy hover:bg-ivory'}`}><t.icon className="size-5 shrink-0" strokeWidth={1.5} aria-hidden />{tx(t.label)}</NavLink></li>)}</ul>
}
/** The samples of the same client can be opened from here, to compare what each role sees. */
function Accounts({ a }: { a: Account }) {
  return <>
    {!a.client.own && accounts().filter((x) => x.client.id === a.client.id && x.id !== a.id && accountStatus(x) === 'active').map((x) => <button key={x.id} type="button" className={ROW} onClick={() => enter(x.id)}><Avatar name={x.name} className="!size-8" /><span className="py-1 text-sm leading-snug"><span className="block font-semibold text-navy">{x.name}</span><span className="text-muted">{tx(roleName(x))}</span></span></button>)}
    <button type="button" className={ROW} onClick={() => enter(null)}><LogOut className="size-5 text-gold" strokeWidth={1.5} aria-hidden />{tx(a.client.own ? 'Se déconnecter' : 'Changer de compte')}</button>
  </>
}

/** The same tasks as on the first page, within reach on every page. */
function ToDo({ a }: { a: Account }) {
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  useClickOutside(box, useCallback(() => setOpen(false), []), open)
  const { pathname } = useLocation()
  useEffect(() => setOpen(false), [pathname])
  const v = portalView(a)
  const tasks = [
    ...itemsOf(a, v).filter((i) => i.group === 'answer').map((i) => ({ id: i.id, to: `sejours?voir=${i.id}`, icon: BedDouble, text: tx('Répondre au devis {id}', { id: i.quote!.id }) })),
    ...(v.invoices ?? []).filter((f) => f.status === 'pending').map((f) => ({ id: f.id, to: allowed(a, 'seeBilling') ? 'facturation' : 'sejours', icon: Receipt, text: tx('Facture {id} à payer', { id: f.id }) })),
  ]
  return (
    <div ref={box} className="relative" onKeyDown={(e) => { if (e.key === 'Escape') { setOpen(false); box.current?.querySelector('button')?.focus() } }}>
      <button type="button" aria-expanded={open} aria-label={`${tx('À faire')}${colon()}${tasks.length}`} onClick={() => setOpen(!open)} className="relative grid size-11 place-items-center rounded-lg border border-line bg-white text-navy transition-colors hover:border-navy"><Bell className="size-5" strokeWidth={1.5} aria-hidden />{tasks.length > 0 && <span className="absolute -end-1.5 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-[#c8323c] px-1 text-xs font-semibold text-white" aria-hidden>{tasks.length}</span>}</button>
      {open && <div className="absolute end-0 top-full z-50 mt-2 w-72 animate-[drop_.18s_ease-out] rounded-xl border border-line bg-white p-2 shadow-panel"><p className="px-3 pb-1.5 pt-2 font-semibold text-navy">{tx('À faire')}</p>{tasks.length ? <ul>{tasks.map((x) => <li key={x.id}><Link to={`/espace-client/${x.to}`} onClick={() => setOpen(false)} className={ROW}><x.icon className="size-5 shrink-0 text-gold" strokeWidth={1.5} aria-hidden />{x.text}</Link></li>)}</ul> : <p className="px-3 pb-3 text-[0.95rem]">{tx('Tout est à jour. Vous n’avez rien à faire pour le moment.')}</p>}</div>}
    </div>
  )
}

function Frame({ a, tabs, children }: { a: Account; tabs: Tab[]; children: ReactNode }) {
  const { pathname } = useLocation()
  const [open, setOpen] = useState(false)
  const [menu, setMenu] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  useClickOutside(box, useCallback(() => setOpen(false), []), open)
  useEffect(() => { setOpen(false); setMenu(false); window.scrollTo({ top: 0, behavior: 'instant' }) }, [pathname])
  const [daily, mine] = [tabs.filter((t) => !t.mine && !t.hidden), tabs.filter((t) => t.mine)]
  const can = allowed(a, 'requests')
  const who = <p className="border-b border-line px-3 pb-3 leading-snug"><span className="block font-semibold text-navy">{a.name}</span><span className="text-sm text-muted">{a.member ? list([a.client.fields.orgName, tx(roleName(a)).toLowerCase()]) : tx(roleName(a))}</span></p>
  // At most five places at the bottom of a phone, the rest is in the menu
  const places = daily.filter((t) => t.path !== 'calendrier')
  const bar = places.length > 4 ? places.filter((t) => t.path !== 'voyageurs') : places
  const here = pathname.split('/')[2] ?? ''
  // The calendar shows the stays, so it lights up their place
  const on = (t: Tab) => t.path === (here === 'calendrier' ? 'sejours' : here)
  const cell = 'flex h-full w-full flex-col items-center justify-center gap-1 text-xs text-navy'
  return (
    <div className="min-h-dvh bg-ivory max-lg:pb-[calc(5rem+env(safe-area-inset-bottom))] lg:grid lg:grid-cols-[18rem_minmax(0,1fr)]">
      <a href="#portal-main" onClick={(e) => { e.preventDefault(); document.getElementById('portal-main')?.focus() }} className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-navy focus:px-4 focus:py-2 focus:text-ivory">{tx('Aller au contenu')}</a>
      <nav aria-label={tx('Espace client')} className="bg-white max-lg:hidden"><div className="sticky top-0 flex h-dvh flex-col overflow-y-auto pb-6">
        <div className="px-6 pb-6 pt-7"><Brand /></div>
        {can && <div className="px-6 pb-5"><Link to="/espace-client/demande" className={big('primary', 'w-full whitespace-nowrap gap-1.5! px-2! text-[0.95rem]')}><Plus className="size-5" strokeWidth={1.75} aria-hidden />{tx('Demander un hébergement')}</Link></div>}
        <MenuList tabs={daily} />
        <p className="mb-1.5 mt-6 px-7 text-sm text-muted">{tx('Mon compte')}</p>
        <MenuList tabs={mine} />
        <Link to="/" className="mt-auto inline-flex min-h-11 items-center px-7 pt-6 text-sm font-semibold text-navy hover:underline">{tx('Retour au site')}</Link>
      </div></nav>
      <div className="relative mx-auto w-full max-w-[84rem] min-w-0">
        <header className="z-30 flex h-16 items-center justify-between gap-3 bg-white px-4 max-lg:sticky max-lg:top-0 max-lg:shadow-[0_1px_3px_rgb(17_46_70/0.08)] sm:px-6 lg:absolute lg:end-8 lg:top-6 lg:h-14 lg:bg-transparent lg:px-0"><div className="lg:hidden"><Brand /></div>
          <div className="flex items-center gap-2 sm:gap-3"><LangButton short /><ToDo a={a} />
            <div ref={box} className="relative max-lg:hidden" onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}>
              <button type="button" aria-expanded={open} aria-label={tx('Compte de {name}', { name: a.name })} onClick={() => setOpen(!open)} className="flex min-h-11 items-center gap-2.5 rounded-lg px-1.5 text-start transition-colors hover:bg-white"><Avatar name={a.name} className="!size-11 !bg-action !text-white" /><span className="max-w-44 leading-tight"><span className="block truncate text-sm font-semibold text-navy">{a.name}</span><span className="block truncate text-xs text-muted">{tx(roleName(a))}</span></span><ChevronDown className="size-4 text-navy" strokeWidth={1.75} aria-hidden /></button>
              {open && <div className="absolute end-0 top-full z-40 mt-2 w-80 animate-[drop_.18s_ease-out] rounded-xl border border-line bg-white p-2 pt-3 shadow-panel">{who}<div className="pt-1.5"><Accounts a={a} /></div></div>}
            </div></div>
        </header>
        <main id="portal-main" tabIndex={-1} className="px-4 py-7 outline-none sm:px-6 lg:px-8">{children}<DemoLine a={a} /></main>
      </div>
      <nav aria-label={tx('Menu principal')} className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] lg:hidden"><ul className="mx-auto flex h-16 max-w-xl">
        {bar.map((t) => <li key={t.path} className="min-w-0 flex-1"><NavLink to={link(t)} end className={`${cell} focus-visible:-outline-offset-2 ${on(t) ? 'font-semibold' : ''}`}>{<><span className={`grid h-7 w-12 place-items-center rounded-full ${on(t) ? 'bg-champagne-soft text-[#17663a]' : ''}`}><t.icon className="size-5" strokeWidth={1.5} aria-hidden /></span>{tx(t.short ?? t.label)}</>}</NavLink></li>)}
        <li className="min-w-0 flex-1"><button type="button" aria-haspopup="dialog" className={`${cell} focus-visible:-outline-offset-2`} onClick={() => setMenu(true)}><span className="grid h-7 w-12 place-items-center"><Menu className="size-5" strokeWidth={1.5} aria-hidden /></span>{tx('Menu')}</button></li>
      </ul></nav>
      {menu && <Modal title="Menu" onClose={() => setMenu(false)}><div className="-m-2">{who}<div className="py-2"><MenuList tabs={daily} /></div><div className="border-t border-line py-2"><MenuList tabs={mine} /></div><div className="border-t border-line pt-2"><Accounts a={a} /><Link to="/" className={ROW}><House className="size-5 text-gold" strokeWidth={1.5} aria-hidden />{tx('Retour au site')}</Link></div></div></Modal>}
    </div>
  )
}
