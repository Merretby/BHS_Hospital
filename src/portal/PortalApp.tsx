import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, Navigate, NavLink, useLocation } from 'react-router-dom'
import { BedDouble, ChevronDown, Heart, LayoutDashboard, LogOut, Receipt, Settings, UserRound, Users, UsersRound, type LucideIcon } from 'lucide-react'
import { I18nProvider } from '../i18n'
import { useCms } from '../admin/core'
import { frenchOnly, tx } from '../admin/i18n'
import { abtn, Avatar, Btn, Panel, UiProvider } from '../admin/ui'
import { isOrg } from '../clients/model'
import { accounts, accountStatus, allowed, currentAccount, enter, portalView, roleName, type Account } from '../clients/portal'
import { Brand, CreateAccount, Entry, FIRST, FirstLogin, SIGN_UP } from './Entry'
import { useClickOutside } from '../hooks/useClickOutside'
import { Billing, Information, Members, Overview, Preferences, SettingsPage, Stays, Travellers, type Screen } from './screens'

interface Tab { path: string; label: string; icon: LucideIcon; Page: (p: Screen) => ReactNode }
/** Only what this account may open. The routes are built from the same list. */
function tabsFor(a: Account): Tab[] {
  const org = isOrg(a.client.category)
  return [
    { path: '', label: 'Vue d’ensemble', icon: LayoutDashboard, Page: Overview },
    { path: 'informations', label: a.role === 'traveller' || !org ? 'Informations personnelles' : 'Informations de l’organisation', icon: UserRound, Page: Information },
    ...(allowed(a, 'seeMembers') ? [{ path: 'membres', label: 'Contacts & Membres', icon: UsersRound, Page: Members }] : []),
    ...(allowed(a, 'travellers') ? [{ path: 'voyageurs', label: 'Voyageurs', icon: Users, Page: Travellers }] : []),
    ...(allowed(a, 'seeStays') ? [{ path: 'sejours', label: a.role === 'traveller' ? 'Mes séjours' : a.role === 'finance' ? 'Séjours' : 'Demandes & séjours', icon: BedDouble, Page: Stays }] : []),
    ...(allowed(a, 'seePrefs') ? [{ path: 'preferences', label: 'Préférences d’hébergement', icon: Heart, Page: Preferences }] : []),
    ...(allowed(a, 'seeBilling') ? [{ path: 'facturation', label: 'Facturation', icon: Receipt, Page: Billing }] : []),
    { path: 'parametres', label: 'Paramètres du compte', icon: Settings, Page: SettingsPage },
  ]
}
const PATHS = ['membres', 'voyageurs', 'preferences', 'facturation', 'sejours']

export default function PortalApp() {
  useCms()
  frenchOnly(true)
  const { pathname } = useLocation()
  const here = pathname.replace(/^\/espace-client\/?/i, '').replace(/\/$/, '')
  const a = currentAccount()
  let page: ReactNode
  if (!a) page = here === SIGN_UP ? <CreateAccount /> : here === FIRST ? <FirstLogin /> : here ? <Navigate to="/espace-client" replace /> : <Entry />
  else if (accountStatus(a) !== 'active') page = <Closed a={a} />
  else {
    const tabs = tabsFor(a)
    const tab = tabs.find((t) => t.path === here)
    page = <Frame a={a} tabs={tabs} key={a.id}>{tab ? <tab.Page a={a} v={portalView(a)} title={tab.label} /> : PATHS.includes(here) ? <NoAccess a={a} /> : <Navigate to="/espace-client" replace />}</Frame>
  }
  return <I18nProvider lang="fr" fixed><meta name="robots" content="noindex" /><title>Espace client | BHS Hospitality</title><UiProvider>{page}</UiProvider></I18nProvider>
}

function Closed({ a }: { a: Account }) {
  return (
    <main className="grid min-h-dvh place-items-center bg-[#f7f5f1] p-4"><div className="max-w-lg rounded-xl border border-line bg-white p-7">
      <Brand /><h1 className="mt-6 text-[1.75rem]">{tx('Compte non disponible')}</h1>
      <p className="mt-2">{tx(accountStatus(a) === 'suspended' ? 'L’accès de {name} est suspendu. Contactez BHS ou l’administrateur de votre organisation.' : 'Le compte de {name} n’est pas encore activé.', { name: a.name })}</p>
      <Btn tone="primary" className="mt-5" onClick={() => enter(null)}>{tx('Retour à la connexion')}</Btn>
    </div></main>
  )
}
const NoAccess = ({ a }: { a: Account }) => <><h1 className="mb-5 text-[2rem]">{tx('Accès refusé')}</h1><Panel><p>{tx('Votre rôle ({role}) ne donne pas accès à cette page.', { role: tx(roleName(a)) })}</p><Link to="/espace-client" className={abtn('primary', 'mt-4')}>{tx('Retour à la vue d’ensemble')}</Link></Panel></>

function Frame({ a, tabs, children }: { a: Account; tabs: Tab[]; children: ReactNode }) {
  const { pathname } = useLocation()
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const nav = useRef<HTMLElement>(null)
  useClickOutside(box, useCallback(() => setOpen(false), []), open)
  useEffect(() => {
    setOpen(false)
    window.scrollTo({ top: 0, behavior: 'instant' })
    const [bar, now] = [nav.current, nav.current?.querySelector<HTMLElement>('[aria-current="page"]')]
    if (bar && now) bar.scrollLeft = now.offsetLeft - 16
  }, [pathname])
  const row = 'flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-[0.95rem] text-navy hover:bg-champagne-soft'
  return (
    <div className="min-h-dvh bg-[#f7f5f1]">
      <a href="#portal-main" onClick={(e) => { e.preventDefault(); document.getElementById('portal-main')?.focus() }} className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-navy focus:px-4 focus:py-2 focus:text-ivory">{tx('Aller au contenu')}</a>
      <header className="sticky top-0 z-30 border-b border-line bg-white">
        <div className="mx-auto flex h-16 max-w-[90rem] items-center justify-between gap-4 px-4 sm:px-6"><Brand />
          <div ref={box} className="relative" onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}>
            <button type="button" aria-expanded={open} aria-label={tx('Compte de {name}', { name: a.name })} onClick={() => setOpen(!open)} className="flex min-h-10 items-center gap-2.5 rounded-lg px-1.5 text-start transition-colors hover:bg-champagne-soft"><Avatar name={a.name} className="!bg-navy !text-ivory" /><span className="leading-tight max-sm:hidden"><span className="block text-sm font-semibold text-navy">{a.name}</span><span className="block text-xs text-muted">{tx(roleName(a))}</span></span><ChevronDown className="size-4 text-navy" strokeWidth={1.75} aria-hidden /></button>
            {open && <div className="absolute end-0 top-full z-40 mt-2 w-72 animate-[drop_.18s_ease-out] rounded-xl border border-line bg-white p-1.5 shadow-panel">
              <p className="border-b border-line px-3 pb-2.5 pt-1.5 text-[0.95rem] leading-snug"><span className="block font-semibold text-navy">{a.name}</span><span className="text-sm text-muted">{a.member ? a.client.fields.orgName : tx(roleName(a))}</span></p>
              {!a.client.own && accounts().filter((x) => x.client.id === a.client.id && x.id !== a.id && accountStatus(x) === 'active').map((x) => <button key={x.id} type="button" className="mt-0.5 flex w-full items-center gap-3 rounded-lg px-3 py-1.5 text-start hover:bg-champagne-soft" onClick={() => enter(x.id)}><Avatar name={x.name} className="!size-8" /><span className="text-sm leading-snug"><span className="block font-semibold text-navy">{x.name}</span><span className="text-muted">{tx(roleName(x))}</span></span></button>)}
              <button type="button" className={`${row} mt-1 border-t border-line`} onClick={() => enter(null)}><LogOut className="size-4" strokeWidth={1.5} aria-hidden />{tx(a.client.own ? 'Se déconnecter' : 'Changer de compte')}</button>
            </div>}
          </div>
        </div>
      </header>
      <div className="mx-auto max-w-[90rem] gap-8 px-4 sm:px-6 lg:grid lg:grid-cols-[17rem_minmax(0,1fr)] lg:py-7">
        <nav ref={nav} aria-label={tx('Espace client')} className="relative max-lg:-mx-4 max-lg:overflow-x-auto max-lg:border-b max-lg:border-line max-lg:bg-white max-lg:px-3 sm:max-lg:-mx-6"><ul className="flex gap-1 lg:sticky lg:top-24 lg:flex-col">{tabs.map((t) => (
          <li key={t.path} className="shrink-0"><NavLink to={`/espace-client${t.path && `/${t.path}`}`} end className={({ isActive }) => `flex min-h-11 items-center gap-3 px-3 text-[0.95rem] transition-colors focus-visible:-outline-offset-2 max-lg:border-b-[3px] lg:rounded-lg ${isActive ? 'font-semibold text-navy max-lg:border-champagne lg:bg-champagne-soft' : 'max-lg:border-transparent hover:text-navy lg:hover:bg-champagne-soft/50'}`}><t.icon className="size-[1.15rem] shrink-0 text-gold max-lg:hidden" strokeWidth={1.5} aria-hidden />{tx(t.label)}</NavLink></li>
        ))}</ul></nav>
        <main id="portal-main" tabIndex={-1} className="min-w-0 outline-none max-lg:py-6">{children}
          <p className="mt-8 text-sm text-muted">{tx(a.client.own ? 'Démonstration. Votre compte et vos modifications restent dans ce navigateur, et aucune demande n’est transmise à BHS.' : 'Démonstration avec des clients fictifs. Vos modifications restent dans ce navigateur, et aucune demande n’est transmise à BHS.')}</p>
        </main>
      </div>
    </div>
  )
}
