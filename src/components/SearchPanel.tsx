import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { useI18n } from '../i18n'
import { writeCriteria, withQuery, type Criteria } from '../utils/criteria'
import { DateFields, DateToggles } from './StayFields'
import { Button } from './ui'

/** Used on the homepage. Sends the visitor to the catalogue with every choice in the URL. */
export function SearchPanel({ initial }: { initial: Criteria }) {
  const { c, n, lang } = useI18n()
  const navigate = useNavigate()
  const [v, setV] = useState(initial)
  const patch = (p: Partial<Criteria>) => setV((s) => ({ ...s, ...p }))
  const submit = (e: FormEvent) => {
    e.preventDefault()
    navigate(withQuery(`/${lang}/accommodation`, writeCriteria(v)))
  }
  return (
    <form onSubmit={submit} role="search" aria-label={c.search.label} className="rounded-2xl border border-line bg-paper p-4 shadow-panel sm:p-7">
      <div className="grid items-end gap-3 sm:gap-4 lg:grid-cols-[1.7fr_0.7fr_0.8fr_auto]">
        <DateFields idPrefix="search" value={v} onChange={patch} />
        <div className="grid grid-cols-[1fr_1.15fr] gap-3 sm:grid-cols-2 lg:contents">
          <GuestSelect value={v.guests} onChange={(guests) => patch({ guests })} id="search-guests" />
          <div>
            <label className="label" htmlFor="search-bedrooms">{c.search.bedrooms}</label>
            <select id="search-bedrooms" className="field max-sm:pe-8 max-sm:ps-3" value={v.bedrooms} onChange={(e) => patch({ bedrooms: e.target.value === '' ? '' : (Number(e.target.value) as 0) })}>
              <option value="">{c.search.bedroomsAny}</option>
              {[0, 1, 2, 3].map((b) => <option key={b} value={b}>{n('bedrooms', b)}</option>)}
            </select>
          </div>
        </div>
        <Button type="submit" className="w-full lg:w-auto">{c.search.submit}</Button>
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-8 gap-y-1">
        <DateToggles value={v} onChange={patch} />
        <p className="text-sm text-muted">{c.search.note}</p>
      </div>
    </form>
  )
}

export function GuestSelect({ value, onChange, id }: { value: number; onChange: (n: number) => void; id: string }) {
  const { c, n } = useI18n()
  return (
    <div>
      <label className="label" htmlFor={id}>{c.search.guests}</label>
      <select id={id} className="field" value={value} onChange={(e) => onChange(Number(e.target.value))}>
        <option value={0}>{c.common.any}</option>
        {Array.from({ length: 10 }, (_, i) => <option key={i} value={i + 1}>{n('guests', i + 1)}</option>)}
      </select>
    </div>
  )
}
