import { useId, useMemo, useRef, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Briefcase, CalendarDays, MapPin, Search, Users } from 'lucide-react'
import { useI18n } from '../../i18n'
import { LOCATIONS } from '../../data/locations'
import { DESTINATION_ALL, searchToQuery } from '../../utils/search'
import { nightsBetween, todayISO } from '../../utils/dates'
import type { SearchParams } from '../../types'
import { useClickOutside } from '../../hooks/useClickOutside'
import { useMediaQuery } from '../../hooks/useMediaQuery'
import { DateRangeCalendar } from './DateRangeCalendar'
import { Counter } from '../ui/Counter'
import { Modal } from '../ui/Modal'
import { Button } from '../ui/Button'

export const CORP_KEY = 'bhs.search.corporate'
export const MAX_PER_UNIT = 6

interface Props {
  initial: SearchParams
  variant?: 'hero' | 'bar'
  onSubmitted?: () => void
}

export function SearchBar({ initial, variant = 'hero', onSubmitted }: Props) {
  const { t, tn, date } = useI18n()
  const navigate = useNavigate()
  const uid = useId()
  const isDesktop = useMediaQuery('(min-width: 1024px)')

  const [destination, setDestination] = useState(initial.destination || DESTINATION_ALL)
  const destLabel = (id: string) => (id === DESTINATION_ALL ? t('search.brussels') : `${t(`loc.${id}.name` as 'loc.ixelles.name')}, ${t('search.brussels')}`)
  const [query, setQuery] = useState(() => destLabel(initial.destination || DESTINATION_ALL))
  const [destOpen, setDestOpen] = useState(false)
  const [active, setActive] = useState(0)

  const [checkIn, setCheckIn] = useState(initial.checkIn)
  const [checkOut, setCheckOut] = useState(initial.checkOut)
  const [datesOpen, setDatesOpen] = useState(false)

  const [adults, setAdults] = useState(initial.adults)
  const [children, setChildren] = useState(initial.children)
  const [rooms, setRooms] = useState(initial.rooms)
  const [guestsOpen, setGuestsOpen] = useState(false)

  const savedCorp = (() => {
    try {
      return JSON.parse(sessionStorage.getItem(CORP_KEY) ?? '{}') as { company?: string; businessEmail?: string }
    } catch {
      return {}
    }
  })()
  const [work, setWork] = useState(initial.work)
  const [company, setCompany] = useState(savedCorp.company ?? '')
  const [businessEmail, setBusinessEmail] = useState(savedCorp.businessEmail ?? '')
  const [errors, setErrors] = useState<Record<string, string>>({})

  const destRef = useRef<HTMLDivElement>(null)
  const datesRef = useRef<HTMLDivElement>(null)
  const guestsRef = useRef<HTMLDivElement>(null)
  useClickOutside(destRef, () => setDestOpen(false), destOpen)
  useClickOutside(datesRef, () => setDatesOpen(false), datesOpen && isDesktop)
  useClickOutside(guestsRef, () => setGuestsOpen(false), guestsOpen)

  const options = useMemo(() => {
    const all = [{ id: DESTINATION_ALL, label: t('search.brussels'), sub: t('search.allNeighbourhoods') }, ...LOCATIONS.map((l) => ({ id: l.id as string, label: t(`loc.${l.id}.name` as 'loc.ixelles.name'), sub: t('search.neighbourhood') }))]
    const q = query.trim().toLocaleLowerCase()
    const norm = (s: string) => s.toLocaleLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    if (!q || q === norm(destLabel(destination))) return all
    return all.filter((o) => norm(`${o.label} ${o.sub} ${o.id}`).includes(norm(q)) || norm('brussels bruxelles brussel بروكسل').includes(norm(q)))
  }, [query, t, destination]) // destLabel derives from t

  const choose = (id: string) => {
    setDestination(id)
    setQuery(destLabel(id))
    setDestOpen(false)
    setErrors((e) => ({ ...e, destination: '' }))
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const errs: Record<string, string> = {}
    const exact = options.find((o) => destLabel(o.id).toLocaleLowerCase() === query.trim().toLocaleLowerCase())
    let dest = destination
    if (query.trim() !== destLabel(destination)) {
      if (exact) dest = exact.id
      else errs.destination = t('errors.destination')
    }
    if (!checkIn || !checkOut) errs.dates = t('errors.dates')
    else if (checkIn < todayISO()) errs.dates = t('errors.past')
    else if (nightsBetween(checkIn, checkOut) < 1) errs.dates = t('errors.checkoutAfter')
    if (Math.ceil((adults + children) / rooms) > MAX_PER_UNIT) errs.guests = t('errors.capacityTotal', { n: MAX_PER_UNIT })
    if (work && businessEmail && !/^\S+@\S+\.\S+$/.test(businessEmail)) errs.businessEmail = t('errors.email')
    setErrors(errs)
    if (Object.values(errs).some(Boolean)) return
    try {
      if (work) sessionStorage.setItem(CORP_KEY, JSON.stringify({ company, businessEmail }))
      else sessionStorage.removeItem(CORP_KEY)
    } catch {
      /* ignore */
    }
    navigate(`/search?${searchToQuery({ destination: dest, checkIn, checkOut, adults, children, rooms, work })}`)
    onSubmitted?.()
  }

  const guestsSummary = t('search.summaryGuests', { adults: tn('adults', adults), children: tn('children', children), units: tn('units', rooms) })
  const datesSummary = checkIn && checkOut ? `${date(checkIn, 'weekday')} — ${date(checkOut, 'weekday')}` : checkIn ? `${date(checkIn, 'weekday')} — ${t('search.addDate')}` : ''

  const fieldBtn = 'flex h-14 w-full items-center gap-3 rounded-lg bg-white px-3.5 text-start transition hover:bg-mist/70 focus-visible:ring-2 focus-visible:ring-brand-300'
  const hero = variant === 'hero'

  const calendar = (
    <DateRangeCalendar
      months={isDesktop ? 2 : 1}
      checkIn={checkIn}
      checkOut={checkOut}
      onChange={(a, b) => {
        setCheckIn(a)
        setCheckOut(b)
        setErrors((e) => ({ ...e, dates: '' }))
        if (a && b && isDesktop) setDatesOpen(false)
      }}
    />
  )

  return (
    <form onSubmit={submit} noValidate className={hero ? 'rounded-2xl bg-white p-2.5 shadow-lift ring-1 ring-black/5' : ''} aria-label={t('search.search')}>
      <div className={`grid gap-2 ${hero ? 'lg:grid-cols-[1.35fr_1.4fr_1.25fr_auto]' : 'lg:grid-cols-[1.2fr_1.4fr_1.2fr_auto]'} ${hero ? '' : 'rounded-xl bg-leaf-500/90 p-1.5'}`}>
        {/* Destination */}
        <div ref={destRef} className="relative">
          <label htmlFor={`${uid}-dest`} className={`${fieldBtn} cursor-text ${errors.destination ? 'ring-2 ring-red-400' : ''}`}>
            <MapPin className="size-5 shrink-0 text-brand-600" aria-hidden />
            <span className="min-w-0 flex-1">
              <span className="block text-xs font-semibold text-muted">{t('search.destination')}</span>
              <input
                id={`${uid}-dest`}
                role="combobox"
                aria-expanded={destOpen}
                aria-controls={`${uid}-dest-list`}
                aria-autocomplete="list"
                autoComplete="off"
                value={query}
                placeholder={t('search.destinationPlaceholder')}
                onFocus={(e) => {
                  setDestOpen(true)
                  e.target.select()
                }}
                onChange={(e) => {
                  setQuery(e.target.value)
                  setDestOpen(true)
                  setActive(0)
                }}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowDown') {
                    e.preventDefault()
                    setActive((a) => Math.min(options.length - 1, a + 1))
                  } else if (e.key === 'ArrowUp') {
                    e.preventDefault()
                    setActive((a) => Math.max(0, a - 1))
                  } else if (e.key === 'Enter' && destOpen && options[active]) {
                    e.preventDefault()
                    choose(options[active].id)
                  }
                }}
                className="block w-full truncate bg-transparent text-[15px] font-semibold text-ink outline-none placeholder:font-normal placeholder:text-muted"
              />
            </span>
          </label>
          {destOpen && (
            <ul id={`${uid}-dest-list`} role="listbox" className="animate-fade-in absolute inset-x-0 top-full z-40 mt-2 max-h-80 overflow-auto rounded-xl border border-line bg-white p-1.5 shadow-lift lg:w-[22rem]">
              {options.length === 0 && <li className="px-3 py-3 text-sm text-muted">{t('search.noMatch')}</li>}
              {options.map((o, i) => (
                <li key={o.id} role="option" aria-selected={i === active}>
                  <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => choose(o.id)} onMouseEnter={() => setActive(i)} className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-start ${i === active ? 'bg-brand-50' : ''}`}>
                    <MapPin className="size-4 shrink-0 text-muted" aria-hidden />
                    <span>
                      <span className="block text-sm font-semibold text-ink">{o.label}</span>
                      <span className="block text-xs text-muted">{o.sub}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {errors.destination && <p className="mt-1 px-1 text-xs font-medium text-red-600" role="alert">{errors.destination}</p>}
        </div>

        {/* Dates */}
        <div ref={datesRef} className="relative">
          <button type="button" className={`${fieldBtn} ${errors.dates ? 'ring-2 ring-red-400' : ''}`} onClick={() => setDatesOpen((o) => !o)} aria-expanded={datesOpen}>
            <CalendarDays className="size-5 shrink-0 text-brand-600" aria-hidden />
            <span className="min-w-0">
              <span className="block text-xs font-semibold text-muted">{t('search.checkIn')} — {t('search.checkOut')}</span>
              <span className={`block truncate text-[15px] ${datesSummary ? 'font-semibold text-ink' : 'text-muted'}`}>{datesSummary || t('search.addDate')}</span>
            </span>
          </button>
          {datesOpen && isDesktop && (
            <div className="animate-fade-in absolute start-0 top-full z-40 mt-2 w-[42rem] rounded-2xl border border-line bg-white p-5 shadow-lift">
              {calendar}
              <div className="mt-4 flex justify-between border-t border-line pt-4">
                <Button variant="ghost" size="sm" onClick={() => { setCheckIn(''); setCheckOut('') }}>{t('calendar.clear')}</Button>
                <Button size="sm" onClick={() => setDatesOpen(false)}>{t('calendar.done')}</Button>
              </div>
            </div>
          )}
          {!isDesktop && (
            <Modal open={datesOpen} onClose={() => setDatesOpen(false)} title={t('search.dates')}>
              <div className="p-5">{calendar}</div>
              <div className="sticky bottom-0 flex justify-between border-t border-line bg-white p-4">
                <Button variant="ghost" size="sm" onClick={() => { setCheckIn(''); setCheckOut('') }}>{t('calendar.clear')}</Button>
                <Button size="sm" onClick={() => setDatesOpen(false)}>{t('calendar.done')}</Button>
              </div>
            </Modal>
          )}
          {errors.dates && <p className="mt-1 px-1 text-xs font-medium text-red-600" role="alert">{errors.dates}</p>}
        </div>

        {/* Guests */}
        <div ref={guestsRef} className="relative">
          <button type="button" className={`${fieldBtn} ${errors.guests ? 'ring-2 ring-red-400' : ''}`} onClick={() => setGuestsOpen((o) => !o)} aria-expanded={guestsOpen}>
            <Users className="size-5 shrink-0 text-brand-600" aria-hidden />
            <span className="min-w-0">
              <span className="block text-xs font-semibold text-muted">{t('search.guests')}</span>
              <span className="block truncate text-[15px] font-semibold text-ink">{guestsSummary}</span>
            </span>
          </button>
          {guestsOpen && (
            <div className="animate-fade-in absolute inset-x-0 top-full z-40 mt-2 rounded-2xl border border-line bg-white px-5 py-2 shadow-lift lg:start-auto lg:end-0 lg:w-80">
              <Counter id={`${uid}-a`} label={t('search.adults')} hint={t('search.adultsHint')} value={adults} min={1} max={16} onChange={setAdults} />
              <Counter id={`${uid}-c`} label={t('search.children')} hint={t('search.childrenHint')} value={children} min={0} max={10} onChange={setChildren} />
              <Counter id={`${uid}-r`} label={t('search.rooms')} hint={t('search.roomsHint')} value={rooms} min={1} max={5} onChange={setRooms} />
              <div className="border-t border-line py-3 text-end">
                <Button size="sm" onClick={() => { setGuestsOpen(false); setErrors((e) => ({ ...e, guests: '' })) }}>{t('calendar.done')}</Button>
              </div>
            </div>
          )}
          {errors.guests && <p className="mt-1 px-1 text-xs font-medium text-red-600" role="alert">{errors.guests}</p>}
        </div>

        <Button type="submit" size="lg" className="h-14 lg:px-8">
          <Search className="size-5" aria-hidden />
          {t('search.search')}
        </Button>
      </div>

      {/* Work travel */}
      <div className={`px-2 pt-3 ${hero ? 'pb-1' : 'pb-0'}`}>
        <label className={`inline-flex cursor-pointer items-center gap-2.5 text-sm font-medium ${hero ? 'text-ink' : 'text-ink'}`}>
          <input type="checkbox" checked={work} onChange={(e) => setWork(e.target.checked)} className="size-4.5 rounded border-line accent-brand-600" />
          <Briefcase className="size-4 text-brand-600" aria-hidden />
          {t('search.work')}
        </label>
        {work && (
          <div className="animate-fade-in mt-3 grid gap-3 rounded-xl bg-brand-50/70 p-3 sm:grid-cols-2">
            <div>
              <label htmlFor={`${uid}-co`} className="field-label text-xs">{t('search.company')} <span className="font-normal text-muted">({t('common.optional')})</span></label>
              <input id={`${uid}-co`} className="field" value={company} onChange={(e) => setCompany(e.target.value)} placeholder={t('search.companyPlaceholder')} />
            </div>
            <div>
              <label htmlFor={`${uid}-be`} className="field-label text-xs">{t('search.businessEmail')} <span className="font-normal text-muted">({t('common.optional')})</span></label>
              <input id={`${uid}-be`} type="email" className={`field ${errors.businessEmail ? 'field-error' : ''}`} value={businessEmail} onChange={(e) => setBusinessEmail(e.target.value)} placeholder="name@company.com" dir="ltr" />
              {errors.businessEmail && <p className="mt-1 text-xs font-medium text-red-600">{errors.businessEmail}</p>}
            </div>
            <p className="text-xs text-ink-soft sm:col-span-2">{t('search.workHint')}</p>
          </div>
        )}
      </div>
    </form>
  )
}
