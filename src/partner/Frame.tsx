import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { Bell, ChevronDown, House, LogOut, Menu, PanelLeftClose, PanelLeftOpen, Search, Settings, UserRound, type LucideIcon } from 'lucide-react'
import { tx } from '../admin/i18n'
import { Avatar, Modal } from '../admin/ui'
import { useClickOutside } from '../hooks/useClickOutside'
import { SUB_KIND_NAMES, TYPE_NAMES } from '../partners/model'
import { PartnerTag } from '../partners/parts'
import { enter, readNotices, unreadIn } from '../partners/portal'
import { propertyTitle, unitOf } from '../partners/store'
import { LangButton } from '../portal/kit'
import { Brand } from './Entry'
import { P, type Screen } from './kit'
import { NoticeRows } from './work'

export interface Tab { path: string; label: string; short?: string; icon: LucideIcon; group: string; Page: (p: Screen) => ReactNode; /** Open to partners that BHS has not approved yet */ early?: boolean; more?: [string, (p: Screen) => ReactNode][] }
const href = (path: string) => (path ? `${P}/${path}` : P)
const GROUPS = ['', 'Accommodation', 'Stays', 'With BHS', 'Account']
const NARROW = 'bhs.partner-narrow'
const sheet = 'absolute top-full z-50 mt-2 animate-[drop_.18s_ease-out] rounded-xl border border-line bg-white shadow-panel'

function useMenu() {
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  useClickOutside(box, useCallback(() => setOpen(false), []), open)
  const { key } = useLocation()
  useEffect(() => setOpen(false), [key])
  return { open, setOpen, box, onKeyDown: (e: KeyboardEvent) => { if (e.key === 'Escape' && open) { setOpen(false); box.current?.querySelector('button')?.focus() } } }
}

function MenuList({ tabs, badge, small }: { tabs: Tab[]; badge: (path: string) => number; small?: boolean }) {
  const { pathname } = useLocation()
  const here = pathname.replace(/^\/espace-partenaire\/?/i, '')
  const on = tabs.filter((t) => here === t.path || (t.path && here.startsWith(`${t.path}/`))).at(-1)
  return GROUPS.map((group) => {
    const items = tabs.filter((t) => t.group === group)
    return items.length > 0 && (
      <div key={group} className={group ? (small ? 'mt-3 border-t border-line pt-3' : 'mt-5') : ''}>
        {group && !small && <p className="mb-1.5 px-3 text-[0.8rem] text-muted">{tx(group)}</p>}
        <ul className="space-y-0.5">{items.map((t) => {
          const n = badge(t.path)
          return (
            <li key={t.path}><NavLink to={href(t.path)} end aria-current={on === t ? 'page' : undefined} title={small ? tx(t.label) : undefined} aria-label={n ? `${tx(t.label)}${tx(', ')}${n} ${tx('unread or to answer')}` : tx(t.label)} className={`group/nav relative flex min-h-10 items-center gap-3 rounded-lg px-3 py-1 text-[0.925rem] leading-snug transition-colors focus-visible:-outline-offset-2 max-lg:min-h-11 ${on === t ? 'bg-champagne-soft font-semibold text-navy' : 'text-muted hover:bg-ivory hover:text-navy'}`}>
              <t.icon className={`size-[1.15rem] shrink-0 transition-colors ${on === t ? 'text-gold' : 'group-hover/nav:text-navy'}`} strokeWidth={1.5} aria-hidden />
              {!small && <span className="min-w-0 flex-1">{tx(t.label)}</span>}
              {n > 0 && <span className={`grid min-w-5 place-items-center rounded-md bg-action px-1 text-xs font-semibold leading-5 text-white ${small ? 'absolute end-0.5 top-0' : ''}`} aria-hidden>{n}</span>}
            </NavLink></li>
          )
        })}</ul>
      </div>
    )
  })
}

/** Pages and the partner's own records. "/" jumps here, as in the admin. */
function Finder({ v, tabs }: Screen & { tabs: Tab[] }) {
  const [q, setQ] = useState('')
  const m = useMenu()
  const input = useRef<HTMLInputElement>(null)
  useEffect(() => {
    const on = (e: globalThis.KeyboardEvent) => {
      if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey || (e.target as HTMLElement).closest('input, textarea, select, dialog')) return
      e.preventDefault()
      input.current?.focus()
    }
    window.addEventListener('keydown', on)
    return () => window.removeEventListener('keydown', on)
  }, [])
  const words = q.trim().toLowerCase()
  const property = (id?: string) => v.properties.find((p) => p.id === id)
  const both = (r: { propertyId?: string; unitId?: string }) => [propertyTitle(property(r.propertyId)), unitOf(property(r.propertyId), r.unitId)?.name].filter(Boolean).join(tx(', '))
  const found = !words ? [] : [
    ...tabs.map((t) => ({ to: t.path, title: tx(t.label), kind: 'Section' })),
    ...(v.me.status !== 'approved' ? [] : [
      ...v.properties.map((p) => ({ to: `proprietes/${p.id}`, title: propertyTitle(p), kind: 'Property' })),
      ...v.requests.map((r) => ({ to: `demandes/${r.id}`, title: [r.booking?.id ?? r.id, both(r)].join(tx(', ')), kind: r.booking ? 'Booking' : 'Stay request' })),
      ...v.subs.filter((s) => s.submittedAt && s.kind !== 'registration').map((s) => ({ to: `envois/${s.id}`, title: [s.id, both(s)].filter(Boolean).join(tx(', ')), kind: SUB_KIND_NAMES[s.kind] })),
    ]),
    ...v.talks.map((t) => ({ to: `messages/${t.id}`, title: t.title, kind: 'Messages' })),
  ].filter((f) => f.title.toLowerCase().includes(words)).slice(0, 8)
  return (
    <div ref={m.box} className="relative w-full max-w-md max-md:hidden" onKeyDown={(e) => {
      if (e.key === 'Escape') m.setOpen(false)
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
      e.preventDefault()
      const items = [...m.box.current!.querySelectorAll<HTMLElement>('input, a')]
      items[Math.max(0, Math.min(items.length - 1, items.indexOf(document.activeElement as HTMLElement) + (e.key === 'ArrowDown' ? 1 : -1)))]?.focus()
    }}>
      <Search className="pointer-events-none absolute start-3.5 top-3.5 size-4 text-muted" strokeWidth={1.5} aria-hidden />
      <input ref={input} type="search" value={q} aria-label={tx('Search the partner portal')} placeholder={tx('Search')} aria-keyshortcuts="/" onFocus={() => m.setOpen(true)} onChange={(e) => { setQ(e.target.value); m.setOpen(true) }} className="field h-11 rounded-full border-line ps-10 text-[0.95rem]" />
      {!q && <kbd className="pointer-events-none absolute end-3 top-2.5 grid size-6 place-items-center rounded border border-line bg-ivory font-sans text-xs text-muted" aria-hidden>/</kbd>}
      {m.open && words && <div className={`${sheet} inset-x-0 p-1.5`}>{found.length ? <ul>{found.map((f) => <li key={f.to + f.kind}><Link to={href(f.to)} onClick={() => setQ('')} className="flex min-h-11 items-center justify-between gap-4 rounded-lg px-3 text-[0.95rem] text-navy hover:bg-champagne-soft focus-visible:bg-champagne-soft"><span dir="auto" className="truncate rtl:text-right"><bdi>{f.title}</bdi></span><span className="shrink-0 text-sm text-muted">{tx(f.kind)}</span></Link></li>)}</ul> : <p className="px-3 py-3 text-[0.95rem]">{tx('Nothing found for “{q}”.', { q: q.trim() })}</p>}</div>}
    </div>
  )
}

function NoticeBell({ v }: Screen) {
  const m = useMenu()
  const fresh = v.notices.filter((n) => !n.readBy.includes(v.me.id))
  return (
    <div ref={m.box} className="relative" onKeyDown={m.onKeyDown}>
      <button type="button" aria-expanded={m.open} aria-label={tx('Notifications: {fresh} unread', { fresh: fresh.length })} onClick={() => m.setOpen(!m.open)} className="relative grid size-11 place-items-center rounded-full border border-line bg-white text-navy transition-colors hover:border-navy"><Bell className="size-5" strokeWidth={1.5} aria-hidden />{fresh.length > 0 && <span className="absolute -end-0.5 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-action px-1 text-xs font-semibold text-white" aria-hidden>{fresh.length}</span>}</button>
      {m.open && <div className={`${sheet} end-0 w-96 overflow-clip max-sm:fixed max-sm:inset-x-3 max-sm:top-16 max-sm:w-auto`}><div className="flex items-center justify-between gap-4 px-5 py-2"><h2 className="text-lg">{tx('Notifications')}</h2><button type="button" disabled={!fresh.length} className="min-h-10 text-sm font-semibold text-navy enabled:hover:underline disabled:opacity-50" onClick={() => readNotices(fresh.map((n) => n.id))}>{tx('Mark all as read')}</button></div><div className="max-h-96 overflow-y-auto">{v.notices.length ? <NoticeRows v={v} list={v.notices.slice(0, 8)} onOpen={() => m.setOpen(false)} /> : <p className="border-t border-line px-5 py-5 text-[0.95rem]">{tx('No notification yet.')}</p>}</div><Link to={`${P}/notifications`} className="flex min-h-11 items-center justify-center border-t border-line text-sm font-semibold text-navy hover:underline">{tx('All notifications')}</Link></div>}
    </div>
  )
}

function Account({ v }: Screen) {
  const m = useMenu()
  const row = 'flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-start text-[0.95rem] text-navy hover:bg-champagne-soft'
  const icon = { className: 'size-4', strokeWidth: 1.5, 'aria-hidden': true }
  return (
    <div ref={m.box} className="relative max-sm:hidden" onKeyDown={m.onKeyDown}>
      <button type="button" aria-expanded={m.open} aria-label={tx('Account: {name}', { name: v.name })} onClick={() => m.setOpen(!m.open)} className="flex min-h-11 items-center gap-2.5 rounded-full text-start hover:bg-champagne-soft xl:pe-3">
        <Avatar name={v.name} className="size-11! bg-action! text-sm! text-white!" />
        <span className="max-w-44 leading-tight max-xl:hidden"><span dir="auto" className="block truncate text-sm font-semibold text-navy rtl:text-right">{v.name}</span><span className="block text-xs text-muted">{tx(TYPE_NAMES[v.me.type])}</span></span>
        <ChevronDown className="size-4 text-navy max-xl:hidden" strokeWidth={1.75} aria-hidden />
      </button>
      {m.open && (
        <div className={`${sheet} end-0 w-72 p-1.5`}>
          <div className="mb-1.5 border-b border-line px-3 pb-3 pt-2 text-[0.95rem] leading-snug"><p className="mb-1.5 font-semibold text-navy"><bdi>{v.name}</bdi></p><PartnerTag status={v.me.status} /></div>
          <Link to={`${P}/profil`} className={row}><UserRound {...icon} />{tx('Company / personal profile')}</Link>
          <Link to={`${P}/parametres`} className={row}><Settings {...icon} />{tx('Account settings')}</Link>
          <button type="button" className={row} onClick={() => enter(null)}><LogOut className="size-4 rtl:-scale-x-100" strokeWidth={1.5} aria-hidden />{tx('Sign out')}</button>
        </div>
      )}
    </div>
  )
}

/** Same frame as the admin. Phones keep a bar at the bottom for the pages used most. */
export function Frame({ v, tabs, children }: Screen & { tabs: Tab[]; children: ReactNode }) {
  const { pathname } = useLocation()
  const [menu, setMenu] = useState(false)
  const [small, setSmall] = useState(() => localStorage.getItem(NARROW) === '1')
  useEffect(() => { setMenu(false); window.scrollTo({ top: 0, behavior: 'instant' }) }, [pathname])
  const fold = () => { localStorage.setItem(NARROW, small ? '' : '1'); setSmall(!small) }
  const badge = (path: string) => (path === 'messages' ? v.talks.reduce((n, t) => n + unreadIn(t), 0) : path === 'demandes' ? v.requests.filter((r) => r.status === 'asked').length : path === 'notifications' ? v.notices.filter((n) => !n.readBy.includes(v.me.id)).length : 0)
  const bar = tabs.filter((t) => (v.me.status === 'approved' ? ['', 'proprietes', 'disponibilites', 'messages'] : ['', 'messages', 'documents']).includes(t.path))
  const here = pathname.split('/')[2] ?? ''
  const cell = 'flex h-full w-full flex-col items-center justify-center gap-1 text-xs text-navy focus-visible:-outline-offset-2'
  const line = 'flex min-h-9 w-full items-center gap-3 rounded-lg px-3 text-start text-[0.925rem] text-muted transition-colors hover:bg-ivory hover:text-navy max-lg:min-h-11'
  const icon = 'size-[1.15rem] shrink-0'
  const foot = (only: boolean) => <>
    <Link to="/" title={only ? tx('Back to the website') : undefined} aria-label={tx('Back to the website')} className={line}><House className={icon} strokeWidth={1.5} aria-hidden />{!only && tx('Back to the website')}</Link>
    <button type="button" onClick={fold} title={only ? tx('Expand menu') : undefined} aria-label={tx(only ? 'Expand menu' : 'Collapse menu')} className={`${line} max-lg:hidden`}>{only ? <PanelLeftOpen className={`${icon} rtl:-scale-x-100`} strokeWidth={1.5} aria-hidden /> : <><PanelLeftClose className={`${icon} rtl:-scale-x-100`} strokeWidth={1.5} aria-hidden />{tx('Collapse menu')}</>}</button>
    <button type="button" onClick={() => enter(null)} title={only ? tx('Sign out') : undefined} aria-label={tx('Sign out')} className={line}><LogOut className={`${icon} rtl:-scale-x-100`} strokeWidth={1.5} aria-hidden />{!only && tx('Sign out')}</button>
  </>
  return (
    <div className="min-h-dvh bg-ivory max-lg:pb-[calc(5rem+env(safe-area-inset-bottom))] lg:flex">
      <a href="#partner-main" onClick={(e) => { e.preventDefault(); document.getElementById('partner-main')?.focus() }} className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-navy focus:px-4 focus:py-2 focus:text-ivory">{tx('Skip to content')}</a>
      <aside className={`sticky top-0 flex h-dvh shrink-0 flex-col border-e border-line bg-white max-lg:hidden ${small ? 'w-[4.5rem]' : 'w-[17.75rem]'}`}>
        <div className={`flex h-20 shrink-0 items-center ${small ? 'justify-center' : 'px-6'}`}>{small ? <Link to={P} aria-label={tx('BHS Hospitality partner portal, home')} className="grid size-10 place-items-center font-serif text-lg text-gold">BHS</Link> : <Brand />}</div>
        <nav aria-label={tx('Partner portal')} className="flex-1 overflow-y-auto px-3 pb-4 pt-2"><MenuList tabs={tabs} badge={badge} small={small} /></nav>
        <div className="border-t border-line p-3">{foot(small)}</div>
      </aside>
      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 bg-ivory px-4 sm:px-6 lg:h-20 lg:px-8">
          <div className="lg:hidden"><Brand /></div><Finder v={v} tabs={tabs} />
          <div className="ms-auto flex items-center gap-2"><LangButton short round /><NoticeBell v={v} /><Account v={v} /></div>
        </header>
        <main id="partner-main" tabIndex={-1} className="mx-auto w-full max-w-[90rem] px-4 pb-6 pt-3 outline-none sm:px-6 lg:px-8">{children}<p className="mt-6 text-sm text-muted">{tx(v.me.own ? 'Demonstration. Your account and your changes stay in this browser, and nothing is sent to BHS.' : 'Demonstration with a fictional partner. Changes stay in this browser, and nothing is sent to BHS.')}</p></main>
      </div>
      <nav aria-label={tx('Main menu')} className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] lg:hidden"><ul className="mx-auto flex h-16 max-w-xl">
        {bar.map((t) => { const on = t.path === here; const n = badge(t.path); return <li key={t.path} className="min-w-0 flex-1"><NavLink to={href(t.path)} end className={`${cell} ${on ? 'font-semibold' : ''}`}><span className={`relative grid h-7 w-12 place-items-center rounded-full ${on ? 'bg-champagne-soft text-gold' : ''}`}><t.icon className="size-5" strokeWidth={1.5} aria-hidden />{n > 0 && <span className="absolute end-1.5 top-0 size-2.5 rounded-full bg-gold"><span className="sr-only">{n}</span></span>}</span><span className="max-w-full truncate px-1">{tx(t.short ?? (t.path === 'documents' ? 'Documents' : t.label))}</span></NavLink></li> })}
        <li className="min-w-0 flex-1"><button type="button" aria-haspopup="dialog" className={cell} onClick={() => setMenu(true)}><span className="grid h-7 w-12 place-items-center"><Menu className="size-5" strokeWidth={1.5} aria-hidden /></span>{tx('Menu')}</button></li>
      </ul></nav>
      {menu && <Modal title="Menu" onClose={() => setMenu(false)}><p className="mb-3 flex flex-wrap items-center gap-3"><span className="font-semibold text-navy"><bdi>{v.name}</bdi></span><PartnerTag status={v.me.status} /></p><MenuList tabs={tabs} badge={badge} /><div className="mt-3 border-t border-line pt-2">{foot(false)}</div></Modal>}
    </div>
  )
}
