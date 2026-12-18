import type { ReactNode } from 'react'
import { useI18n, type TKey } from '../../i18n'

interface Props { id: string; label: string; error?: TKey; optional?: boolean; children: ReactNode; className?: string; hint?: string }

export function Field({ id, label, error, optional, children, className = '', hint }: Props) {
  const { t } = useI18n()
  return (
    <div className={className}>
      <label htmlFor={id} className="field-label">
        {label}
        {optional ? <span className="ms-1 font-normal text-muted">({t('common.optional')})</span> : <span className="ms-0.5 text-red-600" aria-hidden>*</span>}
      </label>
      {children}
      {hint && !error && <p className="mt-1 text-xs text-muted">{hint}</p>}
      {error && <p id={`${id}-error`} role="alert" className="mt-1 text-xs font-medium text-red-600">{t(error)}</p>}
    </div>
  )
}

/** Props helper for inputs: wires aria-invalid / aria-describedby and error styling. */
export const fieldProps = (id: string, error?: string) => ({
  id,
  name: id,
  'aria-invalid': !!error || undefined,
  'aria-describedby': error ? `${id}-error` : undefined,
  className: `field ${error ? 'field-error' : ''}`,
})
