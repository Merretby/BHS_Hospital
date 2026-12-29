import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { addDays, addMonths, differenceInCalendarDays, getDaysInMonth, startOfMonth, startOfWeek } from 'date-fns'
import { ArrowRight, CalendarDays, ChevronLeft, ChevronRight, type LucideIcon } from 'lucide-react'
import { useI18n } from '../i18n'
import { fromISO, toISO } from '../utils/dates'
import { count, locale, tx } from './i18n'
import { Empty, IconBtn, Panel } from './ui'

/** Dashboard pieces shared by the admin and the partner portal. They only draw: each side counts its own records. */
const tip = 'pointer-events-none absolute bottom-full start-1/2 z-10 mb-1.5 -translate-x-1/2 whitespace-nowrap rounded-md bg-navy px-2 py-1 text-xs font-semibold text-white opacity-0 transition-opacity group-hover:opacity-100 rtl:translate-x-1/2'
export const More = ({ to, label, full = label }: { to: string; label: string; full?: string }) => <Link to={to} aria-label={tx(full)} className="inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-navy hover:underline">{tx(label)}<ArrowRight className="size-4 rtl:-scale-x-100" strokeWidth={1.75} aria-hidden /></Link>

/** One value a day. `mark` is the day that keeps its dot, usually today. */
export function LinePanel({ title, note, value, rows, mark }: { title: string; note: string; value: number; rows: { d: string; n: number }[]; mark: number }) {
  const { date } = useI18n()
  const last = rows.length - 1
  const top = Math.max(2, ...rows.map((r) => r.n))
  const step = Math.ceil(top / 4)
  const max = Math.ceil(top / step) * step
  const x = (i: number) => ((i + 0.5) / rows.length) * 100
  const y = (n: number) => 100 - (n / max) * 100
  // Level tangents at each day: the line is smooth but never goes above or below a real value
  const line = rows.reduce((p, r, i) => { if (!i) return `M${x(0)},${y(r.n)}`; const mid = (x(i - 1) + x(i)) / 2; return `${p}C${mid},${y(rows[i - 1].n)} ${mid},${y(r.n)} ${x(i)},${y(r.n)}` }, '')
  return (
    <Panel title={title} note={note} className="flex flex-col [&>div]:flex [&>div]:flex-1 [&>div]:flex-col" action={<span className="text-[1.6rem] font-semibold leading-none tabular-nums text-navy">{value}</span>}>
      <div className="flex min-h-48 flex-1 gap-2 pt-3">
        <div className="relative w-4 text-xs tabular-nums text-muted" aria-hidden>{Array.from({ length: max / step + 1 }, (_, i) => <span key={i} className="absolute end-0 -translate-y-1/2" style={{ top: `${y(i * step)}%` }}>{i * step}</span>)}</div>
        <div className="relative flex-1">
          {Array.from({ length: max / step + 1 }, (_, i) => <span key={i} className="absolute inset-x-0 h-px bg-line" style={{ top: `${y(i * step)}%` }} aria-hidden />)}
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible rtl:-scale-x-100" aria-hidden>
            <path d={`${line}L${x(last)},100L${x(0)},100Z`} className="fill-action/10" />
            <path d={line} fill="none" className="stroke-action" strokeWidth={2} strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          </svg>
          <ul className="absolute inset-0 flex">{rows.map((r, i) => (
            <li key={r.d} className="group relative flex-1">
              <span className="sr-only">{date(r.d, 'short')}: {r.n}</span>
              <span className="absolute inset-y-0 start-1/2 w-px bg-action/40 opacity-0 transition-opacity group-hover:opacity-100" aria-hidden />
              <span className={`absolute start-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-action transition-opacity rtl:translate-x-1/2 ${i === mark ? '' : 'opacity-0 group-hover:opacity-100'}`} style={{ top: `${y(r.n)}%` }} aria-hidden>
                <span className={`${tip} ${i < 2 ? 'start-0! translate-x-0! ' : i > last - 2 ? 'end-0! start-auto! translate-x-0! ' : ''}`}>{date(r.d, 'short')}: {r.n}</span>
              </span>
            </li>
          ))}</ul>
        </div>
      </div>
      <div className="mt-2 flex ps-6 text-xs text-muted" aria-hidden>{rows.map((r, i) => <span key={r.d} className="relative h-4 flex-1">{Math.abs(mark - i) % 4 === 0 && <span className={`absolute whitespace-nowrap ${i === last ? 'end-0' : i ? 'start-1/2 -translate-x-1/2 rtl:translate-x-1/2' : 'start-0'}`}>{date(r.d, 'short')}</span>}</span>)}</div>
    </Panel>
  )
}

export function CountPanel({ title, action, rows }: { title: string; action?: ReactNode; rows: { key: string; to: string; icon: LucideIcon; label: string; n: number }[] }) {
  return (
    <Panel title={title} flush action={action}>
      <ul className="space-y-1.5 px-3 pb-4">{rows.map(({ icon: Icon, ...r }) => <li key={r.key}><Link to={r.to} className="flex min-h-10 items-center gap-3 rounded-lg bg-ivory px-3 text-[0.925rem] text-navy transition-colors hover:bg-champagne-soft"><Icon className="size-[1.1rem] shrink-0 text-gold" strokeWidth={1.75} aria-hidden /><span className="min-w-0 flex-1 py-1 leading-snug">{tx(r.label)}</span><span className={`text-lg font-semibold tabular-nums ${r.n ? '' : 'text-muted'}`}>{r.n}</span></Link></li>)}</ul>
    </Panel>
  )
}

/** The closest arrival, with its status. */
export function ArrivalCard({ to, photo, name, place, tag, checkIn, checkOut }: { to: string; photo: ReactNode; name: string; place: string; tag: ReactNode; checkIn: string; checkOut?: string }) {
  const { date } = useI18n()
  const nights = checkOut ? differenceInCalendarDays(fromISO(checkOut), fromISO(checkIn)) : 0
  return (
    <Link to={to} className="group grid overflow-hidden rounded-xl border border-line bg-champagne-soft transition-colors hover:border-gold sm:grid-cols-[minmax(0,1fr)_minmax(0,1.7fr)]">
      {photo}
      <span className="flex min-w-0 flex-col justify-between gap-5 p-5 sm:px-7">
        <span className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2"><span className="min-w-0"><span className="block text-sm">{tx('Next arrival')}</span><span dir="auto" className="block truncate text-[1.45rem] font-semibold leading-snug text-navy group-hover:underline rtl:text-right"><bdi>{name}</bdi></span><span className="block truncate text-sm">{place}</span></span>{tag}</span>
        <span className="flex items-end gap-3 sm:gap-5">
          <span className="shrink-0"><span className="block text-sm">{tx('Check-in')}</span><span className="font-semibold text-navy">{date(checkIn)}</span></span>
          <span className="mb-1 min-w-0 flex-1 text-center text-xs"><span className="block truncate pb-1.5">{nights ? count('night', nights) : ''}</span><span className="flex items-center" aria-hidden><span className="size-2 rounded-full bg-action" /><span className="flex-1 border-t-2 border-dashed border-action/60" /><span className="size-2 rounded-full bg-action" /></span></span>
          <span className="shrink-0"><span className="block text-sm">{tx('Check-out')}</span><span className="font-semibold text-navy">{checkOut ? date(checkOut) : tx('Open departure')}</span></span>
        </span>
      </span>
    </Link>
  )
}

export function DonutPanel({ title, done, all, text, action }: { title: string; done: number; all: number; text: string; action?: ReactNode }) {
  const round = 2 * Math.PI * 42
  return (
    <Panel title={title}>
      <div className="flex items-center gap-5">
        <svg viewBox="0 0 100 100" className="size-28 shrink-0 -rotate-90" aria-hidden>
          <circle cx="50" cy="50" r="42" fill="none" strokeWidth="13" className="stroke-track" />
          {done > 0 && <circle cx="50" cy="50" r="42" fill="none" strokeWidth="13" className="stroke-action" strokeDasharray={`${(done / all) * round} ${round}`} />}
        </svg>
        <div className="min-w-0"><p className="text-[1.6rem] font-semibold leading-tight tabular-nums text-navy">{tx('{a} of {b}', { a: done, b: all })}</p><p className="text-sm">{tx(text)}</p>{action}</div>
      </div>
    </Panel>
  )
}

const WEEKS = 9
/** `total` counts one week, from its Monday to the next one (not included). */
export function WeeksPanel({ title, note, total }: { title: string; note: string; total: (from: string, to: string) => number }) {
  const { date } = useI18n()
  const start = startOfWeek(new Date(), { weekStartsOn: 1 })
  const month = new Intl.DateTimeFormat(locale(), { month: 'short' })
  const rows = Array.from({ length: WEEKS }, (_, i) => { const from = toISO(addDays(start, i * 7)); return { from, n: total(from, toISO(addDays(start, i * 7 + 7))) } })
  const max = Math.max(1, ...rows.map((r) => r.n))
  return (
    <Panel title={title} note={note} className="flex flex-col [&>div]:flex-1">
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

export interface Arrival { id: string; to: string; date: string; name: string; photo: ReactNode; tag: ReactNode }
/** Month view of the arrivals to come, already sorted. A marked day filters the list below it. */
export function ArrivalsPanel({ list, empty, more }: { list: Arrival[]; empty: string; more: ReactNode }) {
  const { date, weekdays, month: label } = useI18n()
  const [month, setMonth] = useState(() => startOfMonth(new Date()))
  const [day, setDay] = useState('')
  const today = toISO(new Date())
  const blank = (month.getDay() + 6) % 7
  const shown = day ? list.filter((r) => r.date === day) : list.slice(0, 4)
  const go = (n: number) => { setMonth(addMonths(month, n)); setDay('') }
  return (
    <Panel flush>
      <div className="px-4 pt-1">
        <div className="flex items-center justify-between"><IconBtn label="Previous month" onClick={() => go(-1)}><ChevronLeft className="size-5 rtl:-scale-x-100" strokeWidth={1.75} /></IconBtn><h2 className="text-[1.05rem] first-letter:uppercase" aria-live="polite">{label(month)}</h2><IconBtn label="Next month" onClick={() => go(1)}><ChevronRight className="size-5 rtl:-scale-x-100" strokeWidth={1.75} /></IconBtn></div>
        <div className="mt-2 grid grid-cols-7 place-items-center gap-y-1 text-sm tabular-nums">
          {weekdays.map((w, i) => <span key={i} className="pb-1 text-xs font-semibold text-navy" aria-hidden>{w}</span>)}
          {Array.from({ length: blank }, (_, i) => <span key={`b${i}`} />)}
          {Array.from({ length: getDaysInMonth(month) }, (_, i) => {
            const iso = toISO(addDays(month, i))
            const n = list.filter((r) => r.date === iso).length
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
          <li key={r.id}><Link to={r.to} className="flex items-center gap-3 rounded-lg p-2 transition-colors hover:bg-ivory">
            {r.photo}
            <span className="min-w-0 leading-snug"><span dir="auto" className="block truncate text-[0.95rem] font-semibold text-navy rtl:text-right"><bdi>{r.name}</bdi></span><span className="mb-1 mt-0.5 flex items-center gap-1.5 text-sm text-muted"><CalendarDays className="size-3.5" strokeWidth={1.75} aria-hidden />{date(r.date, 'short')}</span>{r.tag}</span>
          </Link></li>
        ))}</ul> : <Empty>{tx(empty)}</Empty>}
        {!day && list.length > 4 && more}
      </div>
    </Panel>
  )
}

export interface ToDo { to: string; title: string; note: string; icon: LucideIcon }
export const ToDoPanel = ({ title, list, empty }: { title: string; list: ToDo[]; empty: string }) => (
  <Panel title={title} flush className="max-md:-order-1">
    {list.length ? <ul>{list.map((t) => <li key={t.to + t.title}><Link to={t.to} className="group flex items-start gap-3 border-t border-line px-5 py-3 transition-colors hover:bg-ivory/70 focus-visible:-outline-offset-2"><t.icon className="mt-0.5 size-[1.15rem] shrink-0 text-gold" strokeWidth={1.5} aria-hidden /><span className="min-w-0 flex-1 leading-snug"><span className="block text-[0.95rem] font-semibold text-navy">{tx(t.title)}</span><span className="block text-sm text-muted"><bdi>{tx(t.note)}</bdi></span></span><ArrowRight className="mt-1 size-4 shrink-0 text-muted transition-colors group-hover:text-navy rtl:-scale-x-100" strokeWidth={1.5} aria-hidden /></Link></li>)}</ul> : <Empty>{tx(empty)}</Empty>}
  </Panel>
)
export const ActionsPanel = ({ list }: { list: { to: string; label: string; icon: LucideIcon }[] }) => <Panel title="Quick actions"><ul className="grid grid-cols-2 gap-2">{list.map(({ to, label, icon: Icon }) => <li key={to}><Link to={to} className="flex h-full min-h-20 flex-col justify-between gap-2 rounded-lg bg-ivory p-3 text-sm font-semibold leading-snug text-navy transition-colors hover:bg-champagne-soft"><Icon className="size-[1.15rem] text-gold" strokeWidth={1.5} aria-hidden />{tx(label)}</Link></li>)}</ul></Panel>
