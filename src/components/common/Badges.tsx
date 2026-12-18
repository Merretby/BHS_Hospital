import { FlaskConical, Star } from 'lucide-react'
import { useI18n } from '../../i18n'

export function DemoBadge({ label, className = '' }: { label?: string; className?: string }) {
  const { t } = useI18n()
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800 ${className}`}>
      <FlaskConical className="size-3" aria-hidden />
      {label ?? t('demo.badge')}
    </span>
  )
}

export function ratingWord(r: number) {
  return r >= 9.3 ? 'exceptional' : r >= 8.8 ? 'superb' : r >= 8.3 ? 'veryGood' : 'good'
}

export function RatingBadge({ rating, reviews, compact = false }: { rating: number; reviews?: number; compact?: boolean }) {
  const { t, tn, num } = useI18n()
  return (
    <div className="flex items-center gap-2" title={t('demo.rating')}>
      <span className="grid h-8 min-w-9 place-items-center rounded-lg rounded-es-none bg-brand-700 px-1.5 text-sm font-bold text-white tabular-nums">{num(rating, 1)}</span>
      {!compact && (
        <span className="leading-tight">
          <span className="block text-sm font-semibold text-ink">{t(`rating.${ratingWord(rating)}` as 'rating.good')}</span>
          {reviews !== undefined && <span className="block text-xs text-muted">{tn('reviews', reviews)}</span>}
        </span>
      )}
      {compact && <Star className="size-3.5 fill-leaf-500 text-leaf-500" aria-hidden />}
    </div>
  )
}
