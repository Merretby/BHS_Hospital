import type { ReactNode } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { BadgeEuro, BedDouble, Bell, Building2, CalendarCheck, CalendarDays, CirclePlus, FileText, LayoutDashboard, Mail, MessageSquare, Settings, UserRound } from 'lucide-react'
import { I18nProvider, savedLang } from '../i18n'
import { useCms } from '../admin/core'
import { portalLang, tx } from '../admin/i18n'
import { Btn, Panel, UiProvider } from '../admin/ui'
import { SITE, telHref } from '../config/site'
import { currentPartner, enter, partnerView, type PartnerView } from '../partners/portal'
import { partnerName } from '../partners/store'
import '../partners/texts'
import { LangButton } from '../portal/kit'
import { Brand, Entry, Join, JOIN } from './Entry'
import { Frame, type Tab } from './Frame'
import { Go, P, Title, type Screen } from './kit'
import { Calendar, Prices, SubmissionPage } from './offers'
import { Properties, PropertyDetail, PropertyEdit, Units } from './properties'
import { AccountSettings, Bookings, Documents, Home, Messages, Notices, Profile, RequestPage, Requests } from './work'

const TABS: Tab[] = [
  { path: '', group: '', label: 'Dashboard', short: 'Home', icon: LayoutDashboard, Page: Home, early: true },
  { path: 'proprietes', group: 'Accommodation', label: 'My properties', short: 'Places', icon: Building2, Page: Properties, more: [[':id', PropertyDetail], [':id/modifier', PropertyEdit]] },
  { path: 'proprietes/nouvelle', group: 'Accommodation', label: 'Add new property', icon: CirclePlus, Page: PropertyEdit },
  { path: 'chambres', group: 'Accommodation', label: 'Rooms & units', icon: BedDouble, Page: Units },
  { path: 'tarifs', group: 'Accommodation', label: 'Pricing', icon: BadgeEuro, Page: Prices },
  { path: 'disponibilites', group: 'Accommodation', label: 'Availability calendar', short: 'Calendar', icon: CalendarDays, Page: Calendar },
  { path: 'demandes', group: 'Stays', label: 'Enquiries & booking requests', icon: Mail, Page: Requests, more: [[':id', RequestPage]] },
  { path: 'reservations', group: 'Stays', label: 'Confirmed bookings', icon: CalendarCheck, Page: Bookings },
  { path: 'messages', group: 'With BHS', label: 'Messages', icon: MessageSquare, Page: Messages, early: true, more: [[':id', Messages]] },
  { path: 'documents', group: 'With BHS', label: 'Documents & agreements', icon: FileText, Page: Documents, early: true },
  { path: 'notifications', group: 'With BHS', label: 'Notifications', icon: Bell, Page: Notices, early: true },
  { path: 'profil', group: 'Account', label: 'Company / personal profile', icon: UserRound, Page: Profile, early: true },
  { path: 'parametres', group: 'Account', label: 'Account settings', icon: Settings, Page: AccountSettings, early: true },
]

/**
 * Portal of the accommodation partners. The sign-in is a simulation in this browser and gives no real security:
 * a launch needs a server that checks every request.
 */
export default function PartnerApp() {
  useCms()
  const lang = savedLang()
  portalLang(lang)
  const { pathname } = useLocation()
  const here = pathname.replace(/^\/espace-partenaire\/?/i, '').replace(/\/$/, '')
  const me = currentPartner()
  const v = partnerView()
  let page: ReactNode
  if (!me) page = here === JOIN ? <Join /> : here ? <Navigate to={P} replace /> : <Entry />
  else if (!v) page = <Suspended name={partnerName(me)} reason={me.reason} />
  else {
    const ok = v.me.status === 'approved'
    page = (
      <Frame key={me.id} v={v} tabs={TABS.filter((t) => ok || t.early)}>
        <Routes>
          {TABS.flatMap((t) => [[t.path, t.Page] as const, ...(t.more ?? []).map(([sub, C]) => [`${t.path}/${sub}`, C] as const)].map(([path, C]) => <Route key={path || '-'} index={!path as false} path={path || undefined} element={ok || t.early ? <Screened v={v} C={C} /> : <NotYet />} />))}
          <Route path="envois/:id" element={<SubmissionPage v={v} />} />
          <Route path="*" element={<Navigate to={P} replace />} />
        </Routes>
      </Frame>
    )
  }
  const tab = TABS.filter((t) => here === t.path || (t.path && here.startsWith(`${t.path}/`))).at(-1)
  return <I18nProvider lang={lang} fixed><meta name="robots" content="noindex" /><title>{`${me && tab ? `${tx(tab.label)} | ` : ''}${tx('Partner portal')} | BHS Hospitality`}</title><div className="partner"><UiProvider>{page}</UiProvider></div></I18nProvider>
}
/** A new address is a new page: an unsaved form never moves on to another record. */
function Screened({ v, C }: { v: PartnerView; C: (p: Screen) => ReactNode }) {
  const { pathname } = useLocation()
  return <C key={pathname.includes('/messages') ? 'messages' : pathname} v={v} />
}
function Suspended({ name, reason }: { name: string; reason?: string }) {
  return (
    <main className="grid min-h-dvh place-items-center bg-ivory p-4"><div className="w-full max-w-lg rounded-xl border border-line bg-white p-7">
      <div className="flex items-center justify-between gap-3"><Brand /><LangButton short /></div>
      <h1 className="mt-7 text-[1.75rem]">{tx('Your account is suspended')}</h1><p className="mt-1 font-semibold text-navy"><bdi>{name}</bdi></p>
      {reason && <p dir="auto" className="mt-3 rounded-lg bg-[#f7e1de] px-4 py-3 text-error">{reason}</p>}
      <p className="mt-3">{tx('You cannot open your properties, prices, calendar or messages. Call BHS to discuss it:')} <a href={telHref(SITE.officePhone)} className="link whitespace-nowrap"><bdi dir="ltr">{SITE.officePhone}</bdi></a></p>
      <Btn tone="primary" className="mt-6" onClick={() => enter(null)}>{tx('Sign out')}</Btn>
    </div></main>
  )
}
const NotYet = () => <><Title title="Not available yet" /><Panel><p>{tx('This page opens once BHS has approved your registration.')}</p><div className="mt-4"><Go to="" tone="primary">{tx('See my registration')}</Go></div></Panel></>
