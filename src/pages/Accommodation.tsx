import { useMemo, useRef } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Accessibility, ArrowUpDown, BedSingle, Building2, CookingPot, Layers2, LayoutGrid, MapPin, SlidersHorizontal, SquareParking, X, type LucideIcon } from 'lucide-react'
import { useI18n } from '../i18n'
import type { Facility, Kind, PropertyType } from '../types'
import { AREAS, areasOf, EMPTY_CRITERIA, FACILITIES, readCriteria, search, SORTS, TYPES, writeCriteria, type Criteria, type Sort } from '../utils/criteria'
import { DateFields, DateToggles } from '../components/StayFields'
import { GuestSelect } from '../components/SearchPanel'
import { enquiryPath, PropertyCard } from '../components/PropertyCard'
import { Picker } from '../components/Picker'
import { Seo } from '../components/Seo'
import { Button, ButtonLink, PageHead } from '../components/ui'

type Patch = (p: Partial<Criteria>) => void
const KINDS: Kind[] = ['apartment', 'hotel']

const TYPE_ICON: Record<PropertyType, LucideIcon> = { studio: BedSingle, apartment: Building2, duplex: Layers2 }
const FACILITY_ICON: Partial<Record<Facility, LucideIcon>> = { kitchen: CookingPot, lift: ArrowUpDown, stepFree: Accessibility, parking: SquareParking }
const choice = 'relative cursor-pointer rounded-lg border border-[#cbc2ae] bg-white text-[0.95rem] text-navy transition-colors hover:border-navy has-checked:border-navy has-checked:bg-navy has-checked:font-semibold has-checked:text-ivory has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-gold'

function Filters({ v, patch, id }: { v: Criteria; patch: Patch; id: string }) {
  const { c, n, area } = useI18n()
  const pin = <MapPin className="size-[1.1rem] shrink-0 text-gold" strokeWidth={1.5} aria-hidden />
  return (
    <div className="divide-y divide-line *:py-5 *:first:pt-0 *:last:pb-0">
      <div>
        <label className="label" htmlFor={`${id}-area`}>{c.acc.area}</label>
        <Picker id={`${id}-area`} label={c.acc.area} value={v.area} onChange={(a) => patch({ area: a as Criteria['area'] })} options={[{ value: '', label: c.acc.areaAny }, ...AREAS.filter((a) => a === v.area || areasOf(v.kind).includes(a)).map((a) => ({ value: a, label: area(a) }))]}>{pin}<span className="min-w-0 flex-1 truncate">{v.area ? area(v.area) : c.acc.areaAny}</span></Picker>
      </div>
      {v.kind === 'apartment' && (
        <>
          <div><fieldset>
            <legend className="label">{c.search.bedrooms}</legend>
            <div className="grid grid-cols-6 gap-2">
              {(['', 0, 1, 2, 3] as const).map((b, i) => (
                <label key={b} className={`${choice} grid min-h-11 place-items-center px-2 ${i < 2 ? 'col-span-3' : 'col-span-2'}`}>
                  <input type="radio" name={`${id}-bedrooms`} className="absolute inset-0 cursor-pointer opacity-0" checked={v.bedrooms === b} onChange={() => patch({ bedrooms: b })} aria-label={b === '' ? c.common.any : n('bedrooms', b)} />
                  <span aria-hidden>{b === '' ? c.common.any : b === 0 ? c.facts.types.studio : b}</span>
                </label>
              ))}
            </div>
          </fieldset></div>
          <div><fieldset>
            <legend className="label">{c.acc.type}</legend>
            <div className="grid grid-cols-[minmax(max-content,1fr)_minmax(max-content,1fr)] gap-2">
              {(['', ...TYPES] as const).map((x) => {
                const Icon = x ? TYPE_ICON[x] : LayoutGrid
                return (
                  <label key={x} className={`${choice} group flex min-h-12 items-center gap-2 px-2 leading-tight`}>
                    <input type="radio" name={`${id}-type`} className="absolute inset-0 cursor-pointer opacity-0" checked={v.type === x} onChange={() => patch({ type: x })} />
                    <Icon className="size-[1.1rem] shrink-0 text-gold group-has-checked:text-champagne" strokeWidth={1.5} aria-hidden /><span className="min-w-0">{x ? c.facts.types[x] : c.common.any}</span>
                  </label>
                )
              })}
            </div>
          </fieldset></div>
          <div><fieldset>
            <legend className="label">{c.acc.facilities}</legend>
            <div className="-mx-2">
              {FACILITIES.map((f) => {
                const Icon = FACILITY_ICON[f] ?? LayoutGrid
                return (
                  <label key={f} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-2 text-[0.95rem] text-navy transition-colors hover:bg-champagne-soft has-checked:font-semibold">
                    <Icon className="size-[1.1rem] shrink-0 text-gold" strokeWidth={1.5} aria-hidden /><span className="flex-1">{c.facts[f]}</span>
                    <input type="checkbox" className="check" checked={v.facilities.includes(f)} onChange={(e) => patch({ facilities: e.target.checked ? [...v.facilities, f] : v.facilities.filter((x) => x !== f) })} />
                  </label>
                )
              })}
            </div>
            <p className="mt-2 text-sm leading-normal text-muted">{c.acc.liftNote}</p>
          </fieldset></div>
        </>
      )}
    </div>
  )
}

export default function Accommodation() {
  const { c, n, nameOf, lang } = useI18n()
  const [params, setParams] = useSearchParams()
  const v = useMemo(() => readCriteria(params), [params])
  const query = writeCriteria(v)
  const { matches, toAsk } = useMemo(() => search(v, nameOf, lang), [v, nameOf, lang])
  const sheet = useRef<HTMLDialogElement>(null)
  const patch: Patch = (p) => setParams(writeCriteria({ ...v, ...p }), { replace: true, preventScrollReset: true })
  const active = (v.area ? 1 : 0) + (v.kind === 'apartment' ? (v.bedrooms !== '' ? 1 : 0) + (v.type ? 1 : 0) + v.facilities.length : 0)
  const reset = () => patch({ ...EMPTY_CRITERIA, kind: v.kind })
  const other = enquiryPath(query, { kind: v.kind })
  const grid = 'grid gap-6 sm:grid-cols-2'

  return (
    <>
      <Seo {...c.meta.accommodation} />
      <PageHead title={c.acc.title} lead={c.acc.lead} />
      <div className="wrap">
        <div role="tablist" aria-label={c.nav.accommodation} className="grid grid-cols-2 gap-1 sm:inline-grid sm:w-auto">
          {KINDS.map((k) => (
            <button
              key={k} id={`tab-${k}`} type="button" role="tab" aria-selected={v.kind === k} aria-controls="results" tabIndex={v.kind === k ? 0 : -1} onClick={() => patch({ kind: k })}
              onKeyDown={(e) => {
                if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
                const next = k === 'apartment' ? 'hotel' : 'apartment'
                patch({ kind: next })
                document.getElementById(`tab-${next}`)?.focus()
              }}
              className={`min-h-14 rounded-t-xl px-4 font-semibold leading-tight transition-colors sm:px-10 ${v.kind === k ? 'bg-navy text-ivory' : 'bg-champagne-soft text-navy hover:bg-champagne'}`}
            >{c.acc.tabs[k]}</button>
          ))}
        </div>
        <div className="rounded-b-xl rounded-se-xl border border-line border-t-2 border-t-navy bg-paper p-4 shadow-card sm:p-6 max-sm:rounded-se-none">
          <div className="grid gap-4 md:grid-cols-[2fr_1fr] lg:max-w-3xl">
            <DateFields idPrefix="acc" value={v} onChange={patch} />
            <GuestSelect id="acc-guests" value={v.guests} onChange={(guests) => patch({ guests })} />
          </div>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-x-8">
            <DateToggles value={v} onChange={patch} />
            <p className="text-sm text-muted">{v.checkIn || v.unsure ? c.acc.datesKept : c.search.note}</p>
          </div>
        </div>
        {v.kind === 'hotel' && <p className="mt-6 max-w-3xl">{c.acc.hotelIntro}</p>}
      </div>

      <div className="wrap grid gap-10 pb-16 pt-6 sm:pb-24 sm:pt-8 lg:grid-cols-[18.5rem_minmax(0,1fr)]">
        <aside className="hidden lg:block">
          <div className="card top-28 p-5 [@media(min-height:50rem)]:sticky">
            <div className="mb-4 flex min-h-9 items-center justify-between gap-3">
              <h2 className="flex items-center gap-2.5 text-xl"><SlidersHorizontal className="size-[1.1rem] text-gold" strokeWidth={1.5} aria-hidden />{c.acc.filters}{active > 0 && <span className="grid size-6 place-items-center rounded-full bg-navy font-sans text-xs font-semibold text-ivory">{active}</span>}</h2>
              {active > 0 && <button type="button" className="link text-sm" onClick={reset} aria-label={c.common.reset}>{c.acc.clear}</button>}
            </div>
            <Filters v={v} patch={patch} id="side" />
          </div>
        </aside>
        <section id="results" role="tabpanel" aria-labelledby={`tab-${v.kind}`}>
          {/* Phones: the filter row stays under the navigation while the list scrolls */}
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4 max-sm:contents">
            <p className="font-serif text-xl text-navy" aria-live="polite">{n('results', matches.length)}</p>
            <div className="flex w-full gap-3 max-sm:sticky max-sm:top-[4.25rem] max-sm:z-20 max-sm:-mx-5 max-sm:mb-2 max-sm:w-auto max-sm:border-b max-sm:border-line max-sm:bg-ivory max-sm:px-5 max-sm:py-3 sm:w-auto">
              <Button tone="outline" className="flex-none px-4 lg:hidden" onClick={() => sheet.current?.showModal()}><SlidersHorizontal className="size-4" aria-hidden />{c.acc.filters}{active > 0 && ` (${active})`}</Button>
              <label className="flex min-w-0 flex-1 items-center gap-3 text-sm">
                <span className="whitespace-nowrap max-sm:sr-only">{c.acc.sort}</span>
                <select className="field sm:w-52" value={v.sort} onChange={(e) => patch({ sort: e.target.value as Sort })}>
                  {SORTS.filter((s) => v.kind === 'apartment' || s === 'recommended' || s === 'name').map((s) => <option key={s} value={s}>{c.acc.sorts[s]}</option>)}
                </select>
              </label>
            </div>
          </div>

          {matches.length > 0 ? (
            <div className={grid}>{matches.map((p) => <PropertyCard key={p.slug} p={p} query={query} />)}</div>
          ) : (
            <div className="card px-6 py-12 text-center sm:px-12">
              <h2 className="h3">{c.acc.emptyTitle}</h2>
              <p className="mx-auto mt-3 max-w-lg">{c.acc.emptyText}</p>
              <div className="mt-7 flex flex-wrap items-center justify-center gap-x-6 gap-y-3">
                <ButtonLink to={other}>{c.acc.emptyCta}</ButtonLink>
                <button type="button" className="link min-h-11" onClick={reset}>{c.common.reset}</button>
              </div>
            </div>
          )}
          {toAsk.length > 0 && (
            <div className="mt-14">
              <h2 className="h3">{c.acc.askTitle}</h2>
              <p className="mb-6 mt-2">{c.acc.askText}</p>
              <div className={grid}>{toAsk.map((p) => <PropertyCard key={p.slug} p={p} query={query} />)}</div>
            </div>
          )}
          {matches.length > 0 && (
            <p className="mt-12 flex flex-wrap items-center justify-between gap-5 border-t border-line pt-8"><span className="max-w-md">{c.acc.emptyText}</span><ButtonLink tone="outline" to={other}>{c.acc.emptyCta}</ButtonLink></p>
          )}
        </section>
      </div>

      {v.kind === 'apartment' && (
        <section className="border-t border-line py-14 sm:py-20">
          <div className="wrap">
            <h2 className="h2">{c.acc.sizesTitle}</h2>
            <div className="mt-6 grid gap-3 sm:mt-10 sm:gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {c.acc.sizes.map((s, i) => (
                <div key={i} className="card flex flex-col p-5 sm:p-6">
                  <h3 className="text-xl">{s.title}</h3>
                  <p className="mb-4 mt-2 text-[0.95rem]">{s.text}</p>
                  <button type="button" className="link mt-auto min-h-11 self-start text-start" onClick={() => { patch({ bedrooms: i as 0 }); document.getElementById('results')?.scrollIntoView() }}>{c.acc.showResults}</button>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      <dialog ref={sheet} aria-label={c.acc.filters} className="mb-0 mt-auto max-h-[88dvh] w-full max-w-none rounded-t-2xl bg-ivory text-ink sm:mx-auto sm:max-w-lg" onClick={(e) => e.target === sheet.current && sheet.current?.close()}>
        <div className="p-5">
          <div className="mb-5 flex items-center justify-between"><h2 className="text-2xl">{c.acc.filters}</h2><button type="button" className="grid size-11 place-items-center text-navy" onClick={() => sheet.current?.close()} aria-label={c.common.close}><X /></button></div>
          {/* Room for the neighbourhood menu when it is the only filter */}
          <div className="min-h-[27rem]"><Filters v={v} patch={patch} id="sheet" /></div>
          <div className="sticky bottom-0 -mx-5 -mb-5 mt-6 flex items-center gap-4 border-t border-line bg-ivory p-5">
            <button type="button" className="link min-h-11 flex-1 text-sm" onClick={reset}>{c.common.reset}</button>
            <Button className="flex-1 px-3" onClick={() => sheet.current?.close()}>{c.acc.showResults} ({matches.length})</Button>
          </div>
        </div>
      </dialog>
    </>
  )
}
