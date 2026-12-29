import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { locale, tx } from '../admin/i18n'
import { propertyName } from '../clients/parts'
import { allowed } from '../clients/portal'
import { day, today } from '../clients/schema'
import { fromISO, toISO } from '../utils/dates'
import { Title, type Screen } from './kit'
import { itemsOf, NewButton, ViewSwitch, type Item } from './stays'

/** Colour and wording always go together: the legend and the list name each state. */
const LOOK: Record<Item['group'], { label: string; bar: string }> = {
  answer: { label: 'Votre réponse est attendue', bar: 'bg-[#a35f0c]' },
  waiting: { label: 'Demande en cours', bar: 'bg-[#4461cf]' },
  confirmed: { label: 'Séjour confirmé', bar: 'bg-[#1c7a45]' },
  past: { label: 'Séjour terminé', bar: 'bg-[#6a7682]' },
}
const place = (i: Item) => (i.stay.property ? propertyName(i.stay.property) : tx('Logement à choisir'))
const open = (i: Item) => `/espace-client/sejours?voir=${i.id}`

/** The client's own stays and requests. It never shows whether a place is free. */
export function StayCalendar({ a, v, title }: Screen) {
  const now = today()
  const [month, setMonth] = useState(() => { const d = fromISO(now); return new Date(d.getFullYear(), d.getMonth(), 1) })
  const move = (n: number) => setMonth(new Date(month.getFullYear(), month.getMonth() + n, 1))
  const items = itemsOf(a, v).filter((i) => (i.booking ?? i.request)!.status !== 'cancelled')
  const lead = (month.getDay() + 6) % 7
  const size = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()
  const at = (n: number) => new Date(month.getFullYear(), month.getMonth(), 1 - lead + n)
  const weeks = Array.from({ length: Math.ceil((lead + size) / 7) }, (_, w) => Array.from({ length: 7 }, (_, n) => at(w * 7 + n)))
  const [first, last] = [toISO(month), toISO(new Date(month.getFullYear(), month.getMonth(), size))]
  const shown = items.filter((i) => i.stay.checkIn <= last && i.stay.checkOut >= first)
  const weekday = new Intl.DateTimeFormat(locale(), { weekday: 'short' })
  const turn = 'grid size-11 place-items-center rounded-lg bg-white text-gold shadow-[0_1px_3px_rgb(17_46_70/0.07)] hover:bg-champagne-soft'
  const Arrow = ({ back }: { back?: boolean }) => { const Icon = back ? ChevronLeft : ChevronRight; return <Icon className="size-5 rtl:-scale-x-100" strokeWidth={2} aria-hidden /> }
  return (
    <>
      <Title title={title} lead="Vos séjours et vos demandes, mois par mois." action={allowed(a, 'requests') && <span className="lg:hidden"><NewButton /></span>} />
      <ViewSwitch />
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-[1.35rem] first-letter:uppercase" aria-live="polite">{new Intl.DateTimeFormat(locale(), { month: 'long', year: 'numeric' }).format(month)}</h2>
        <div className="flex items-center gap-2"><button type="button" className={turn} aria-label={tx('Mois précédent')} onClick={() => move(-1)}><Arrow back /></button><button type="button" className={`${turn} w-auto! px-4 font-semibold text-navy!`} onClick={() => setMonth(new Date(fromISO(now).getFullYear(), fromISO(now).getMonth(), 1))}>{tx('Aujourd’hui')}</button><button type="button" className={turn} aria-label={tx('Mois suivant')} onClick={() => move(1)}><Arrow /></button></div>
      </div>
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_18rem]">
        {/* The list beside it says the same in words, so the grid is left out for screen readers */}
        <section className="overflow-clip rounded-xl border border-line bg-white p-2 sm:p-5" aria-hidden>
          <div className="grid grid-cols-7 border-b border-line pb-2.5 text-center text-sm font-semibold text-navy max-sm:text-xs">{weeks[0].map((d) => <span key={d.getDay()} className={d.getDay() === 0 ? 'text-[#c8323c]' : ''}>{weekday.format(d)}</span>)}</div>
          {weeks.map((days) => {
            const [from, to] = [toISO(days[0]), toISO(days[6])]
            return (
              <div key={from} className="relative border-b border-line last:border-0">
                <div className="absolute inset-0 grid grid-cols-7">{days.map((d) => { const iso = toISO(d); return <span key={iso} className="border-e border-line p-1 text-end text-sm last:border-0"><span className={`inline-grid h-6 min-w-6 place-items-center rounded px-1 tabular-nums ${iso === now ? 'bg-[#c8323c] font-semibold text-white' : d.getMonth() === month.getMonth() ? 'bg-ivory text-navy' : 'text-[#8c98a3]'}`}>{d.getDate()}</span></span> })}</div>
                <div className="pointer-events-none relative grid min-h-14 grid-flow-dense auto-rows-min grid-cols-7 gap-y-1 pb-2 pt-9 sm:min-h-24">
                  {items.filter((i) => i.stay.checkIn <= to && i.stay.checkOut >= from).map((i) => {
                    const [starts, ends] = [i.stay.checkIn >= from, i.stay.checkOut <= to]
                    const col = (iso: string) => (fromISO(iso).getDay() + 6) % 7
                    return <Link key={i.id} tabIndex={-1} to={open(i)} title={place(i)} style={{ gridColumn: `${starts ? col(i.stay.checkIn) + 1 : 1} / ${(ends ? col(i.stay.checkOut) : 6) + 2}` }} className={`pointer-events-auto block truncate text-xs font-semibold leading-6 text-white max-sm:h-2 max-sm:text-[0px] sm:px-2 ${LOOK[i.group].bar} ${starts ? 'ms-0.5 rounded-s' : ''} ${ends ? 'me-0.5 rounded-e' : ''}`}>{place(i)}</Link>
                  })}
                </div>
              </div>
            )
          })}
          <ul className="flex flex-wrap gap-x-5 gap-y-1.5 border-t border-line px-1 pt-3.5 text-sm">{(Object.keys(LOOK) as Item['group'][]).map((g) => <li key={g} className="flex items-center gap-2"><span className={`size-3 rounded-sm ${LOOK[g].bar}`} />{tx(LOOK[g].label)}</li>)}</ul>
        </section>
        <section className="rounded-xl border border-line bg-white p-5"><h2 className="text-[1.1rem]">{tx('Séjours et demandes du mois')}</h2>
          {shown.length ? <ul className="mt-2 divide-y divide-line">{shown.map((i) => <li key={i.id}><Link to={open(i)} className="group flex gap-3 py-3.5"><span className={`w-1 shrink-0 rounded-full ${LOOK[i.group].bar}`} aria-hidden /><span className="min-w-0"><span className="block font-semibold leading-snug text-navy group-hover:underline">{place(i)}</span><span className="mt-0.5 block text-sm text-navy">{tx('Du {from} au {to}', { from: day(i.stay.checkIn), to: day(i.stay.checkOut) })}</span><span className="block text-sm text-muted">{tx(LOOK[i.group].label)}</span></span></Link></li>)}</ul> : <p className="mt-2">{tx('Aucun séjour et aucune demande ce mois.')}</p>}
        </section>
      </div>
    </>
  )
}
