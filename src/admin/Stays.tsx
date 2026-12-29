import { Link } from 'react-router-dom'
import { addDays, addMonths, differenceInCalendarDays, startOfMonth, startOfWeek } from 'date-fns'
import { ArrowRight } from 'lucide-react'
import { useI18n } from '../i18n'
import { fromISO, toISO } from '../utils/dates'
import type { GuestRequest, RequestStatus } from '../utils/requests'
import { photoOf } from './Charts'
import { count, locale, tx } from './i18n'
import { propertyOf } from './Enquiries'
import { RequestStatusDot, STATUS_ICONS, STATUS_NAMES } from './enquiry'
import { Thumb } from './photos'
import { Avatar, Empty, Panel } from './ui'

const DAYS = 63
const MAX = 8
const MAX_PHONE = 4
/** Same colours as the status badges, plus an icon: never told by colour alone. Only a confirmed stay is a solid bar. */
type Shown = Exclude<RequestStatus, 'cancelled'>
const BAR: Record<Shown, [bar: string, icon: string]> = {
  new: ['border-[#a9c3da] bg-[#dfe9f2] text-navy', 'bg-[#2f5d86] text-white'],
  review: ['border-[#e3cd9f] bg-[#f6ecd7] text-[#5a3b10]', 'bg-[#a06d1c] text-white'],
  prepared: ['border-[#c9a566] bg-white text-[#5a3b10]', 'bg-[#a06d1c] text-white'],
  quote: ['border-[#d3b27a] bg-[#ecd9b4] text-[#5a3b10]', 'bg-[#6b4715] text-white'],
  accepted: ['border-[#1d5636] bg-white text-[#1d5636]', 'bg-[#1d5636] text-white'],
  confirmed: ['border-[#1d5636] bg-[#1d5636] text-white', 'bg-white text-[#1d5636]'],
}
const StatusIcon = ({ status, className = '' }: { status: Shown; className?: string }) => { const Icon = STATUS_ICONS[status]; return <span className={`grid shrink-0 place-items-center rounded-full ${BAR[status][1]} ${className}`} aria-hidden><Icon className="size-[60%]" strokeWidth={2} /></span> }

/** Phones have no room for nine weeks: one card per stay, with the dates written out. */
function Card({ r }: { r: GuestRequest }) {
  const { date } = useI18n()
  const photo = photoOf(r)
  const { checkIn, checkOut } = r.data
  return (
    <Link to={`/admin/enquiries/${r.reference}`} className="block rounded-lg border border-line p-3.5 transition-colors hover:border-gold hover:bg-ivory">
      <span className="flex items-center gap-3">
        {photo ? <Thumb id={photo} className="size-12 shrink-0 rounded-lg" /> : <Avatar name={r.data.fullName} className="size-12! rounded-lg!" />}
        <span className="min-w-0 leading-snug"><span dir="auto" className="block truncate font-semibold text-navy rtl:text-right"><bdi>{r.data.fullName || r.reference}</bdi></span><span dir="auto" className="block truncate text-sm text-muted rtl:text-right">{propertyOf(r)}</span></span>
      </span>
      <span className="mt-3.5 flex items-center gap-2.5 text-sm">
        <span className="shrink-0 font-semibold text-navy">{date(checkIn, 'short')}</span>
        <span className="flex min-w-3 flex-1 items-center" aria-hidden><span className="size-1.5 rounded-full bg-action" /><span className="flex-1 border-t-2 border-dashed border-action/50" /></span>
        <span className="shrink-0 text-xs">{checkOut && count('night', differenceInCalendarDays(fromISO(checkOut), fromISO(checkIn)))}</span>
        {checkOut && <span className="flex min-w-3 flex-1 items-center" aria-hidden><span className="flex-1 border-t-2 border-dashed border-action/50" /><span className="size-1.5 rounded-full bg-action" /></span>}
        <span className="shrink-0 font-semibold text-navy">{checkOut ? date(checkOut, 'short') : tx('Open departure')}</span>
      </span>
      <span className="mt-3 block"><RequestStatusDot status={r.status} /></span>
    </Link>
  )
}

/** Requested stays on a nine-week calendar. A bar is a request, never a reservation, until BHS confirms it. */
export function Stays({ requests }: { requests: GuestRequest[] }) {
  const { date } = useI18n()
  const today = new Date()
  const month = new Intl.DateTimeFormat(locale(), { month: 'long' })
  const start = startOfWeek(today, { weekStartsOn: 1 })
  const at = (d: Date) => Math.min(100, Math.max(0, (differenceInCalendarDays(d, start) / DAYS) * 100))
  const all = requests
    .filter((r) => r.status !== 'cancelled' && r.data.checkIn && differenceInCalendarDays(fromISO(r.data.checkIn), start) < DAYS && (!r.data.checkOut || fromISO(r.data.checkOut) > start))
    .sort((a, b) => a.data.checkIn.localeCompare(b.data.checkIn))
  const months = [start, addMonths(startOfMonth(start), 1), addMonths(startOfMonth(start), 2), addMonths(startOfMonth(start), 3)].filter((d) => differenceInCalendarDays(d, start) < DAYS)
  const weeks = Array.from({ length: DAYS / 7 }, (_, i) => addDays(start, i * 7))
  const columns = 'grid grid-cols-[14.75rem_minmax(0,1fr)] gap-4'
  return (
    <Panel title="Requested stays" note="The next nine weeks. A request is not a reservation until BHS confirms it in writing." flush>
      {all.length ? (
        <>
        <div className="px-3 pb-3 sm:hidden">
          <ul className="space-y-2.5">{all.slice(0, MAX_PHONE).map((r) => <li key={r.reference}><Card r={r} /></li>)}</ul>
          {all.length > MAX_PHONE && <Link to="/admin/enquiries" className="mt-1 flex min-h-11 items-center justify-center gap-1.5 text-sm font-semibold text-navy hover:underline">{tx('{n} more in Enquiries', { n: all.length - MAX_PHONE })}<ArrowRight className="size-4" strokeWidth={1.75} aria-hidden /></Link>}
        </div>
        <div className="px-5 pb-5 max-sm:hidden">
          <div className={columns} aria-hidden>
            <span />
            <div>
              <div className="relative h-8 text-sm">{months.map((d, i) => { const room = (months[i + 1] ? at(months[i + 1]) : 100) - at(d); return <span key={+d} className="absolute inset-y-0 px-0.5" style={{ insetInlineStart: `${at(d)}%`, width: `${room}%` }}><span className="grid h-full place-items-center overflow-hidden rounded-md bg-track font-semibold text-navy first-letter:uppercase">{room > 15 && month.format(d)}</span></span> })}</div>
              <div className="relative h-9 text-xs tabular-nums text-muted">
                {weeks.map((d, i) => i > 0 && <span key={+d} className="absolute top-2" style={{ insetInlineStart: `calc(${at(d)}% + 0.375rem)` }}>{d.getDate()}</span>)}
                <span className="absolute top-1.5 grid size-6 -translate-x-1/2 place-items-center rounded-full bg-action font-semibold text-white rtl:translate-x-1/2" style={{ insetInlineStart: `${at(today)}%` }}>{today.getDate()}</span>
              </div>
            </div>
          </div>
          <ul>
            {all.slice(0, MAX).map((r) => {
              const status = r.status as Shown
              const from = at(fromISO(r.data.checkIn))
              const to = r.data.checkOut ? at(fromISO(r.data.checkOut)) : 100
              // Without a departure date, or beyond the ninth week: the bar has an open end
              const goesOn = !r.data.checkOut || differenceInCalendarDays(fromISO(r.data.checkOut), start) > DAYS
              const nights = r.data.checkOut ? differenceInCalendarDays(fromISO(r.data.checkOut), fromISO(r.data.checkIn)) : 0
              const length = nights ? count('night', nights) : tx('Open departure')
              const inside = to - from > 38
              const name = r.data.fullName || r.reference
              const dates = r.data.checkOut ? tx('{from} to {to}', { from: date(r.data.checkIn, 'short'), to: date(r.data.checkOut, 'short') }) : date(r.data.checkIn, 'short')
              const text = <><span className="font-semibold">{length}</span><span className="ms-2 hidden @[26rem]:inline">{dates}</span></>
              const photo = photoOf(r)
              return (
                <li key={r.reference}><Link to={`/admin/enquiries/${r.reference}`} title={`${name}, ${dates}, ${tx(STATUS_NAMES[status])}`} aria-label={`${name}, ${propertyOf(r)}, ${dates}, ${length}, ${tx(STATUS_NAMES[status])}`} className={`${columns} group items-center rounded-lg transition-colors hover:bg-ivory focus-visible:-outline-offset-2`}>
                  <span className="flex min-w-0 items-center gap-3 py-2 ps-2">
                    {photo ? <Thumb id={photo} className="size-11 shrink-0 rounded-lg" /> : <Avatar name={r.data.fullName} className="size-11! rounded-lg!" />}
                    <span className="min-w-0 leading-snug"><span dir="auto" className="block truncate text-[0.95rem] font-semibold text-navy group-hover:underline rtl:text-right"><bdi>{name}</bdi></span><span dir="auto" className="block truncate text-sm text-muted rtl:text-right">{propertyOf(r)}</span></span>
                  </span>
                  <span className="@container relative block min-h-16 self-stretch">
                    {weeks.map((d, i) => <span key={+d} className={`absolute inset-y-0 border-s border-line ${i % 2 ? '' : 'bg-ivory/70'}`} style={{ insetInlineStart: `${at(d)}%`, width: `${700 / DAYS}%` }} />)}
                    <span className="absolute inset-y-0 w-0.5 bg-action" style={{ insetInlineStart: `${at(today)}%` }} />
                    <span className={`absolute top-1/2 flex h-9 -translate-y-1/2 items-center gap-2 overflow-hidden whitespace-nowrap border p-1 text-xs shadow-card ${goesOn ? 'rounded-s-full rounded-e-md border-e-0' : 'rounded-full'} ${BAR[status][0]}`} style={{ insetInlineStart: `min(${from}%, 100% - 2.25rem)`, width: `max(2.25rem, ${to - from}%)` }}>
                      <StatusIcon status={status} className="size-[1.625rem]" />
                      {inside && <span className="min-w-0 truncate">{text}</span>}
                      {goesOn && <ArrowRight className="me-1 ms-auto size-4 shrink-0" strokeWidth={2} aria-hidden />}
                    </span>
                    {!inside && <span className="absolute top-1/2 -translate-y-1/2 whitespace-nowrap px-2.5 text-xs text-ink" style={to < 62 ? { insetInlineStart: `max(${to}%, ${from}% + 2.25rem)` } : { insetInlineEnd: `max(${100 - from}%, 2.25rem)` }}>{text}</span>}
                  </span>
                </Link></li>
              )
            })}
          </ul>
          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-line pt-4 text-sm">
            <ul className="flex flex-wrap gap-x-5 gap-y-2">{(Object.keys(BAR) as Shown[]).map((s) => <li key={s} className="flex items-center gap-2"><StatusIcon status={s} className={`size-5 ${s === 'confirmed' ? 'bg-[#1d5636]! text-white!' : ''}`} />{tx(STATUS_NAMES[s])}</li>)}
              <li className="flex items-center gap-2"><span className="size-2.5 rounded-full bg-action" aria-hidden />{tx('Today: {date}', { date: date(toISO(today), 'short') })}</li></ul>
            {all.length > MAX && <Link to="/admin/enquiries" className="ms-auto font-semibold text-navy hover:underline">{tx('{n} more in Enquiries', { n: all.length - MAX })}</Link>}
          </div>
        </div>
        </>
      ) : <Empty>{tx('No stay is requested for the next nine weeks.')}</Empty>}
    </Panel>
  )
}
