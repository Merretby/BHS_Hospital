import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { CalendarDays, List, Map as MapIcon, MapPin, Pencil, SearchX, SlidersHorizontal, Users } from 'lucide-react'
import { useI18n } from '../i18n'
import { APARTMENTS } from '../data/apartments'
import { useStore } from '../context/StoreContext'
import { activeFilterCount, EMPTY_FILTERS, parseFilters, parseSearch, runSearch, searchToQuery, writeFilters, DESTINATION_ALL, type Filters, type SortKey } from '../utils/search'
import { SearchBar } from '../components/search/SearchBar'
import { FilterPanel } from '../components/filters/FilterPanel'
import { PropertyCard } from '../components/property/PropertyCard'
import { BrusselsMap } from '../components/property/BrusselsMap'
import { EmptyState } from '../components/common/Section'
import { Modal } from '../components/ui/Modal'
import { Button } from '../components/ui/Button'
import { DemoBadge } from '../components/common/Badges'

const SORTS: SortKey[] = ['recommended', 'priceAsc', 'priceDesc', 'rating', 'bedrooms']

export default function SearchResults() {
  const { t, tn, date } = useI18n()
  const { bookings } = useStore()
  const [sp, setSp] = useSearchParams()
  const search = useMemo(() => parseSearch(sp), [sp])
  const filters = useMemo(() => parseFilters(sp), [sp])
  const [editing, setEditing] = useState(false)
  const [drawer, setDrawer] = useState(false)
  const [view, setView] = useState<'list' | 'map'>('list')
  const [hovered, setHovered] = useState<string | null>(null)

  const results = useMemo(() => runSearch(APARTMENTS, search, filters, bookings), [search, filters, bookings])
  const locCounts = useMemo(() => {
    const base = runSearch(APARTMENTS, search, { ...filters, locs: [] }, bookings)
    return { locs: Object.fromEntries(base.reduce((m, r) => m.set(r.property.neighbourhood, (m.get(r.property.neighbourhood) ?? 0) + 1), new Map<string, number>())) }
  }, [search, filters, bookings])

  const setFilters = (f: Filters) => setSp(writeFilters(sp, f), { replace: true, preventScrollReset: true })
  const clear = () => setFilters({ ...EMPTY_FILTERS, sort: filters.sort })
  const nActive = activeFilterCount(filters)
  const query = searchToQuery(search)
  const place = search.destination === DESTINATION_ALL ? t('search.brussels') : t(`loc.${search.destination}.name` as 'loc.ixelles.name')

  return (
    <div className="bg-mist/50 pb-20">
      {/* Search summary */}
      <div className="border-b border-line bg-white">
        <div className="container-x py-4">
          {editing ? (
            <div className="animate-fade-in py-2">
              <SearchBar variant="bar" initial={search} onSubmitted={() => setEditing(false)} />
              <button onClick={() => setEditing(false)} className="mt-2 text-sm font-semibold text-brand-700">{t('common.cancel')}</button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
              <span className="flex items-center gap-2 font-semibold"><MapPin className="size-4 text-brand-600" />{place}</span>
              <span className="flex items-center gap-2 text-sm text-ink-soft">
                <CalendarDays className="size-4 text-brand-600" />
                {search.hasDates ? `${date(search.checkIn, 'weekday')} — ${date(search.checkOut, 'weekday')}` : t('search.addDate')}
              </span>
              <span className="flex items-center gap-2 text-sm text-ink-soft">
                <Users className="size-4 text-brand-600" />
                {t('search.summaryGuests', { adults: tn('adults', search.adults), children: tn('children', search.children), units: tn('units', search.rooms) })}
              </span>
              <Button variant="outline" size="sm" className="ms-auto" onClick={() => setEditing(true)}>
                <Pencil className="size-4" /> {t('search.editSearch')}
              </Button>
            </div>
          )}
        </div>
      </div>

      <div className="container-x grid gap-8 pt-8 lg:grid-cols-[280px_1fr]">
        {/* Sidebar */}
        <aside className="hidden lg:block">
          <div className="sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto rounded-2xl border border-line bg-white p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-semibold">{t('results.filters')}</h2>
              {nActive > 0 && <button onClick={clear} className="text-sm font-semibold text-brand-700 hover:underline">{t('results.clear')}</button>}
            </div>
            <FilterPanel filters={filters} onChange={setFilters} counts={locCounts} hasDates={search.hasDates} />
          </div>
        </aside>

        <section aria-live="polite">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="font-display text-3xl">{t('results.title', { place })}</h1>
              <p className="mt-1 flex items-center gap-3 text-sm text-ink-soft">
                {tn('properties', results.length)} <DemoBadge label={t('demo.data')} />
              </p>
            </div>
            <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
              <Button variant="outline" size="sm" className="lg:hidden" onClick={() => setDrawer(true)}>
                <SlidersHorizontal className="size-4" /> {t('results.filters')}
                {nActive > 0 && <span className="grid size-5 place-items-center rounded-full bg-brand-600 text-[11px] text-white">{nActive}</span>}
              </Button>
              <label className="flex items-center gap-2 text-sm">
                <span className="text-ink-soft">{t('results.sortBy')}</span>
                <select value={filters.sort} onChange={(e) => setFilters({ ...filters, sort: e.target.value as SortKey })} className="field w-auto py-1.5 pe-8 text-sm">
                  {SORTS.map((s) => <option key={s} value={s}>{t(`results.sort.${s}`)}</option>)}
                </select>
              </label>
              <div className="ms-auto flex rounded-lg border border-line bg-white p-0.5 sm:ms-0" role="group">
                {(['list', 'map'] as const).map((v) => (
                  <button key={v} onClick={() => setView(v)} aria-pressed={view === v} className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-semibold ${view === v ? 'bg-brand-600 text-white' : 'text-ink-soft hover:bg-mist'}`}>
                    {v === 'list' ? <List className="size-4" /> : <MapIcon className="size-4" />} {t(`results.${v}`)}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {results.length === 0 ? (
            <EmptyState
              icon={<SearchX className="size-6" />}
              title={t('results.emptyTitle')}
              text={t('results.emptyText')}
              action={<Button onClick={clear} disabled={nActive === 0}>{t('results.clear')}</Button>}
            />
          ) : view === 'map' ? (
            <div className="grid gap-5 xl:grid-cols-[1fr_340px]">
              <BrusselsMap pins={results} focus={hovered ?? undefined} query={query} onHover={setHovered} height="h-[420px] md:h-[600px]" />
              <div className="space-y-3 xl:max-h-[600px] xl:overflow-y-auto">
                {results.map(({ property: p, available }) => (
                  <Link key={p.id} to={`/apartments/${p.slug}?${query}`} onMouseEnter={() => setHovered(p.id)} onMouseLeave={() => setHovered(null)} className={`flex gap-3 rounded-xl border bg-white p-2.5 transition ${hovered === p.id ? 'border-brand-400 shadow-card' : 'border-line'} ${available ? '' : 'opacity-60'}`}>
                    <img src={p.images[0]} alt="" className="size-20 rounded-lg object-cover" />
                    <div className="min-w-0 text-sm">
                      <p className="truncate font-semibold">{p.name}</p>
                      <p className="text-xs text-brand-700">{t(`loc.${p.neighbourhood}.name` as 'loc.ixelles.name')}</p>
                      <p className="mt-1 text-xs text-muted">{t(`ptype.${p.type}`)}</p>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              {results.map(({ property, available }) => (
                <PropertyCard key={property.id} property={property} layout="list" available={available} query={query} checkIn={search.checkIn} checkOut={search.checkOut} />
              ))}
            </div>
          )}
        </section>
      </div>

      <Modal open={drawer} onClose={() => setDrawer(false)} title={t('results.filters')} side>
        <div className="p-5">
          <FilterPanel filters={filters} onChange={setFilters} counts={locCounts} hasDates={search.hasDates} />
        </div>
        <div className="sticky bottom-0 flex gap-3 border-t border-line bg-white p-4">
          <Button variant="outline" className="flex-1" onClick={clear}>{t('results.clear')}</Button>
          <Button className="flex-1" onClick={() => setDrawer(false)}>{t('results.apply', { n: results.length })}</Button>
        </div>
      </Modal>
    </div>
  )
}
