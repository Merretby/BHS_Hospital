import { Link, Navigate } from 'react-router-dom'
import { ArrowRight, Bell, Building2, CalendarDays, Euro, FileText, MessageSquare, UserPlus, type LucideIcon } from 'lucide-react'
import { tx } from '../i18n'
import { abtn, Empty, Page, Panel, time } from '../ui'
import { may, staffDb, subTitle, unreadIn } from '../../partners/access'
import { SUB_KIND_NAMES, type SubKind } from '../../partners/model'
import { History, RequestTag } from '../../partners/parts'
import { day } from '../../clients/schema'
import { A, nameOf, placeOf } from './kit'

export const KIND_ICONS: Record<SubKind, LucideIcon> = { registration: UserPlus, property: Building2, change: Building2, price: Euro, availability: CalendarDays, document: FileText }
const more = (to: string, label: string) => <Link to={`${A}/${to}`} className="inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-navy hover:underline">{tx(label)}<ArrowRight className="size-4" strokeWidth={1.75} aria-hidden /></Link>

export default function Overview() {
  if (!may('partners')) return <Navigate to={`${A}/properties`} replace />
  const d = staffDb()
  const review = may('review')
  const pending = d.subs.filter((s) => s.status === 'pending')
  const n = (...k: SubKind[]) => pending.filter((s) => k.includes(s.kind)).length
  const of = (s: string) => d.partners.filter((p) => p.status === s).length
  const unread = d.talks.reduce((sum, t) => sum + unreadIn(t), 0)
  const tiles: [string, number, string][] = [
    ['Partners', d.partners.length, 'directory'],
    ...(review ? [['Applications to review', n('registration'), 'approvals?kind=registration'] as [string, number, string]] : []),
    ['Approved partners', of('approved'), 'directory?status=approved'], ['Suspended partners', of('suspended'), 'directory?status=suspended'],
    ['Submitted properties', d.properties.filter((p) => p.status !== 'draft').length, 'properties'],
    ...(review ? [['Properties to review', n('property', 'change'), 'approvals?kind=property'], ['Prices to review', n('price'), 'approvals?kind=price'], ['Availability to review', n('availability'), 'approvals?kind=availability']] as [string, number, string][] : []),
    ['Unread partner messages', unread, 'messages'],
  ]
  const open = d.requests.filter((r) => r.status === 'asked' || r.status === 'answered')
  return (
    <Page title="Accommodation partners" lead="Partners provide accommodation. BHS manages clients, quotations, quality and bookings." actions={<><Link to={`${A}/notifications`} className={abtn()}><Bell className="size-4" strokeWidth={1.75} aria-hidden />{tx('Partner notifications')}</Link>{review && <Link to={`${A}/approvals`} className={abtn('primary')}>{tx('Open the approval centre')}</Link>}</>}>
      <ul className="mb-5 grid grid-cols-2 gap-px overflow-clip rounded-xl border border-line bg-line sm:grid-cols-3 xl:grid-cols-9">{tiles.map(([label, value, to]) => <li key={label} className={tiles.length % 2 ? 'max-sm:last:col-span-2' : ''}><Link to={`${A}/${to}`} className="flex h-full flex-col bg-white px-4 py-4 transition-colors hover:bg-champagne-soft/40 focus-visible:-outline-offset-2"><span className="font-serif text-[1.9rem] leading-none tabular-nums text-navy">{value}</span><span className="mt-2 text-sm leading-snug">{tx(label)}</span></Link></li>)}</ul>
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-5 xl:grid-cols-2">
        {review && <Panel title="Waiting for a decision" flush action={more('approvals', 'See all')}>{pending.length ? <ul>{pending.slice(0, 7).map((s) => { const Icon = KIND_ICONS[s.kind]; return <li key={s.id}><Link to={`${A}/approvals/${s.id}`} className="flex items-start gap-3 border-t border-line px-5 py-3 hover:bg-champagne-soft/40 focus-visible:-outline-offset-2"><Icon className="mt-0.5 size-5 shrink-0 text-gold" strokeWidth={1.5} aria-hidden /><span className="min-w-0 flex-1 leading-snug"><span className="block font-semibold text-navy">{tx(SUB_KIND_NAMES[s.kind])}</span><span className="block truncate text-[0.95rem]"><bdi>{subTitle(d, s)}</bdi></span><span className="text-sm text-muted"><bdi>{nameOf(d, s.partnerId)}</bdi>{tx(', ')}{time(s.submittedAt)}</span></span></Link></li> })}</ul> : <Empty>Nothing waits for a decision.</Empty>}</Panel>}
        <Panel title="Stay requests in progress" flush action={more('requests', 'See all')}>{open.length ? <ul>{open.slice(0, 6).map((r) => <li key={r.id}><Link to={`${A}/requests/${r.id}`} className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1 border-t border-line px-5 py-3 hover:bg-champagne-soft/40 focus-visible:-outline-offset-2"><span className="min-w-0 leading-snug"><span className="block font-semibold text-navy"><bdi>{placeOf(d, r.propertyId, r.unitId)}</bdi></span><span className="text-sm text-muted">{tx('{from} to {to}', { from: day(r.checkIn), to: day(r.checkOut) })}</span></span><RequestTag r={r} /></Link></li>)}</ul> : <Empty>No stay request in progress.</Empty>}</Panel>
        <Panel title="Unread conversations" flush action={more('messages', 'See all')}>{unread ? <ul>{d.talks.filter(unreadIn).map((t) => <li key={t.id}><Link to={`${A}/messages/${t.id}`} className="flex items-start gap-3 border-t border-line px-5 py-3 hover:bg-champagne-soft/40 focus-visible:-outline-offset-2"><MessageSquare className="mt-0.5 size-5 shrink-0 text-gold" strokeWidth={1.5} aria-hidden /><span className="min-w-0 leading-snug"><span className="block font-semibold text-navy"><bdi>{t.title}</bdi></span><span className="block truncate text-[0.95rem]"><bdi>{t.messages.at(-1)!.text}</bdi></span><span className="text-sm text-muted"><bdi>{nameOf(d, t.partnerId)}</bdi>{tx(', ')}{time(t.messages.at(-1)!.at)}</span></span></Link></li>)}</ul> : <Empty>Every message is read.</Empty>}</Panel>
        {may('history') && <Panel title="Recent activity of partners" flush><History rows={d.audit.slice(0, 60)} about={(a) => nameOf(d, a.partnerId)} /></Panel>}
      </div>
    </Page>
  )
}
