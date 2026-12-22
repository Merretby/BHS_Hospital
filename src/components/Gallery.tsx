import { Images } from 'lucide-react'
import { fill, useI18n } from '../i18n'
import { isOfficial, isThonPhoto } from '../data/media'
import type { Photo } from '../types'
import { Img } from './ui'

/** Swipeable strip on phones, mosaic on larger screens. Opening is handled by the page's lightbox. */
export function Gallery({ photos, name, onOpen }: { photos: Photo[]; name: string; onOpen: (id: string) => void }) {
  const { c, d, room } = useI18n()
  const layout = photos.length >= 5 ? 'md:grid-cols-4 md:grid-rows-2' : photos.length === 1 ? 'md:grid-cols-1' : photos.length === 2 ? 'md:grid-cols-3' : 'md:grid-cols-3 md:grid-rows-2'
  return (
    <section id="gallery" aria-label={`${c.property.gallery}: ${name}`}>
      <div className="relative">
        <div className={`-mx-5 flex snap-x snap-mandatory gap-2 overflow-x-auto px-5 [scrollbar-width:none] sm:-mx-8 sm:px-8 md:mx-0 md:grid md:h-[34rem] md:overflow-hidden md:rounded-2xl md:px-0 ${layout}`}>
          {photos.slice(0, 5).map((p, i) => (
            <button key={p.id} type="button" onClick={() => onOpen(p.id)} aria-label={`${c.property.openPhoto}: ${room(p.room)}`} className={`group relative aspect-[4/3] shrink-0 snap-center overflow-hidden rounded-xl md:aspect-auto md:min-h-0 md:w-auto md:rounded-none ${photos.length === 1 ? 'w-full' : 'w-[86%]'} ${i === 0 && photos.length > 1 ? `md:col-span-2 ${photos.length > 2 ? 'md:row-span-2' : ''}` : ''}`}>
              <Img id={p.id} alt="" sizes={i === 0 ? '(min-width: 768px) 60vw, 90vw' : '(min-width: 768px) 25vw, 90vw'} className="absolute inset-0 size-full transition-transform duration-500 ease-out group-hover:scale-[1.02]" />
              <span className="absolute bottom-3 start-3 rounded-md bg-navy/85 px-3 py-1 text-sm text-ivory">{room(p.room)}</span>
            </button>
          ))}
        </div>
        {photos.length > 1 && <button type="button" onClick={() => onOpen(photos[0].id)} className="flex min-h-11 items-center gap-2 rounded-lg border border-line bg-paper px-4 text-sm font-semibold text-navy shadow-card transition-colors hover:border-navy max-md:mt-3 md:absolute md:end-4 md:top-4"><Images className="size-4" strokeWidth={1.75} aria-hidden />{fill(d.viewAll, { n: photos.length })}</button>}
      </div>
      {(photos.every((p) => isThonPhoto(p.id)) || !photos.every((p) => isOfficial(p.id))) && <p className="mt-3 text-sm text-muted">{photos.every((p) => isThonPhoto(p.id)) ? d.credit : c.common.representativeNote}</p>}
    </section>
  )
}
