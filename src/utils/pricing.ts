import type { PriceBreakdown, Property } from '../types'
import { nightsBetween } from './dates'

/**
 * SAMPLE pricing rules for the demo — not real BHS tariffs.
 * - Extended-stay discount: 10% from 7 nights, 20% from 28 nights.
 * - Cleaning fee: €45 (studio) / €65 / €90 (3+ bedrooms).
 * - City tax: illustrative €4.50 per apartment per night.
 * - Service fee: 4% of the discounted accommodation price.
 */
export const DISCOUNTS = [
  { minNights: 28, rate: 0.2 },
  { minNights: 7, rate: 0.1 },
]

export function computePrice(p: Property, checkIn: string, checkOut: string): PriceBreakdown {
  const nights = nightsBetween(checkIn, checkOut)
  const accommodation = p.price * nights
  const discountRate = DISCOUNTS.find((d) => nights >= d.minNights)?.rate ?? 0
  const discount = Math.round(accommodation * discountRate)
  const cleaning = nights === 0 ? 0 : p.bedrooms === 0 ? 45 : p.bedrooms >= 3 ? 90 : 65
  const cityTax = Math.round(nights * 4.5 * 100) / 100
  const serviceFee = Math.round((accommodation - discount) * 0.04 * 100) / 100
  const taxesAndFees = Math.round((cleaning + cityTax + serviceFee) * 100) / 100
  const total = Math.round((accommodation - discount + taxesAndFees) * 100) / 100
  return { nights, nightly: p.price, accommodation, discount, discountRate, cleaning, cityTax, serviceFee, taxesAndFees, total }
}
