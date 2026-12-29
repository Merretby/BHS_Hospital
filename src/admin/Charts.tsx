import { useState } from 'react'
import { Link } from 'react-router-dom'
import { addDays, addMonths, differenceInCalendarDays, getDaysInMonth, startOfMonth, startOfWeek, subDays } from 'date-fns'
import { ArrowRight, CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react'
import type { PropertyData } from '../cms/model'
import { getDoc } from '../cms/store'
import { useI18n } from '../i18n'
import { fromISO, toISO } from '../utils/dates'
import { STATUSES, type GuestRequest } from '../utils/requests'
import { propertyOf } from './Enquiries'
import { RequestStatusDot, STATUS_ICONS, STATUS_NAMES } from './enquiry'
import { count, locale, tx } from './i18n'
import { Thumb } from './photos'
import { abtn, Avatar, Empty, IconBtn, Panel } from './ui'

/** Everything here is counted from the requests of this browser. Nothing is estimated. */
type Props = { requests: GuestRequest[] }
export const photoOf = (r: GuestRequest) => { const d = getDoc<PropertyData>(`property:${r.data.property}`)?.value.data; return d?.hero || d?.photos[0]?.id || '' }
const name = (r: GuestRequest) => r.data.fullName || r.reference
const tip = 'pointer-events-none absolute bottom-full start-1/2 z-10 mb-1.5 -translate-x-1/2 whitespace-nowrap rounded-md bg-navy px-2 py-1 text-xs font-semibold text-white opacity-0 transition-opacity group-hover:opacity-100 rtl:translate-x-1/2'

const DAYS = 14
export function Received({ requests }: Props) {
  const { date } = useI18n()
  const now = new Date()
  const days = Array.from({ length: DAYS }, (_, i) => toISO(subDays(now, DAYS - 1 - i)))
  const rows = days.map((d) => ({ d, n: requests.filter((r) => toISO(new Date(r.receivedAt)) === d).length }))
  const total = rows.reduce((n, r) => n + r.n, 0)
  const top = Math.max(2, ...rows.map((r) => r.n))
  const step = Math.ceil(top / 4)
  const max = Math.ceil(top / step) * step
  const x = (i: number) => ((i + 0.5) / DAYS) * 100
  const y = (n: number) => 100 - (n / max) * 100
  // Level tangents at each day: the line is smooth but never goes above or below a real value
  const line = rows.reduce((p, r, i) => { if (!i) return `M${x(0)},${y(r.n)}`; const mid = (x(i - 1) + x(i)) / 2; return `${p}C${mid},${y(rows[i - 1].n)} ${mid},${y(r.n)} ${x(i)},${y(r.n)}` }, '')
  return (
    <Panel title="Enquiries received" note="The last 14 days" className="flex flex-col [&>div]:flex [&>div]:flex-1 [&>div]:flex-col" action={<span className="text-[1.6rem] font-semibold leading-none tabular-nums text-navy">{total}</span>}>
      <div className="flex min-h-48 flex-1 gap-2 pt-3">
        <div className="relative w-4 text-xs tabular-nums text-muted" aria-hidden>{Array.from({ length: max / step + 1 }, (_, i) => <span key={i} className="absolute end-0 -translate-y-1/2" style={{ top: `${y(i * step)}%` }}>{i * step}</span>)}</div>
        <div className="relative flex-1">
          {Array.from({ length: max / step + 1 }, (_, i) => <span key={i} className="absolute inset-x-0 h-px bg-line" style={{ top: `${y(i * step)}%` }} aria-hidden />)}
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible rtl:-scale-x-100" aria-hidden>
            <path d={`${line}L${x(DAYS - 1)},100L${x(0)},100Z`} className="fill-action/10" />
            <path d={line} fill="none" className="stroke-action" strokeWidth={2} strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          </svg>
          <ul className="absolute inset-0 flex">{rows.map((r, i) => (
            <li key={r.d} className="group relative flex-1">
              <span className="sr-only">{date(r.d, 'short')}: {r.n}</span>
              <span className="absolute inset-y-0 start-1/2 w-px bg-action/40 opacity-0 transition-opacity group-hover:opacity-100" aria-hidden />
              <span className={`absolute start-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-action transition-opacity rtl:translate-x-1/2 ${i === DAYS - 1 ? '' : 'opacity-0 group-hover:opacity-100'}`} style={{ top: `${y(r.n)}%` }} aria-hidden>
                <span className={`${tip} ${i < 2 ? 'start-0! translate-x-0! ' : i > DAYS - 3 ? 'end-0! start-auto! translate-x-0! ' : ''}`}>{date(r.d, 'short')}: {r.n}</span>
              </span>
            </li>
          ))}</ul>
        </div>
      </div>
      <div className="mt-2 flex ps-6 text-xs text-muted" aria-hidden>{rows.map((r, i) => <span key={r.d} className="relative h-4 flex-1">{(DAYS - 1 - i) % 4 === 0 && <span className={`absolute whitespace-nowrap ${i === DAYS - 1 ? 'end-0' : 'start-1/2 -translate-x-1/2 rtl:translate-x-1/2'}`}>{date(r.d, 'short')}</span>}</span>)}</div>
    </Panel>
  )
}

export function ByStatus({ requests }: Props) {
  return (
    <Panel title="Enquiries by status" flush action={<Link to="/admin/enquiries" className="text-sm font-semibold text-navy hover:underline">{tx('{n} in total', { n: requests.length })}</Link>}>
      <ul className="space-y-1.5 px-3 pb-4">{STATUSES.map((s) => {
        const Icon = STATUS_ICONS[s]
        const n = requests.filter((r) => r.status === s).length
        return <li key={s}><Link to={`/admin/enquiries?status=${s}`} className="flex min-h-10 items-center gap-3 rounded-lg bg-ivory px-3 text-[0.925rem] text-navy transition-colors hover:bg-champagne-soft"><Icon className="size-[1.1rem] shrink-0 text-gold" strokeWidth={1.75} aria-hidden /><span className="min-w-0 flex-1 truncate">{tx(STATUS_NAMES[s])}</span><span className={`text-lg font-semibold tabular-nums ${n ? '' : 'text-muted'}`}>{n}</span></Link></li>
      })}</ul>
    </Panel>
  )
}

const coming = (requests: GuestRequest[]) => requests.filter((r) => r.status !== 'cancelled' && r.data.checkIn >= toISO(new Date())).sort((a, b) => a.data.checkIn.localeCompare(b.data.checkIn))

/** The closest arrival, with its status: until BHS confirms it, it is a request. */
export function NextArrival({ requests }: Props) {
  const { date } = useI18n()
  const r = coming(requests)[0]
  if (!r) return null
  const nights = r.data.checkOut ? differenceInCalendarDays(fromISO(r.data.checkOut), fromISO(r.data.checkIn)) : 0
  return (
    <Link to={`/admin/enquiries/${r.reference}`} className="group grid overflow-hidden rounded-xl border border-line bg-champagne-soft transition-colors hover:border-gold sm:grid-cols-[minmax(0,1fr)_minmax(0,1.7fr)]">
      <Thumb id={photoOf(r) || 'brussels-cinquantenaire'} className="h-36 w-full sm:h-full sm:max-h-52" />
      <span className="flex min-w-0 flex-col justify-between gap-5 p-5 sm:px-7">
        <span className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2"><span className="min-w-0"><span className="block text-sm">{tx('Next arrival')}</span><span dir="auto" className="block truncate text-[1.45rem] font-semibold leading-snug text-navy group-hover:underline rtl:text-right"><bdi>{name(r)}</bdi></span><span className="block truncate text-sm">{propertyOf(r)}</span></span><RequestStatusDot status={r.status} /></span>
        <span className="flex items-end gap-3 sm:gap-5">
          <span className="shrink-0"><span className="block text-sm">{tx('Check-in')}</span><span className="font-semibold text-navy">{date(r.data.checkIn)}</span></span>
          <span className="mb-1 min-w-0 flex-1 text-center text-xs"><span className="block truncate pb-1.5">{nights ? count('night', nights) : ''}</span><span className="flex items-center" aria-hidden><span className="size-2 rounded-full bg-action" /><span className="flex-1 border-t-2 border-dashed border-action/60" /><span className="size-2 rounded-full bg-action" /></span></span>
          <span className="shrink-0"><span className="block text-sm">{tx('Check-out')}</span><span className="font-semibold text-navy">{r.data.checkOut ? date(r.data.checkOut) : tx('Open departure')}</span></span>
        </span>
      </span>
    </Link>
  )
}

export function Answered({ requests }: Props) {
  const all = requests.length
  const waiting = requests.filter((r) => r.status === 'new').length
  const done = all - waiting
  const round = 2 * Math.PI * 42
  return (
    <Panel title="Enquiries handled">
      <div className="flex items-center gap-5">
        <svg viewBox="0 0 100 100" className="size-28 shrink-0 -rotate-90" aria-hidden>
          <circle cx="50" cy="50" r="42" fill="none" strokeWidth="13" className="stroke-track" />
          {done > 0 && <circle cx="50" cy="50" r="42" fill="none" strokeWidth="13" className="stroke-action" strokeDasharray={`${(done / all) * round} ${round}`} />}
        </svg>
        <div className="min-w-0"><p className="text-[1.6rem] font-semibold leading-tight tabular-nums text-navy">{tx('{a} of {b}', { a: done, b: all })}</p><p className="text-sm">{waiting ? count('newEnquiry', waiting) : tx('Nothing is waiting for you.')}</p>{waiting > 0 && <Link to="/admin/enquiries?status=new" className={abtn('primary', 'mt-3')}>{tx('Answer them')}</Link>}</div>
      </div>
    </Panel>
  )
}

const WEEKS = 9
export function GuestsByWeek({ requests }: Props) {
  const { date } = useI18n()
  const start = startOfWeek(new Date(), { weekStartsOn: 1 })
  const month = new Intl.DateTimeFormat(locale(), { month: 'short' })
  const rows = Array.from({ length: WEEKS }, (_, i) => {
    const [from, to] = [toISO(addDays(start, i * 7)), toISO(addDays(start, i * 7 + 7))]
    return { from, n: requests.filter((r) => r.status !== 'cancelled' && r.data.checkIn && r.data.checkIn < to && (!r.data.checkOut || r.data.checkOut > from)).reduce((n, r) => n + r.data.adults + r.data.children, 0) }
  })
  const max = Math.max(1, ...rows.map((r) => r.n))
  return (
    <Panel title="Guests by week" note="Guests in the requested stays, without the cancelled ones." className="flex flex-col [&>div]:flex-1">
      <ul className="flex h-full min-h-44 gap-2">{rows.map((r, i) => {
        const d = fromISO(r.from)
        // A month is named at its first full week, so two names never touch
        const same = fromISO(rows[i ? i - 1 : 1].from).getMonth() === d.getMonth()
        const named = i ? !same : same
        return (
          <li key={r.from} className="group relative flex min-w-0 flex-1 flex-col items-center gap-1.5 text-xs">
            <span className="sr-only">{tx('Week of {date}', { date: date(r.from, 'short') })}: {r.n}</span>
            <span className="font-semibold tabular-nums text-navy" aria-hidden>{r.n}</span>
            <span className="relative w-full max-w-3 flex-1 sm:max-w-4 overflow-hidden rounded-full bg-track" aria-hidden><span className="absolute inset-x-0 bottom-0 rounded-full bg-action" style={{ height: `${(r.n / max) * 100}%` }} /></span>
            <span className="text-center leading-tight text-muted" aria-hidden><span className="block tabular-nums">{d.getDate()}</span><span className="block h-4 whitespace-nowrap">{named && month.format(d)}</span></span>
          </li>
        )
      })}</ul>
    </Panel>
  )
}

/** Month view of the requested arrivals. A marked day filters the list below it. */
export function Arrivals({ requests }: Props) {
  const { date, weekdays, month: label } = useI18n()
  const [month, setMonth] = useState(() => startOfMonth(new Date()))
  const [day, setDay] = useState('')
  const open = coming(requests)
  const today = toISO(new Date())
  const blank = (month.getDay() + 6) % 7
  const shown = day ? open.filter((r) => r.data.checkIn === day) : open.slice(0, 4)
  const go = (n: number) => { setMonth(addMonths(month, n)); setDay('') }
  return (
    <Panel flush>
      <div className="px-4 pt-1">
        <div className="flex items-center justify-between"><IconBtn label="Previous month" onClick={() => go(-1)}><ChevronLeft className="size-5 rtl:-scale-x-100" strokeWidth={1.75} /></IconBtn><h2 className="text-[1.05rem] first-letter:uppercase" aria-live="polite">{label(month)}</h2><IconBtn label="Next month" onClick={() => go(1)}><ChevronRight className="size-5" strokeWidth={1.75} /></IconBtn></div>
        <div className="mt-2 grid grid-cols-7 place-items-center gap-y-1 text-sm tabular-nums">
          {weekdays.map((w, i) => <span key={i} className="pb-1 text-xs font-semibold text-navy" aria-hidden>{w}</span>)}
          {Array.from({ length: blank }, (_, i) => <span key={`b${i}`} />)}
          {Array.from({ length: getDaysInMonth(month) }, (_, i) => {
            const iso = toISO(addDays(month, i))
            const n = open.filter((r) => r.data.checkIn === iso).length
            const base = 'grid size-9 place-items-center rounded-full'
            const ring = iso === today ? 'ring-1 ring-inset ring-action' : ''
            return n ? <button key={iso} type="button" aria-pressed={day === iso} aria-label={tx('Arrivals on {date}: {n}', { date: date(iso, 'short'), n })} onClick={() => setDay(day === iso ? '' : iso)} className={`${base} ${ring} font-semibold transition-colors ${day === iso ? 'bg-navy text-white' : 'bg-action text-white hover:bg-action-soft'}`}>{i + 1}</button>
              : <span key={iso} aria-current={iso === today ? 'date' : undefined} className={`${base} ${ring} ${iso < today ? 'text-muted' : 'text-navy'}`}>{i + 1}</span>
          })}
        </div>
      </div>
      <div className="mt-4 border-t border-line px-4 pb-3 pt-3">
        <div className="flex min-h-10 items-center justify-between gap-3"><h2 className="text-[1.1rem]">{day ? tx('Arrivals on {date}', { date: date(day, 'short') }) : tx('Upcoming arrivals')}</h2>{day && <button type="button" className="min-h-10 text-sm font-semibold text-navy hover:underline" onClick={() => setDay('')}>{tx('Show all')}</button>}</div>
        {shown.length ? <ul className="-mx-2">{shown.map((r) => (
          <li key={r.reference}><Link to={`/admin/enquiries/${r.reference}`} className="flex items-center gap-3 rounded-lg p-2 transition-colors hover:bg-ivory">
            {photoOf(r) ? <Thumb id={photoOf(r)} className="size-14 shrink-0 rounded-lg" /> : <Avatar name={r.data.fullName} className="size-14! rounded-lg!" />}
            <span className="min-w-0 leading-snug"><span dir="auto" className="block truncate text-[0.95rem] font-semibold text-navy rtl:text-right"><bdi>{name(r)}</bdi></span><span className="mb-1 mt-0.5 flex items-center gap-1.5 text-sm text-muted"><CalendarDays className="size-3.5" strokeWidth={1.75} aria-hidden />{date(r.data.checkIn, 'short')}</span><RequestStatusDot status={r.status} /></span>
          </Link></li>
        ))}</ul> : <Empty>{tx('No arrival is requested.')}</Empty>}
        {!day && open.length > 4 && <Link to="/admin/enquiries" className="inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-navy hover:underline">{tx('All enquiries')}<ArrowRight className="size-4" strokeWidth={1.75} aria-hidden /></Link>}
      </div>
    </Panel>
  )
}
