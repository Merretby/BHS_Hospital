import { useState } from 'react'
import { addDays, addMonths, endOfMonth, getDay, startOfMonth } from 'date-fns'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useI18n } from '../i18n'
import { fromISO, toISO, today } from '../utils/dates'

interface Props { checkIn: string; checkOut: string; onChange: (checkIn: string, checkOut: string) => void; months: 1 | 2; single?: boolean; /** The page already says which day to choose next */ quiet?: boolean }

/** Monday-first range calendar. It never shows availability: BHS checks that on request. */
export function Calendar({ checkIn, checkOut, onChange, months, single, quiet }: Props) {
  const { c, month, weekdays, date } = useI18n()
  const [view, setView] = useState(() => startOfMonth(checkIn ? fromISO(checkIn) : today()))
  const [hover, setHover] = useState('')
  const now = toISO(today())
  const pickingOut = !single && !!checkIn && !checkOut
  const end = checkOut || (pickingOut && hover > checkIn ? hover : '')
  const pick = (iso: string) => (pickingOut && iso > checkIn ? onChange(checkIn, iso) : onChange(iso, ''))

  const grid = (first: Date) => {
    const days: string[] = []
    for (let d = first; d <= endOfMonth(first); d = addDays(d, 1)) days.push(toISO(d))
    return (
      <div key={toISO(first)} className="min-w-0 flex-1">
        <p className="mb-3 text-center font-semibold capitalize text-navy">{month(first)}</p>
        <div className="grid grid-cols-7 text-center text-xs text-muted" aria-hidden>{weekdays.map((w, i) => <span key={i} className="truncate py-1">{w}</span>)}</div>
        <div className="grid grid-cols-7">
          {days.map((iso, i) => {
            const edge = iso === checkIn || iso === end
            const inside = !!end && iso > checkIn && iso < end
            return (
              <button
                key={iso} type="button" disabled={iso < now} onClick={() => pick(iso)} onMouseEnter={() => setHover(iso)} onFocus={() => setHover(iso)}
                aria-pressed={edge} aria-label={date(iso, 'long')} style={i === 0 ? { gridColumnStart: ((getDay(first) + 6) % 7) + 1 } : undefined}
                className={`h-10 text-sm tabular-nums transition-colors disabled:text-muted/45 ${edge ? 'bg-navy font-semibold text-ivory' : inside ? 'bg-champagne-soft text-navy' : 'text-navy enabled:hover:bg-champagne-soft'} ${iso === now && !edge ? 'font-bold underline underline-offset-4' : ''}`}
              >{Number(iso.slice(8))}</button>
            )
          })}
        </div>
      </div>
    )
  }

  const nav = 'absolute -top-2 grid size-10 place-items-center text-navy hover:bg-champagne-soft disabled:opacity-25'
  return (
    <div className="relative">
      <button type="button" className={`${nav} start-0`} disabled={view <= startOfMonth(today())} onClick={() => setView(addMonths(view, -1))} aria-label={c.dates.prev}><ChevronLeft className="size-5 rtl:-scale-x-100" /></button>
      <button type="button" className={`${nav} end-0`} onClick={() => setView(addMonths(view, 1))} aria-label={c.dates.next}><ChevronRight className="size-5 rtl:-scale-x-100" /></button>
      <div className="flex gap-8">{Array.from({ length: months }, (_, i) => grid(addMonths(view, i)))}</div>
      {!quiet && <p className="mt-4 text-center text-sm text-muted" aria-live="polite">{pickingOut ? c.dates.pickOut : c.dates.pickIn}</p>}
    </div>
  )
}
