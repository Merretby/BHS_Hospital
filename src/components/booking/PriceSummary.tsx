import type { PriceBreakdown } from '../../types'
import { useI18n } from '../../i18n'

export function PriceSummary({ price: b, grand = false }: { price: PriceBreakdown; grand?: boolean }) {
  const { t, tn, price } = useI18n()
  const row = 'flex items-baseline justify-between gap-4 py-1 text-sm'
  if (b.nights === 0) return null
  return (
    <dl className="text-ink-soft">
      <div className={row}><dt>{price(b.nightly)} × {tn('nights', b.nights)}</dt><dd className="tabular-nums text-ink">{price(b.accommodation)}</dd></div>
      {b.discount > 0 && (
        <div className={`${row} text-leaf-700`}><dt>{t('price.discount', { p: Math.round(b.discountRate * 100) })}</dt><dd className="tabular-nums">−{price(b.discount)}</dd></div>
      )}
      <div className={row}><dt>{t('price.cleaning')}</dt><dd className="tabular-nums text-ink">{price(b.cleaning)}</dd></div>
      <div className={row}><dt>{t('price.cityTax')}</dt><dd className="tabular-nums text-ink">{price(b.cityTax, { cents: true })}</dd></div>
      <div className={row}><dt>{t('price.serviceFee')}</dt><dd className="tabular-nums text-ink">{price(b.serviceFee, { cents: true })}</dd></div>
      <div className="mt-2 flex items-baseline justify-between gap-4 border-t border-line pt-3">
        <dt className="font-semibold text-ink">{grand ? t('price.grandTotal') : t('price.total')}</dt>
        <dd className="text-xl font-bold tabular-nums text-ink">{price(b.total, { cents: true })}</dd>
      </div>
      <p className="mt-2 text-xs text-muted">{t('price.sampleNote')}</p>
    </dl>
  )
}
