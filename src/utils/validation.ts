import { z } from 'zod'
import type { TKey } from '../i18n'

/** Messages are translation keys; the UI translates them at render time. */
const req = (max = 120) => z.string().trim().min(1, 'errors.required').max(max)
const email = z.string().trim().min(1, 'errors.required').regex(/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/, 'errors.email')
const phone = z.string().trim().min(1, 'errors.required').regex(/^\+?[0-9\s().-]{6,20}$/, 'errors.phone')
const opt = (max = 200) => z.string().trim().max(max)

export const guestSchema = z.object({
  firstName: req(60),
  lastName: req(60),
  email,
  phone,
  country: req(2),
  arrival: opt(10),
  requests: opt(500),
  purpose: z.enum(['business', 'leisure', 'relocation', 'other']),
})

export const corporateSchema = z.object({
  company: req(120),
  registration: opt(40),
  businessEmail: email,
  address: opt(200),
  traveller: req(120),
  reference: opt(60),
})

export const corporateEnquirySchema = z.object({
  name: req(80),
  company: req(120),
  email,
  phone,
  travellers: z.string().regex(/^[1-9]\d{0,3}$/, 'errors.required'),
  duration: req(20),
  requirements: opt(500),
  message: opt(1000),
})

export const contactSchema = z.object({
  name: req(80),
  email,
  subject: req(20),
  message: req(1000),
})

export type FieldErrors = Record<string, TKey>

export function validate<T extends z.ZodTypeAny>(schema: T, data: unknown): { ok: true; data: z.infer<T> } | { ok: false; errors: FieldErrors } {
  const r = schema.safeParse(data)
  if (r.success) return { ok: true, data: r.data }
  const errors: FieldErrors = {}
  for (const issue of r.error.issues) {
    const k = String(issue.path[0] ?? '_')
    if (!errors[k]) errors[k] = (issue.message.startsWith('errors.') ? issue.message : 'errors.required') as TKey
  }
  return { ok: false, errors }
}

export const COUNTRY_CODES = [
  'BE', 'FR', 'NL', 'LU', 'DE', 'GB', 'IE', 'ES', 'PT', 'IT', 'CH', 'AT', 'DK', 'SE', 'NO', 'FI', 'PL', 'CZ', 'GR', 'RO',
  'MA', 'DZ', 'TN', 'EG', 'SA', 'AE', 'QA', 'KW', 'JO', 'LB', 'TR', 'US', 'CA', 'BR', 'CN', 'JP', 'IN', 'SG', 'AU', 'ZA',
]
