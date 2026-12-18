import { addDays, differenceInCalendarDays, format, isValid, parseISO, startOfDay } from 'date-fns'

export const toISO = (d: Date) => format(d, 'yyyy-MM-dd')
export const fromISO = (s: string) => parseISO(s)
export const isISODate = (s: string | null | undefined): s is string => !!s && /^\d{4}-\d{2}-\d{2}$/.test(s) && isValid(parseISO(s))
export const today = () => startOfDay(new Date())
export const todayISO = () => toISO(today())

export const nightsBetween = (checkIn: string, checkOut: string) => {
  if (!isISODate(checkIn) || !isISODate(checkOut)) return 0
  return Math.max(0, differenceInCalendarDays(parseISO(checkOut), parseISO(checkIn)))
}

/** Every night (as ISO date) of a stay: checkIn ... checkOut - 1 */
export const stayNights = (checkIn: string, checkOut: string) => {
  const n = nightsBetween(checkIn, checkOut)
  const start = parseISO(checkIn)
  return Array.from({ length: n }, (_, i) => toISO(addDays(start, i)))
}

export const defaultStay = () => ({ checkIn: toISO(addDays(today(), 14)), checkOut: toISO(addDays(today(), 18)) })
