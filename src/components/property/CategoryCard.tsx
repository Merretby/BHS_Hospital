import { useState } from 'react'
import { Bath, BedDouble, BedSingle, Check, ChevronDown, Expand, Ruler, Users, type LucideIcon } from 'lucide-react'
import type { Category } from '../../data/details'
import { fill, useI18n } from '../../i18n'
import type { Kind } from '../../types'
import { btn, Button, ButtonLink, Img } from '../ui'

export type Bed = '' | 'double' | 'twin'
interface Props {
  category: Category
  kind: Kind
  selected: boolean
  bed: Bed
  /** Horizontal card, for a category alone in its group */
  wide?: boolean
  quote: string
  onSelect: (on: boolean, bed?: Bed) => void
  onOpen: (photoId: string) => void
}

export function CategoryCard({ category: k, kind, selected, bed, wide, quote, onSelect, onOpen }: Props) {
  const { c, d, n, room } = useI18n()
  const [photo, setPhoto] = useState(k.photos[0])
  const t = d.categories[k.id]
  const facts: [LucideIcon, string, string | undefined][] = [
    [Users, d.facts.guests, k.guests && fill(d.facts.upTo, { n: k.guests })],
    [Ruler, d.facts.size, k.sizeFrom && fill(d.facts.sizeFrom, { n: k.sizeFrom })],
    [Bath, d.facts.bathrooms, k.bathrooms && n('bathrooms', k.bathrooms)],
    [BedDouble, d.facts.beds, t.beds],
  ].map(([i, l, v]) => [i, l, v || undefined] as [LucideIcon, string, string | undefined])
  const thumbs = k.photos.slice(0, 4)
  return (
    <article id={`category-${k.id}`} className={`card flex scroll-mt-40 flex-col overflow-hidden transition-[border-color,box-shadow] duration-200 ${selected ? 'border-navy shadow-panel ring-1 ring-navy' : ''} ${wide ? 'lg:flex-row' : ''}`}>
      <div className={wide ? 'lg:flex lg:w-[56%] lg:flex-col' : ''}>
        <button type="button" onClick={() => onOpen(photo.id)} aria-label={`${c.property.openPhoto}: ${t.name}, ${room(photo.room)}`} className={`group relative block w-full overflow-hidden ${wide ? 'lg:flex-1' : ''}`}>
          <Img id={photo.id} alt={`${t.name}, ${room(photo.room)}`} sizes="(min-width: 1024px) 640px, 100vw" className={`aspect-[3/2] w-full ${wide ? 'lg:absolute lg:inset-0 lg:aspect-auto lg:h-full' : ''}`} />
          <span className="absolute bottom-3 start-3 rounded-md bg-navy/85 px-3 py-1 text-sm text-ivory">{room(photo.room)}</span>
          <span className="absolute end-3 top-3 grid size-9 place-items-center rounded-lg bg-paper/90 text-navy" aria-hidden><Expand className="size-4" strokeWidth={1.75} /></span>
        </button>
        {thumbs.length > 1 && (
          <div className="flex h-16 gap-1 pt-1 sm:h-20">
            {thumbs.map((p) => <button key={p.id} type="button" onClick={() => setPhoto(p)} aria-pressed={p.id === photo.id} aria-label={room(p.room)} className="relative flex-1 overflow-hidden outline-offset-[-3px] after:absolute after:inset-x-0 after:bottom-0 after:h-1 aria-pressed:after:bg-champagne"><Img id={p.id} alt="" sizes="160px" className={`size-full transition-opacity ${p.id === photo.id ? '' : 'opacity-75 hover:opacity-100'}`} /></button>)}
          </div>
        )}
      </div>
      <div className="flex flex-1 flex-col p-5 sm:p-7">
        <h3 className="text-2xl"><bdi>{t.name}</bdi></h3>
        <p className="mt-2">{t.text}</p>
        <dl className="mt-5 grid grid-cols-2 gap-x-6 border-t border-line text-[0.95rem] sm:grid-cols-3">
          {facts.map(([Icon, label, value], i) => (
            <div key={label} className={`border-b border-line py-3 ${i === 3 ? 'col-span-full' : i === 2 ? 'max-sm:col-span-full' : ''}`}>
              <dt className="flex items-center gap-2 text-sm text-muted"><Icon className="size-4 text-gold" strokeWidth={1.5} aria-hidden />{label}</dt>
              <dd className={`mt-0.5 ${value ? 'font-semibold text-navy' : 'text-muted'}`}>{value ?? c.common.pending}</dd>
            </div>
          ))}
        </dl>
        <details className="group border-b border-line">
          <summary className="flex min-h-12 list-none items-center justify-between gap-4 font-semibold text-navy [&::-webkit-details-marker]:hidden">{d.more[kind]}<ChevronDown className="size-4 transition-transform duration-200 group-open:rotate-180" strokeWidth={1.75} aria-hidden /></summary>
          <ul className="grid gap-x-6 gap-y-1.5 pb-4 text-[0.95rem] sm:grid-cols-2">{k.equipment.map((e) => <li key={e} className="flex items-start gap-2"><Check className="mt-1 size-4 shrink-0 text-gold" strokeWidth={1.75} aria-hidden />{d.equipment[e]}</li>)}</ul>
        </details>
        {t.note && <p className="mt-4 text-[0.95rem] text-muted">{t.note}</p>}
        {k.bedChoice && (
          <fieldset className="mt-5">
            <legend className="label">{d.bed.title}</legend>
            <div className="grid grid-cols-2 gap-2">
              {(['double', 'twin'] as const).map((b) => {
                const on = selected && bed === b
                return (
                  <button key={b} type="button" aria-pressed={on} onClick={() => onSelect(true, on ? '' : b)} className={`flex min-h-12 items-center gap-2.5 rounded-lg border px-3 py-2 text-start text-sm font-semibold leading-snug text-navy transition-colors ${on ? 'border-navy bg-champagne-soft' : 'border-[#cbc2ae] bg-white hover:border-navy'}`}>
                    {b === 'double' ? <BedDouble className="size-5 shrink-0 text-gold" strokeWidth={1.5} aria-hidden /> : <span className="flex shrink-0 text-gold" aria-hidden><BedSingle className="size-5" strokeWidth={1.5} /><BedSingle className="size-5" strokeWidth={1.5} /></span>}{d.bed[b]}
                  </button>
                )
              })}
            </div>
          </fieldset>
        )}
        <div className="mt-auto flex flex-wrap gap-3 pt-6">
          <Button tone={selected ? 'gold' : 'outline'} aria-pressed={selected} onClick={() => onSelect(!selected)} className="grow">{selected && <Check className="size-4" strokeWidth={2} aria-hidden />}{selected ? d.selected : d.select}<span className="sr-only">: {t.name}</span></Button>
          {selected && <ButtonLink to={quote} className={btn('primary', 'grow')}>{d.requestRate}</ButtonLink>}
        </div>
      </div>
    </article>
  )
}
