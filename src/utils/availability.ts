import type { Booking, Property } from '../types'
import { stayNights } from './dates'

/** Deterministic pseudo-random hash, so DEMO availability is stable between visits. */
function hash(s: string) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return (h >>> 0) % 1000
}

/** Simulated availability: ~1 night in 9 is "already taken" in the sample calendar. */
export function isNightBlockedSample(p: Property, iso: string) {
  return hash(`${p.id}:${iso}`) < 110
}

export function isNightBooked(p: Property, iso: string, bookings: Booking[]) {
  return bookings.some((b) => b.propertyId === p.id && b.status === 'confirmed' && iso >= b.checkIn && iso < b.checkOut)
}

export function isNightUnavailable(p: Property, iso: string, bookings: Booking[]) {
  return isNightBlockedSample(p, iso) || isNightBooked(p, iso, bookings)
}

export function isAvailable(p: Property, checkIn: string, checkOut: string, bookings: Booking[]) {
  const nights = stayNights(checkIn, checkOut)
  if (nights.length === 0) return true
  return nights.every((n) => !isNightUnavailable(p, n, bookings))
}
