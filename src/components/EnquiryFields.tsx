import { useEffect, useRef, useState, type ReactNode } from 'react'
import { SITE, telHref } from '../config/site'
import { splitInternational } from '../data/countries'
import { useI18n } from '../i18n'
import type { Enquiry, Errors } from '../utils/enquiry'
import { CountryPicker } from './CountryPicker'
import { ErrorText } from './StayFields'
import { L, WhatsAppIcon, WhatsAppLink } from './ui'

/** Parts shared by the enquiry form and the extended stays form. */
type Patch = (p: Partial<Enquiry>) => void
export const Req = () => <span className="text-gold" aria-hidden> *</span>
export function Opt() {
  const { c } = useI18n()
  return <span className="font-normal text-muted"> ({c.common.optional})</span>
}

export function Select({ id, label, value, onChange, options, hint }: { id: string; label: ReactNode; value: string; onChange: (v: string) => void; options: [string, string][]; hint?: string }) {
  return (
    <div className="min-w-0">
      <label className="label" htmlFor={`f-${id}`}>{label}</label>
      <select id={`f-${id}`} className="field truncate" value={value} onChange={(e) => onChange(e.target.value)} aria-describedby={hint ? `f-${id}-hint` : undefined}>{options.map(([v, text]) => <option key={v} value={v}>{text}</option>)}</select>
      {hint && <p id={`f-${id}-hint`} className="mt-1.5 text-sm text-muted">{hint}</p>}
    </div>
  )
}

type TextKey = 'fullName' | 'email' | 'organisation' | 'budget' | 'officeAddress' | 'hospital' | 'arrivals' | 'allocation' | 'billingNotes' | 'access' | 'notes'
interface TextProps { k: TextKey; label: string; value: Enquiry; onChange: Patch; errors?: Errors; required?: boolean; hint?: string; strongHint?: boolean; rows?: number; attrs?: Record<string, string> }
/** One line, or several with `rows`. Optional unless said otherwise. */
export function TextField({ k, label, value, onChange, errors = {}, required, hint, strongHint, rows, attrs }: TextProps) {
  const { c } = useI18n()
  const error = errors[k as 'email']
  const id = `reach-${k}`
  const common = {
    id, name: k, className: 'field', value: value[k], 'aria-invalid': !!error, 'aria-required': required, 'aria-describedby': [error && `${id}-error`, hint && `${id}-hint`].filter(Boolean).join(' ') || undefined,
    onChange: (ev: { target: { value: string } }) => onChange({ [k]: ev.target.value }), ...attrs,
  }
  return (
    <div>
      <label className="label" htmlFor={id}>{label}{required ? <Req /> : k !== 'email' && <Opt />}</label>
      {rows ? <textarea rows={rows} maxLength={500} {...common} /> : <input maxLength={200} {...common} />}
      <ErrorText id={`${id}-error`}>{error && c.contact.errors[error]}</ErrorText>
      {hint && <p id={`${id}-hint`} className={`mt-1.5 text-sm ${strongHint ? 'font-semibold text-navy' : 'text-muted'}`}>{hint}</p>}
    </div>
  )
}

/** Name, then an email address or a phone number. */
export function ReachFields({ value: e, onChange: patch, errors, nameLabel }: { value: Enquiry; onChange: Patch; errors: Errors; nameLabel?: string }) {
  const { c } = useI18n()
  const t = c.contact
  // A number typed or filled in with its code, such as +33 6…, sets the country by itself
  const setPhone = (phone: string, done = false) => {
    const found = splitInternational(phone, e.phoneCountry)
    patch(found && (done || found.rest.length > 3) ? { phoneCountry: found.iso, phone: found.rest } : { phone })
  }
  return (
    <>
      <TextField k="fullName" label={nameLabel ?? t.fullName} value={e} onChange={patch} errors={errors} required attrs={{ autoComplete: 'name' }} />
      <p className="text-[0.95rem]">{t.reachHint}</p>
      <TextField k="email" label={t.email} value={e} onChange={patch} errors={errors} attrs={{ type: 'email', autoComplete: 'email', dir: 'ltr', inputMode: 'email' }} />
      <div>
        <label className="label" htmlFor="reach-phone">{t.phone}</label>
        <div className="grid grid-cols-[8.2rem_minmax(0,1fr)] gap-3" dir="ltr">
          <CountryPicker id="reach-country" value={e.phoneCountry} onChange={(phoneCountry) => patch({ phoneCountry })} />
          <input id="reach-phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" className="field" value={e.phone} onChange={(ev) => setPhone(ev.target.value)} onBlur={() => setPhone(e.phone, true)} aria-invalid={!!errors.phone} aria-describedby={errors.phone ? 'reach-phone-error' : undefined} />
        </div>
        <ErrorText id="reach-phone-error">{errors.phone && t.errors[errors.phone]}</ErrorText>
      </div>
    </>
  )
}

export function DirectContact() {
  const { c, lang, x } = useI18n()
  return (
    <ul className="mt-3 space-y-1">
      <li><WhatsAppLink kind="new" className="link inline-flex min-h-11 items-center gap-2"><WhatsAppIcon /><bdi dir="ltr">{SITE.mobilePhone}</bdi></WhatsAppLink></li>
      <li>{c.common.office}{lang === 'fr' ? '\u00a0:' : ':'} <a className="link inline-flex min-h-11 items-center" href={telHref(SITE.officePhone)}><bdi dir="ltr">{SITE.officePhone}</bdi></a></li>
      <li><a className="link inline-flex min-h-11 items-center" href={`mailto:${SITE.email}`}><bdi dir="ltr">{SITE.email}</bdi></a></li>
      {SITE.address && <li className="pt-1"><bdi>{SITE.address}</bdi></li>}
      {x.hours && <li className="whitespace-pre-line text-sm text-muted">{x.hours}</li>}
    </ul>
  )
}

/** Stands right above every send button: an enquiry is not a booking. */
export function SubmitNotice() {
  const { c } = useI18n()
  return (
    <>
      <p className="rounded-lg bg-champagne-soft px-4 py-3 text-[0.95rem] font-semibold text-navy">{c.contact.terms}</p>
      <p className="mt-3 text-[0.95rem]"><L to="/privacy-policy" className="link">{c.contact.privacy}</L></p>
      <p className="mt-2 text-sm text-muted">{c.common.demoNote}</p>
    </>
  )
}

export function SendFailed() {
  const { c } = useI18n()
  return <div role="alert" className="rounded-lg border border-error/40 bg-error/5 p-5"><p className="font-semibold text-error">{c.contact.failTitle}</p><p className="mt-1">{c.contact.failText}</p><DirectContact /></div>
}

/** Demo only: the timer stands in for the network call. Add ?simulate=failure to the address of the contact page to see the error state. */
export function useSending(done: () => void, failOnce?: { current: boolean }) {
  const [status, setStatus] = useState<'idle' | 'sending' | 'failed'>('idle')
  const timer = useRef(0)
  // A ref, not state: two clicks in the same frame must not both get through
  const busy = useRef(false)
  useEffect(() => () => clearTimeout(timer.current), [])
  const send = () => {
    if (busy.current) return
    busy.current = true
    setStatus('sending')
    timer.current = window.setTimeout(() => {
      busy.current = false
      if (failOnce?.current) {
        failOnce.current = false
        setStatus('failed')
      } else done()
    }, 900)
  }
  return { status, send, busy }
}
