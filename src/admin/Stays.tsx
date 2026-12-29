import { Link } from 'react-router-dom'
import { addDays, addMonths, differenceInCalendarDays, startOfMonth, startOfWeek } from 'date-fns'
import { useI18n } from '../i18n'
import { fromISO } from '../utils/dates'
import type { GuestRequest, RequestStatus } from '../utils/requests'
import { count, locale, tx } from './i18n'
import { propertyOf } from './Enquiries'
import { STATUS_NAMES } from './enquiry'
import { Empty, Panel } from './ui'

const DAYS = 63
const MAX = 8
const BAR: Partial<Record<RequestStatus, string>> = {
  new: 'border-[1.5px] border-navy bg-white text-navy', review: 'border-[1.5px] border-line bg-ivory text-navy', prepared: 'border-[1.5px] border-champagne bg-champagne-soft text-navy', quote: 'bg-champagne text-navy', accepted: 'border-[1.5px] border-navy bg-champagne text-navy', confirmed: 'bg-navy text-ivory',
}

/** Requested stays on a nine-week calendar. A bar is a request, never a reservation, until BHS confirms it. */
export function Stays({ requests }: { requests: GuestRequest[] }) {
  const { date } = useI18n()
  const today = new Date()
  const month = new Intl.DateTimeFormat(locale(), { month: 'short' })
  const start = startOfWeek(today, { weekStartsOn: 1 })
  const at = (d: Date) => Math.min(100, Math.max(0, (differenceInCalendarDays(d, start) / DAYS) * 100))
  const all = requests
    .filter((r) => r.status !== 'cancelled' && r.data.checkIn && differenceInCalendarDays(fromISO(r.data.checkIn), start) < DAYS && (!r.data.checkOut || fromISO(r.data.checkOut) > start))
    .sort((a, b) => a.data.checkIn.localeCompare(b.data.checkIn))
  const months = [start, addMonths(startOfMonth(start), 1), addMonths(startOfMonth(start), 2), addMonths(startOfMonth(start), 3)].filter((d) => differenceInCalendarDays(d, start) < DAYS)
  const weeks = Array.from({ length: DAYS / 7 }, (_, i) => addDays(start, i * 7))
  const columns = 'sm:grid sm:grid-cols-[11rem_minmax(0,1fr)] sm:gap-4'
  return (
    <Panel title="Requested stays" note="The next nine weeks. A request is not a reservation until BHS confirms it in writing." flush>
      {all.length ? (
        <div className="px-5 pb-5">
          <ul className="mb-4 flex flex-wrap gap-x-5 gap-y-1 text-sm">{(Object.keys(BAR) as RequestStatus[]).map((s) => <li key={s} className="flex items-center gap-2"><span className={`h-3 w-5 rounded-sm ${BAR[s]}`} aria-hidden />{tx(STATUS_NAMES[s])}</li>)}</ul>
          <div className={columns} aria-hidden>
            <span className="max-sm:hidden" />
            <div className="relative h-11 border-b border-line text-sm">
              {months.map((d, i) => { const room = (months[i + 1] ? at(months[i + 1]) : 100) - at(d); return room > 9 && <span key={+d} dir="auto" className="absolute top-0 truncate font-semibold text-navy rtl:text-right" style={{ insetInlineStart: `${at(d)}%`, maxWidth: `${room}%` }}>{month.format(d)}</span> })}
              {weeks.map((d) => <span key={+d} className="absolute bottom-0.5 text-xs tabular-nums text-muted" style={{ insetInlineStart: `${at(d)}%` }}>{d.getDate()}</span>)}
            </div>
          </div>
          <ul className="relative">
            {all.slice(0, MAX).map((r) => {
              const from = at(fromISO(r.data.checkIn))
              const to = r.data.checkOut ? at(fromISO(r.data.checkOut)) : 100
              const nights = r.data.checkOut ? differenceInCalendarDays(fromISO(r.data.checkOut), fromISO(r.data.checkIn)) : 0
              const length = nights ? count('night', nights) : tx('Open departure')
              const inside = to - from > 25
              const name = r.data.fullName || r.reference
              const dates = r.data.checkOut ? tx('{from} to {to}', { from: date(r.data.checkIn, 'short'), to: date(r.data.checkOut, 'short') }) : date(r.data.checkIn, 'short')
              return (
                <li key={r.reference}><Link to={`/admin/enquiries/${r.reference}`} title={`${name}, ${dates}, ${tx(STATUS_NAMES[r.status])}`} aria-label={`${name}, ${propertyOf(r)}, ${dates}, ${length}, ${tx(STATUS_NAMES[r.status])}`} className={`${columns} group items-center rounded-lg max-sm:pt-2`}>
                  <span className="block min-w-0 leading-snug sm:py-2"><span dir="auto" className="block truncate text-[0.925rem] font-semibold text-navy group-hover:underline rtl:text-right"><bdi>{name}</bdi></span><span dir="auto" className="block truncate text-sm text-muted rtl:text-right">{propertyOf(r)}</span></span>
                  <span className="relative block h-12 self-stretch sm:h-auto">
                    {weeks.map((d) => <span key={+d} className="absolute inset-y-0 w-px bg-line/70" style={{ insetInlineStart: `${at(d)}%` }} />)}
                    <span className="absolute inset-y-0 w-0.5 bg-gold/60" style={{ insetInlineStart: `${at(today)}%` }} />
                    <span className={`absolute top-1/2 flex h-7 -translate-y-1/2 items-center overflow-hidden whitespace-nowrap rounded-md px-2 text-xs font-semibold ${BAR[r.status]}`} style={{ insetInlineStart: `${from}%`, width: `max(0.75rem, ${to - from}%)` }}>{inside && length}</span>
                    {!inside && <span className="absolute top-1/2 -translate-y-1/2 whitespace-nowrap px-2 text-xs text-ink" style={to < 75 ? { insetInlineStart: `${to}%` } : { insetInlineEnd: `${100 - from}%` }}>{length}</span>}
                  </span>
                </Link></li>
              )
            })}
          </ul>
          <p className="mt-3 flex items-center gap-2 text-sm text-muted"><span className="h-3.5 w-0.5 bg-gold/60" aria-hidden />{tx('Today: {date}', { date: date(`${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`, 'short') })}{all.length > MAX && <Link to="/admin/enquiries" className="ms-auto font-semibold text-navy hover:underline">{tx('{n} more in Enquiries', { n: all.length - MAX })}</Link>}</p>
        </div>
      ) : <Empty>{tx('No stay is requested for the next nine weeks.')}</Empty>}
    </Panel>
  )
}
