import { differenceInCalendarDays, format, parseISO, startOfToday } from 'date-fns'

export const today = startOfToday
export const toISO = (d: Date) => format(d, 'yyyy-MM-dd')
export const fromISO = (s: string) => parseISO(s)
export const nightsBetween = (a: string, b: string) => (a && b ? Math.max(0, differenceInCalendarDays(fromISO(b), fromISO(a))) : 0)
/** Accept only real, non-past ISO dates (they can arrive from the URL). */
export const cleanDate = (s: string | null) => (s && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(fromISO(s).getTime()) && s >= toISO(today()) ? s : '')
