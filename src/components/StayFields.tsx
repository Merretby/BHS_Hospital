import { useCallback, useRef, useState } from 'react'
import { useI18n } from '../i18n'
import { useClickOutside } from '../hooks/useClickOutside'
import { useMediaQuery } from '../hooks/useMediaQuery'
import { DURATIONS, type Duration, type StayDates } from '../utils/criteria'
import type { Errors } from '../utils/enquiry'
import { Calendar } from './Calendar'
import { Check } from './ui'

interface Props { value: StayDates; onChange: (patch: Partial<StayDates>) => void; errors?: Errors; idPrefix: string; required?: boolean }

export function ErrorText({ id, children }: { id: string; children?: string }) {
  return children ? <p id={id} className="mt-1.5 text-sm font-medium text-error">{children}</p> : null
}

/** Check-in, then check-out or an estimated duration when the departure is open. */
export function DateFields({ value, onChange, errors = {}, idPrefix, required }: Props) {
  const { c, date } = useI18n()
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const wide = useMediaQuery('(min-width: 768px)')
  useClickOutside(box, useCallback(() => setOpen(false), []), open)
  const err = (k: 'checkIn' | 'checkOut' | 'duration') => (errors[k] ? c.contact.errors[errors[k]] : undefined)

  const star = required && <span className="text-gold" aria-hidden> *</span>
  const trigger = (k: 'checkIn' | 'checkOut') => (
    <div className="min-w-0">
      <span className="label" id={`${idPrefix}-${k}-label`}>{c.dates[k]}{star}</span>
      <button type="button" id={`${idPrefix}-${k}`} className={`field truncate max-sm:px-2 ${value[k] ? '' : 'text-muted max-sm:text-[0.85rem]'}`} onClick={() => setOpen(!open)} aria-expanded={open} aria-invalid={!!errors[k]} aria-labelledby={`${idPrefix}-${k}-label ${idPrefix}-${k}`} aria-describedby={errors[k] ? `${idPrefix}-${k}-error` : undefined}>
        {value[k] ? date(value[k]) : c.dates.add}
      </button>
      <ErrorText id={`${idPrefix}-${k}-error`}>{err(k)}</ErrorText>
    </div>
  )

  return (
    <div ref={box} className="relative grid grid-cols-2 gap-3">
      {trigger('checkIn')}
      {value.unsure ? (
        <div className="min-w-0">
          <label className="label truncate" htmlFor={`${idPrefix}-duration`}>{c.dates.duration}{star}</label>
          <select id={`${idPrefix}-duration`} className="field" value={value.duration} onChange={(e) => onChange({ duration: e.target.value as Duration | '' })} aria-invalid={!!errors.duration} aria-describedby={errors.duration ? `${idPrefix}-duration-error` : undefined}>
            <option value="">{c.dates.chooseDuration}</option>
            {DURATIONS.map((d) => <option key={d} value={d}>{c.dates.durations[d]}</option>)}
          </select>
          <ErrorText id={`${idPrefix}-duration-error`}>{err('duration')}</ErrorText>
        </div>
      ) : trigger('checkOut')}
      {open && (
        <div role="dialog" aria-label={c.dates.dates} className={`absolute start-0 top-[5.4rem] z-30 rounded-xl border border-line bg-paper p-4 shadow-panel sm:p-6 ${wide && !value.unsure ? 'w-[39rem]' : 'w-full min-w-[290px] max-w-[360px]'}`}>
          <Calendar
            checkIn={value.checkIn} checkOut={value.checkOut} months={wide && !value.unsure ? 2 : 1} single={value.unsure}
            onChange={(checkIn, checkOut) => {
              onChange({ checkIn, checkOut })
              if (checkOut || value.unsure) setOpen(false)
            }}
          />
          <div className="mt-3 flex justify-between border-t border-line pt-3 text-sm">
            <button type="button" className="link min-h-9" onClick={() => onChange({ checkIn: '', checkOut: '' })}>{c.dates.clear}</button>
            <button type="button" className="link min-h-9" onClick={() => setOpen(false)}>{c.dates.done}</button>
          </div>
        </div>
      )}
    </div>
  )
}

export function DateToggles({ value, onChange }: Pick<Props, 'value' | 'onChange'>) {
  const { c } = useI18n()
  return (
    <div className="flex flex-wrap gap-x-8 max-sm:flex-col">
      <Check label={c.dates.flexible} checked={value.flexible} onChange={(flexible) => onChange({ flexible })} />
      <Check label={c.dates.unsure} checked={value.unsure} onChange={(unsure) => onChange({ unsure, checkOut: '', duration: '' })} />
    </div>
  )
}
