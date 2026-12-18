import type { ReactNode } from 'react'
import type { AmenityId, LocationId, PropertyType } from '../../types'
import { useI18n } from '../../i18n'
import { FILTER_AMENITIES, AMENITY_ICONS } from '../../data/amenities'
import { LOCATION_IDS } from '../../data/locations'
import type { BathOpt, BedOpt, CapOpt, Filters } from '../../utils/search'

const PRICE_RANGES = [
  { key: 'r1', min: null, max: 120 },
  { key: 'r2', min: 120, max: 200 },
  { key: 'r3', min: 200, max: 300 },
  { key: 'r4', min: 300, max: null },
] as const

const TYPES: PropertyType[] = ['studio', 'apartment', 'serviced', 'executive']
const BEDS: BedOpt[] = ['studio', 'b1', 'b2', 'b3']
const BATHS: BathOpt[] = ['b1', 'b2']
const CAPS: CapOpt[] = ['c1', 'c2', 'c3']

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="border-b border-line py-5 first:pt-0 last:border-0">
      <legend className="mb-3 text-[15px] font-semibold text-ink">{title}</legend>
      <div className="space-y-2.5">{children}</div>
    </fieldset>
  )
}

function Check({ checked, onChange, children, count }: { checked: boolean; onChange: () => void; children: ReactNode; count?: number }) {
  return (
    <label className="flex cursor-pointer items-center gap-3 text-sm text-ink-soft hover:text-ink">
      <input type="checkbox" checked={checked} onChange={onChange} className="size-[18px] shrink-0 rounded accent-brand-600" />
      <span className="flex flex-1 items-center gap-2">{children}</span>
      {count !== undefined && <span className="text-xs text-muted tabular-nums">{count}</span>}
    </label>
  )
}

interface Props {
  filters: Filters
  onChange: (f: Filters) => void
  counts?: { locs: Record<string, number> }
  hasDates: boolean
}

export function FilterPanel({ filters: f, onChange, counts, hasDates }: Props) {
  const { t } = useI18n()
  const toggle = <K extends 'types' | 'beds' | 'baths' | 'cap' | 'amen' | 'locs'>(key: K, v: Filters[K][number]) => {
    const list = f[key] as string[]
    onChange({ ...f, [key]: list.includes(v) ? list.filter((x) => x !== v) : [...list, v] })
  }
  const rangeActive = (r: (typeof PRICE_RANGES)[number]) => f.min === r.min && f.max === r.max

  return (
    <div>
      {hasDates && (
        <Group title={t('results.availability')}>
          <Check checked={f.avail} onChange={() => onChange({ ...f, avail: !f.avail })}>{t('results.availableOnly')}</Check>
        </Group>
      )}
      <Group title={t('results.price')}>
        <div className="flex items-end gap-3 pb-1">
          {(['min', 'max'] as const).map((k) => (
            <label key={k} className="flex-1">
              <span className="mb-1 block text-xs text-muted">{t(`results.${k}`)} (€)</span>
              <input
                type="number"
                inputMode="numeric"
                min={0}
                step={10}
                value={f[k] ?? ''}
                onChange={(e) => onChange({ ...f, [k]: e.target.value === '' ? null : Math.max(0, Number(e.target.value)) })}
                className="field py-2 text-sm"
                placeholder={k === 'min' ? '0' : '500+'}
              />
            </label>
          ))}
        </div>
        {PRICE_RANGES.map((r) => (
          <label key={r.key} className="flex cursor-pointer items-center gap-3 text-sm text-ink-soft hover:text-ink">
            <input type="radio" name="price-range" checked={rangeActive(r)} onChange={() => onChange({ ...f, min: r.min, max: r.max })} onClick={() => rangeActive(r) && onChange({ ...f, min: null, max: null })} className="size-[18px] accent-brand-600" />
            {t(`results.priceRanges.${r.key}`)}
          </label>
        ))}
      </Group>
      <Group title={t('results.type')}>
        {TYPES.map((v) => <Check key={v} checked={f.types.includes(v)} onChange={() => toggle('types', v)}>{t(`ptype.${v}`)}</Check>)}
      </Group>
      <Group title={t('results.bedrooms')}>
        {BEDS.map((v) => <Check key={v} checked={f.beds.includes(v)} onChange={() => toggle('beds', v)}>{t(`results.bedroomOpts.${v}`)}</Check>)}
      </Group>
      <Group title={t('results.bathrooms')}>
        {BATHS.map((v) => <Check key={v} checked={f.baths.includes(v)} onChange={() => toggle('baths', v)}>{t(`results.bathroomOpts.${v}`)}</Check>)}
      </Group>
      <Group title={t('results.capacity')}>
        {CAPS.map((v) => <Check key={v} checked={f.cap.includes(v)} onChange={() => toggle('cap', v)}>{t(`results.capacityOpts.${v}`)}</Check>)}
      </Group>
      <Group title={t('results.amenities')}>
        {FILTER_AMENITIES.map((a: AmenityId) => {
          const Icon = AMENITY_ICONS[a]
          return (
            <Check key={a} checked={f.amen.includes(a)} onChange={() => toggle('amen', a)}>
              <Icon className="size-4 text-brand-600" aria-hidden />
              {t(`amenity.${a}`)}
            </Check>
          )
        })}
      </Group>
      <Group title={t('results.locations')}>
        {LOCATION_IDS.map((l: LocationId) => (
          <Check key={l} checked={f.locs.includes(l)} onChange={() => toggle('locs', l)} count={counts?.locs[l]}>
            {t(`loc.${l}.name` as 'loc.ixelles.name')}
          </Check>
        ))}
      </Group>
    </div>
  )
}
