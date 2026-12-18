import { useMemo, useState } from 'react'
import { addDays, addMonths, endOfMonth, getDay, isBefore, startOfMonth } from 'date-fns'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useI18n } from '../../i18n'
import { fromISO, toISO, today } from '../../utils/dates'

interface Props {
  checkIn: string
  checkOut: string
  onChange: (checkIn: string, checkOut: string) => void
  /** returns true if the night starting on this date cannot be booked */
  isBlocked?: (iso: string) => boolean
  months?: 1 | 2
}

/**
 * Accessible range calendar (Monday-first). Built in-house so it follows the
 * active locale and mirrors correctly in RTL.
 */
export function DateRangeCalendar({ checkIn, checkOut, onChange, isBlocked, months = 2 }: Props) {
  const { t, monthName, weekdays, num, date } = useI18n()
  const [view, setView] = useState(() => startOfMonth(checkIn ? fromISO(checkIn) : today()))
  const [hover, setHover] = useState<string | null>(null)
  const minMonth = startOfMonth(today())
  const todayIso = toISO(today())
  const wd = useMemo(() => weekdays(), [weekdays])

  const selectingOut = !!checkIn && !checkOut
  // while choosing check-out, the stay cannot run past the first unavailable night
  const limit = useMemo(() => {
    if (!selectingOut || !isBlocked) return null
    let d = fromISO(checkIn)
    for (let i = 0; i < 400; i++, d = addDays(d, 1)) if (isBlocked(toISO(d))) return toISO(d)
    return null
  }, [selectingOut, isBlocked, checkIn])

  const pick = (iso: string) => {
    if (!selectingOut || iso <= checkIn) onChange(iso, '')
    else onChange(checkIn, iso)
  }

  const end = checkOut || (checkIn && hover && hover > checkIn ? hover : '')

  const renderMonth = (m: Date) => {
    const first = startOfMonth(m)
    const lead = (getDay(first) + 6) % 7
    const days: (string | null)[] = Array(lead).fill(null)
    for (let d = first; !isBefore(endOfMonth(m), d); d = addDays(d, 1)) days.push(toISO(d))
    return (
      <div key={toISO(first)} className="min-w-0 flex-1">
        <div className="mb-3 text-center text-[15px] font-semibold capitalize text-ink">{monthName(first)}</div>
        <div className="grid grid-cols-7 text-center text-xs font-semibold text-muted">
          {wd.map((w, i) => <div key={i} className="py-1.5" aria-hidden>{w}</div>)}
        </div>
        <div className="grid grid-cols-7" role="grid">
          {days.map((iso, i) => {
            if (!iso) return <div key={`e${i}`} />
            const past = iso < todayIso
            // checkout day may be "blocked" as a night: it's still a valid departure
            const blocked = !!isBlocked?.(iso)
            const asCheckout = selectingOut && iso > checkIn
            const disabled = past || (asCheckout ? limit !== null && iso > limit : blocked)
            const isStart = iso === checkIn
            const isEnd = iso === end
            const inRange = checkIn && end && iso > checkIn && iso < end
            return (
              <div key={iso} className={`relative py-0.5 ${inRange ? 'bg-brand-50' : ''} ${isStart && end ? 'bg-gradient-to-r from-transparent from-50% to-brand-50 to-50% rtl:bg-gradient-to-l' : ''} ${isEnd && checkIn ? 'bg-gradient-to-l from-transparent from-50% to-brand-50 to-50% rtl:bg-gradient-to-r' : ''}`}>
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => pick(iso)}
                  onMouseEnter={() => setHover(iso)}
                  onFocus={() => setHover(iso)}
                  aria-pressed={isStart || isEnd}
                  aria-label={`${date(iso, 'long')}${blocked ? ` — ${t('calendar.unavailable')}` : ''}`}
                  className={`mx-auto grid size-10 place-items-center rounded-full text-sm tabular-nums transition
                    ${isStart || isEnd ? 'bg-brand-600 font-semibold text-white' : ''}
                    ${!isStart && !isEnd && !disabled ? 'hover:bg-brand-100 text-ink' : ''}
                    ${disabled ? 'cursor-not-allowed text-muted/50' : ''}
                    ${blocked && !past && !(asCheckout && iso === limit) ? 'line-through decoration-muted/60' : ''}
                    ${iso === todayIso && !isStart && !isEnd ? 'font-bold text-brand-700' : ''}`}
                >
                  {num(Number(iso.slice(8)))}
                </button>
              </div>
            )
          })}
        </div>
      </div>
    )
  }

  const canPrev = isBefore(minMonth, view)
  return (
    <div className="select-none">
      <div className="relative">
        <button type="button" onClick={() => setView(addMonths(view, -1))} disabled={!canPrev} aria-label={t('calendar.prev')} className="absolute start-0 top-0 rounded-full p-1.5 text-ink-soft hover:bg-mist disabled:opacity-30">
          <ChevronLeft className="size-5 rtl:-scale-x-100" />
        </button>
        <button type="button" onClick={() => setView(addMonths(view, 1))} aria-label={t('calendar.next')} className="absolute end-0 top-0 rounded-full p-1.5 text-ink-soft hover:bg-mist">
          <ChevronRight className="size-5 rtl:-scale-x-100" />
        </button>
        <div className="flex gap-8">{Array.from({ length: months }, (_, i) => renderMonth(addMonths(view, i)))}</div>
      </div>
      <p className="mt-3 text-center text-xs text-muted">{checkIn && !checkOut ? t('calendar.selectCheckOut') : t('calendar.selectCheckIn')}</p>
    </div>
  )
}
