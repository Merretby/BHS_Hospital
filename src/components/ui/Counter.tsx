import { Minus, Plus } from 'lucide-react'
import { useI18n } from '../../i18n'

interface Props { label: string; hint?: string; value: number; min: number; max: number; onChange: (v: number) => void; id: string }

export function Counter({ label, hint, value, min, max, onChange, id }: Props) {
  const { t, num } = useI18n()
  const btn = 'grid size-9 place-items-center rounded-full border border-line text-brand-700 transition hover:border-brand-600 hover:bg-brand-50 disabled:cursor-not-allowed disabled:opacity-35'
  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <div>
        <div id={`${id}-label`} className="text-[15px] font-semibold text-ink">{label}</div>
        {hint && <div className="text-xs text-muted">{hint}</div>}
      </div>
      <div className="flex items-center gap-3" role="group" aria-labelledby={`${id}-label`}>
        <button type="button" className={btn} onClick={() => onChange(value - 1)} disabled={value <= min} aria-label={`${t('search.decrease')} — ${label}`}>
          <Minus className="size-4" />
        </button>
        <span className="w-6 text-center text-[15px] font-semibold tabular-nums" aria-live="polite">{num(value)}</span>
        <button type="button" className={btn} onClick={() => onChange(value + 1)} disabled={value >= max} aria-label={`${t('search.increase')} — ${label}`}>
          <Plus className="size-4" />
        </button>
      </div>
    </div>
  )
}
