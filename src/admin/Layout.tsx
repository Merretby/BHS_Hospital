import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { BedDouble, Bell, BriefcaseBusiness, Building2, Check, ChevronDown, ExternalLink, FileText, Globe, History, Image, Languages, LayoutDashboard, LogOut, Mail, Menu, PanelLeftClose, PanelLeftOpen, Search, Settings, UserRound, UserRoundCog, Users, X, type LucideIcon } from 'lucide-react'
import { ROLES, type DocId, type Perm } from '../cms/model'
import { canSeeClients, may, searchText, staffViews } from '../clients/access'
import { allDocs, draftDocs, update } from '../cms/store'
import { useClickOutside } from '../hooks/useClickOutside'
import { SITE } from '../config/site'
import { LANG_NAMES } from '../i18n'
import type { Lang } from '../types'
import { photoSrc } from '../data/media'
import { loadRequests, REQUESTS_KEY } from '../utils/requests'
import { contentChanged } from '../cms/signal'
import { adminLang, isFrenchOnly, setAdminLang, tx } from './i18n'
import { accountFor, can, currentUser, logout, switchRole, useCms } from './core'
import { docTitle } from './fields'
import { ROLE_INFO } from './roles'
import { IconBtn, time } from './ui'

export const NAV: [string, string, LucideIcon, Perm?][] = [
  ['', 'Dashboard', LayoutDashboard], ['properties', 'Properties', Building2, 'properties'], ['categories', 'Room & apartment categories', BedDouble, 'categories'], ['enquiries', 'Enquiries', Mail, 'enquiries'], ['clients', 'Clients & organisations', BriefcaseBusiness, 'clients'],
  ['media', 'Media library', Image, 'media'], ['content', 'Website content', FileText, 'content'], ['translations', 'Translations', Languages, 'translations'], ['users', 'Users & permissions', Users, 'users'], ['activity', 'Activity log', History, 'activity'], ['settings', 'Settings', Settings, 'settings'],
]
/** Menu groups, in the order of a working day. */
const GROUPS: [string, string[]][] = [['', ['', 'enquiries', 'clients']], ['Accommodation', ['properties', 'categories']], ['Website', ['content', 'media', 'translations']], ['Administration', ['users', 'activity', 'settings']]]
/** The clients section also depends on the role: a Content Manager never opens it. */
const allowed = (to: string, perm?: Perm) => can(perm) && (to !== 'clients' || canSeeClients())
const SHORT: Record<string, string> = { categories: 'Rooms & apartments', users: 'Users' }
const sectionOf = (id: DocId): Perm => (id.startsWith('property:') ? 'properties' : id.startsWith('category:') ? 'categories' : id === 'settings' ? 'settings' : 'content')
export const editPath = (id: DocId) => {
  const s = sectionOf(id)
  return s === 'settings' ? '/admin/settings' : `/admin/${s}/${id.split(':').at(-1)}`
}
export const canEdit = (id: DocId) => can(sectionOf(id))

function useMenu() {
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const close = useCallback(() => setOpen(false), [])
  useClickOutside(box, close, open)
  const { key } = useLocation()
  useEffect(() => setOpen(false), [key])
  return { open, setOpen, box, onKeyDown: (e: React.KeyboardEvent) => e.key === 'Escape' && setOpen(false) }
}
const sheet = 'absolute top-full z-40 mt-2 animate-[drop_.18s_ease-out] rounded-xl border border-line bg-white shadow-panel max-sm:fixed max-sm:inset-x-3 max-sm:top-16'

function GlobalSearch() {
  const [q, setQ] = useState('')
  const m = useMenu()
  const input = useRef<HTMLInputElement>(null)
  useEffect(() => {
    // "/" jumps to the search, unless someone is typing
    const on = (e: KeyboardEvent) => {
      if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey || (e.target as HTMLElement).closest('input, textarea, select, dialog')) return
      e.preventDefault()
      input.current?.focus()
    }
    window.addEventListener('keydown', on)
    return () => window.removeEventListener('keydown', on)
  }, [])
  const words = q.trim().toLowerCase()
  const has = (s: string) => s.toLowerCase().includes(words)
  const found: { to: string; title: string; kind: string }[] = !words ? [] : [
    ...NAV.filter(([to, name, , perm]) => allowed(to, perm) && has(tx(name))).map(([to, name]) => ({ to: `/admin/${to}`, title: tx(name), kind: 'Section' })),
    ...allDocs().filter((d) => canEdit(d.id) && has(docTitle(d.id))).map((d) => ({ to: editPath(d.id), title: docTitle(d.id), kind: d.id.startsWith('property:') ? 'Property' : d.id.startsWith('category:') ? 'Category' : 'Page' })),
    ...(can('enquiries') ? loadRequests().filter((r) => has(`${r.reference} ${r.data.fullName} ${r.data.email}`)).map((r) => ({ to: `/admin/enquiries/${r.reference}`, title: r.data.fullName || r.reference, kind: 'Enquiry' })) : []),
    ...staffViews().filter((v) => searchText(v).includes(words)).map((v) => ({ to: `/admin/clients/${v.id}`, title: v.name, kind: 'Client profile' })),
  ].slice(0, 9)
  return (
    <div ref={m.box} onKeyDown={(e) => {
      m.onKeyDown(e)
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
      e.preventDefault()
      const items = [...m.box.current!.querySelectorAll<HTMLElement>('input, a')]
      items[Math.max(0, Math.min(items.length - 1, items.indexOf(document.activeElement as HTMLElement) + (e.key === 'ArrowDown' ? 1 : -1)))]?.focus()
    }} className="group relative w-full max-w-md">
      <Search className="pointer-events-none absolute start-3 top-3 size-4 text-muted" strokeWidth={1.5} aria-hidden />
      <input ref={input} type="search" value={q} aria-label={tx('Search the admin')} placeholder={tx('Search')} aria-keyshortcuts="/" onFocus={() => m.setOpen(true)} onChange={(e) => { setQ(e.target.value); m.setOpen(true) }} className="field h-10 ps-9 text-[0.95rem]" />
      {!q && <kbd className="pointer-events-none absolute end-2 top-2 grid size-6 place-items-center rounded border border-line bg-ivory font-sans text-xs text-muted group-focus-within:hidden max-sm:hidden" aria-hidden>/</kbd>}
      {m.open && words && (
        <div className={`${sheet} inset-x-0 p-1.5`}>
          {found.length ? <ul>{found.map((f) => <li key={f.to}><Link to={f.to} onClick={() => setQ('')} className="flex min-h-11 items-center justify-between gap-4 rounded-lg px-3 text-[0.95rem] text-navy hover:bg-champagne-soft focus-visible:bg-champagne-soft"><span dir="auto" className="truncate rtl:text-right"><bdi>{f.title}</bdi></span><span className="shrink-0 text-sm text-muted">{tx(f.kind)}</span></Link></li>)}</ul> : <p className="px-3 py-3 text-[0.95rem]">{tx('Nothing found for “{q}”.', { q: q.trim() })}</p>}
        </div>
      )}
    </div>
  )
}

/** Language of the admin. It does not change what visitors see. */
export function LangMenu() {
  const m = useMenu()
  const now = adminLang()
  return (
    <div ref={m.box} onKeyDown={m.onKeyDown} className="relative">
      <button type="button" aria-expanded={m.open} aria-label={tx('Language of the admin: {name}', { name: LANG_NAMES[now] })} onClick={() => m.setOpen(!m.open)} className="flex min-h-10 items-center gap-2 rounded-lg px-2.5 text-sm font-semibold text-navy transition-colors hover:bg-champagne-soft"><Globe className="size-5" strokeWidth={1.5} aria-hidden /><span className="max-xl:hidden">{LANG_NAMES[now]}</span></button>
      {m.open && (
        <ul className={`${sheet} end-0 w-48 p-1.5 max-sm:start-auto`}>
          {(['en', 'fr', 'ar'] as Lang[]).map((l) => <li key={l}><button type="button" lang={l} aria-current={l === now || undefined} onClick={() => { setAdminLang(l); m.setOpen(false) }} className={`flex min-h-11 w-full items-center justify-between gap-3 rounded-lg px-3 text-[0.95rem] text-navy hover:bg-champagne-soft ${l === now ? 'font-semibold' : ''}`}>{LANG_NAMES[l]}{l === now && <Check className="size-4 text-gold" strokeWidth={2} aria-hidden />}</button></li>)}
          {isFrenchOnly() && <li className="border-t border-line px-3 pb-2 pt-2.5 text-sm leading-snug">{tx('Cette section existe en français. Votre choix s’applique aux autres pages.')}</li>}
        </ul>
      )}
    </div>
  )
}

/** Demo only: changes role without signing out, on the page that is open. */
function RoleSwitcher() {
  const m = useMenu()
  const now = currentUser()!.role
  return (
    <div ref={m.box} onKeyDown={m.onKeyDown} className="relative">
      <button type="button" aria-expanded={m.open} aria-label={tx('Demo role: {name}', { name: tx(ROLE_INFO[now].name) })} onClick={() => m.setOpen(!m.open)} className="flex min-h-10 items-center gap-2 rounded-lg border border-champagne bg-champagne-soft/50 px-2.5 text-sm font-semibold text-navy transition-colors hover:bg-champagne-soft"><UserRoundCog className="size-5" strokeWidth={1.5} aria-hidden /><span className="whitespace-nowrap max-xl:hidden">{tx(ROLE_INFO[now].name)}</span><ChevronDown className="size-4 max-xl:hidden" strokeWidth={1.75} aria-hidden /></button>
      {m.open && (
        <div className={`${sheet} end-0 w-80 p-1.5 max-sm:w-auto`}>
          <p className="px-3 pb-2 pt-1.5 text-sm">{tx('Demonstration: see the admin as another role.')}</p>
          <ul>{ROLES.map((r) => <li key={r}><button type="button" aria-current={r === now || undefined} disabled={!accountFor(r)} onClick={() => { m.setOpen(false); switchRole(r) }} className="flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-start text-navy enabled:hover:bg-champagne-soft disabled:opacity-50"><span className="leading-snug"><span className="block text-[0.95rem] font-semibold">{tx(ROLE_INFO[r].name)}</span><span className="text-sm text-muted">{accountFor(r) ? tx(ROLE_INFO[r].text) : tx('No active account')}</span></span>{r === now && <Check className="size-4 shrink-0 text-gold" strokeWidth={2} aria-hidden />}</button></li>)}</ul>
        </div>
      )}
    </div>
  )
}

function Notifications() {
  const m = useMenu()
  const { seen = '' } = useCms()
  const items = [
    ...(can('enquiries') ? loadRequests().filter((r) => r.status === 'new').map((r) => ({ to: `/admin/enquiries/${r.reference}`, title: tx('New enquiry: {a}', { a: r.data.fullName || r.reference }), at: r.receivedAt })) : []),
    ...(may('requests') ? staffViews().flatMap((v) => (v.requests ?? []).filter((r) => r.status === 'new').map((r) => ({ to: `/admin/clients/${v.id}/demandes?ref=${r.id}`, title: tx('New client request: {a}', { a: v.name }), at: r.createdAt }))) : []),
    ...draftDocs().filter((d) => canEdit(d.id)).map((d) => ({ to: editPath(d.id), title: tx('Draft to publish: {a}', { a: docTitle(d.id) }), at: d.updatedAt ?? '' })),
  ].sort((a, b) => b.at.localeCompare(a.at))
  const fresh = items.filter((i) => i.at > seen).length
  return (
    <div ref={m.box} onKeyDown={m.onKeyDown} className="relative">
      <IconBtn label={tx('Notifications: {fresh} unread', { fresh })} aria-expanded={m.open} onClick={() => m.setOpen(!m.open)}><span className="relative"><Bell className="size-5" strokeWidth={1.5} />{fresh > 0 && <span className="absolute -end-2 -top-2 grid min-w-[1.1rem] place-items-center rounded-full bg-champagne px-1 text-xs font-semibold leading-[1.1rem]">{fresh}</span>}</span></IconBtn>
      {m.open && (
        <div className={`${sheet} end-0 w-96 max-sm:w-auto`}>
          <div className="flex items-center justify-between gap-4 border-b border-line px-4 py-2"><h2 className="text-lg">{tx('Notifications')}</h2><button type="button" disabled={!fresh} className="min-h-10 text-sm font-semibold text-navy enabled:hover:underline disabled:opacity-50" onClick={() => update((s) => ({ ...s, seen: new Date().toISOString() }))}>{tx('Mark all as read')}</button></div>
          {items.length ? <ul className="max-h-96 overflow-y-auto p-1.5">{items.slice(0, 12).map((i) => <li key={i.to}><Link to={i.to} className="flex gap-3 rounded-lg px-3 py-2.5 hover:bg-champagne-soft"><span className={`mt-2 size-2 shrink-0 rounded-full ${i.at > seen ? 'bg-gold' : 'bg-line'}`} aria-hidden /><span><span className="block text-[0.95rem] leading-snug text-navy">{i.title}</span><span className="text-sm text-muted">{time(i.at)}{i.at > seen && <span className="sr-only">{tx(', unread')}</span>}</span></span></Link></li>)}</ul> : <p className="px-4 py-5 text-[0.95rem]">{tx('Nothing needs your attention.')}</p>}
        </div>
      )}
    </div>
  )
}

function Profile() {
  const m = useMenu()
  const user = currentUser()!
  const row = 'flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-[0.95rem] text-navy hover:bg-champagne-soft'
  return (
    <div ref={m.box} onKeyDown={m.onKeyDown} className="relative">
      <button type="button" aria-expanded={m.open} aria-label={tx('Account: {name}', { name: user.name })} onClick={() => m.setOpen(!m.open)} className="flex min-h-10 items-center gap-2.5 rounded-lg px-1.5 text-start hover:bg-champagne-soft">
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-navy text-sm font-semibold text-ivory" aria-hidden>{user.name.split(' ').map((w) => w[0]).slice(0, 2).join('')}</span>
        <span className="whitespace-nowrap leading-tight max-lg:hidden"><span className="block text-sm font-semibold text-navy">{user.name}</span><span className="block text-xs text-muted">{tx(ROLE_INFO[user.role].name)}</span></span>
        <ChevronDown className="size-4 text-navy max-lg:hidden" strokeWidth={1.75} aria-hidden />
      </button>
      {m.open && (
        <div className={`${sheet} end-0 w-72 p-1.5 max-sm:w-auto`}>
          <p className="border-b border-line px-3 pb-3 pt-2 text-[0.95rem] leading-snug"><span className="block font-semibold text-navy">{user.name}</span><span className="block break-all">{user.email}</span><span className="mt-1 block text-sm text-muted">{tx(ROLE_INFO[user.role].name)}</span></p>
          <a href="/" target="_blank" rel="noopener" className={`${row} mt-1.5`}><ExternalLink className="size-4" strokeWidth={1.5} aria-hidden />{tx('View the website')}</a>
          <a href="/espace-client" target="_blank" rel="noopener" className={row}><ExternalLink className="size-4" strokeWidth={1.5} aria-hidden />{tx('Open the client portal')}</a>
          {can('users') && <Link to="/admin/users" className={row}><UserRound className="size-4" strokeWidth={1.5} aria-hidden />{tx('Manage accounts')}</Link>}
          <button type="button" className={row} onClick={logout}><LogOut className="size-4" strokeWidth={1.5} aria-hidden />{tx('Sign out')}</button>
        </div>
      )}
    </div>
  )
}

export function Layout({ children }: { children: ReactNode }) {
  const [narrow, setNarrow] = useState(() => localStorage.getItem('bhs.admin-narrow') === '1')
  const [open, setOpen] = useState(false)
  const main = useRef<HTMLElement>(null)
  const { pathname } = useLocation()
  useEffect(() => { setOpen(false); window.scrollTo({ top: 0, behavior: 'instant' }) }, [pathname])
  useEffect(() => {
    // Enquiries live in their own storage entry
    const on = (e: StorageEvent) => e.key === REQUESTS_KEY && contentChanged()
    window.addEventListener('storage', on)
    return () => window.removeEventListener('storage', on)
  }, [])
  const fold = () => { localStorage.setItem('bhs.admin-narrow', narrow ? '' : '1'); setNarrow(!narrow) }
  const small = narrow && !open
  // Only the people who answer requests get the reminder
  const asked = may('requests') ? staffViews().flatMap((v) => v.requests ?? []).filter((r) => r.status === 'new').length : 0
  const waiting = can('enquiries') ? loadRequests().filter((r) => r.status === 'new').length : 0
  return (
    <div data-admin className="min-h-dvh bg-[#f7f5f1] lg:flex" onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}>
      <a href="#admin-main" onClick={(e) => { e.preventDefault(); main.current?.focus() }} className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-navy focus:px-4 focus:py-2 focus:text-ivory">{tx('Skip to content')}</a>
      {open && <div className="fixed inset-0 z-40 bg-navy-deep/60 lg:hidden" onClick={() => setOpen(false)} aria-hidden />}
      <aside className={`z-50 flex flex-col bg-navy text-ivory/85 max-lg:fixed max-lg:inset-y-0 max-lg:start-0 max-lg:w-72 max-lg:max-w-[85vw] max-lg:transition-transform lg:sticky lg:top-0 lg:h-dvh lg:shrink-0 ${open ? '' : 'max-lg:invisible ltr:max-lg:-translate-x-full rtl:max-lg:translate-x-full'} ${narrow ? 'lg:w-[4.5rem]' : 'lg:w-[17.75rem]'}`}>
        <div className="flex h-16 items-center justify-between gap-2 px-4">
          <Link to="/admin" className="flex items-center gap-3" aria-label={tx('BHS admin, dashboard')}>
            {small ? <span className="grid size-10 place-items-center font-serif text-xl text-ivory">{tx('BHS')}</span> : <><img src={SITE.logo ? photoSrc(SITE.logo) : '/brand/bhs-logo.png'} alt="" className={`h-9 w-auto ${SITE.logo ? '' : 'brightness-0 invert'}`} /><span className="border-s border-ivory/40 ps-3 text-ivory">{tx('Admin')}</span></>}
          </Link>
          <button type="button" aria-label={tx('Close menu')} className="grid size-10 place-items-center lg:hidden" onClick={() => setOpen(false)}><X className="size-5" /></button>
        </div>
        <nav aria-label={tx('Admin')} className="flex-1 overflow-y-auto px-3 pb-4 pt-2">
          {GROUPS.map(([group, ids]) => {
            const items = NAV.map(([to, label, ...rest]) => [to, tx(label), ...rest] as (typeof NAV)[number]).filter(([to, , , perm]) => ids.includes(to) && allowed(to, perm))
            return items.length > 0 && (
              <div key={group} className={group ? (small ? 'mt-3 border-t border-ivory/15 pt-3' : 'mt-5') : ''}>
                {group && !small && <p className="mb-1.5 px-3 text-[0.8rem] text-ivory/60">{tx(group)}</p>}
                <ul className="space-y-0.5">{items.map(([to, label, Icon]) => {
                  const n = to === 'enquiries' ? waiting : to === 'clients' ? asked : 0
                  return (
                    <li key={to}><NavLink to={`/admin/${to}`.replace(/\/$/, '')} end={!to} title={small ? label : undefined} aria-label={n ? tx('{label}, {n} new', { label, n }) : label} className={({ isActive }) => `group/nav relative flex min-h-9 items-center gap-3 rounded-lg px-3 text-[0.925rem] leading-snug transition-colors max-lg:min-h-11 ${isActive ? 'bg-ivory/12 font-semibold text-ivory' : 'hover:bg-ivory/6 hover:text-ivory'}`}>
                      <Icon className="size-[1.15rem] shrink-0 text-ivory/65 transition-colors group-hover/nav:text-ivory group-aria-[current=page]/nav:text-champagne" strokeWidth={1.5} aria-hidden />
                      {!small && <span dir="auto" className="min-w-0 flex-1 truncate rtl:text-right">{SHORT[to] ? tx(SHORT[to]) : label}</span>}
                      {n > 0 && <span className={`grid min-w-5 place-items-center rounded-md bg-champagne px-1 text-xs font-semibold leading-5 text-navy ${small ? 'absolute end-0.5 top-0' : ''}`} aria-hidden>{n}</span>}
                    </NavLink></li>
                  )
                })}</ul>
              </div>
            )
          })}
        </nav>
        <div className="border-t border-ivory/15 p-3 text-[0.925rem]">
          <a href="/" target="_blank" rel="noopener" title={small ? tx('View the website') : undefined} aria-label={tx('View the website, new tab')} className="flex min-h-9 items-center gap-3 rounded-lg px-3 transition-colors hover:bg-ivory/6 hover:text-ivory max-lg:min-h-11"><ExternalLink className="size-[1.15rem] shrink-0 text-ivory/65" strokeWidth={1.5} aria-hidden />{!small && tx('View the website')}</a>
          <button type="button" onClick={fold} title={small ? tx('Expand menu') : undefined} className="flex min-h-9 w-full items-center gap-3 rounded-lg px-3 transition-colors hover:bg-ivory/6 hover:text-ivory max-lg:hidden" aria-label={narrow ? tx('Expand menu') : tx('Collapse menu')}>{narrow ? <PanelLeftOpen className="size-[1.15rem] text-ivory/65" strokeWidth={1.5} /> : <><PanelLeftClose className="size-[1.15rem] text-ivory/65" strokeWidth={1.5} />{tx('Collapse menu')}</>}</button>
        </div>
      </aside>
      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-2 border-b border-line bg-white px-3 sm:gap-4 sm:px-6">
          <IconBtn label="Open menu" className="lg:hidden" aria-expanded={open} onClick={() => setOpen(true)}><Menu className="size-5" strokeWidth={1.75} /></IconBtn>
          <GlobalSearch />
          <div className="ms-auto flex items-center gap-1 sm:gap-2"><RoleSwitcher /><LangMenu /><Notifications /><Profile /></div>
        </header>
        <main ref={main} id="admin-main" tabIndex={-1} className="mx-auto w-full max-w-[90rem] px-4 py-6 outline-none sm:px-6 lg:px-8">{children}</main>
        <p className="mx-auto max-w-[90rem] px-4 pb-6 text-sm text-muted sm:px-6 lg:px-8">{tx('Demonstration. Everything is stored in this browser, and nothing is sent to BHS or to guests.')}</p>
      </div>
    </div>
  )
}
