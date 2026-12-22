import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ChevronLeft, ChevronRight, X } from 'lucide-react'
import { fill, useI18n } from '../i18n'
import { isOfficial, photoSrc } from '../data/media'
import type { Photo } from '../types'

/** Full-screen gallery in a native <dialog>: arrows, swipe, thumbnails, Escape. Returns the opener and the element to render. */
export function useLightbox(photos: Photo[]): { open: (id: string) => void; lightbox: ReactNode } {
  const { c, d, dir, room } = useI18n()
  const [index, setIndex] = useState(0)
  const dialog = useRef<HTMLDialogElement>(null)
  const strip = useRef<HTMLDivElement>(null)
  const touch = useRef(0)
  const move = (step: number) => setIndex((i) => (i + step + photos.length) % photos.length)
  const visual = (step: number) => move(dir === 'rtl' ? -step : step)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!dialog.current?.open) return
      if (e.key === 'ArrowRight') visual(1)
      if (e.key === 'ArrowLeft') visual(-1)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  })
  useEffect(() => {
    if (dialog.current?.open) strip.current?.children[index]?.scrollIntoView({ block: 'nearest', inline: 'center' })
  }, [index])
  const open = (id: string) => {
    setIndex(Math.max(0, photos.findIndex((p) => p.id === id)))
    dialog.current?.showModal()
  }
  const p = photos[index] ?? photos[0]
  const caption = [p.category && d.categories[p.category]?.name, room(p.room)].filter(Boolean).join(', ')
  const official = isOfficial(p.id)
  const nav = 'grid size-12 shrink-0 place-items-center rounded-lg border border-ivory/40 bg-navy-deep/60 text-ivory transition-colors hover:bg-ivory hover:text-navy'
  const lightbox = (
    <dialog ref={dialog} aria-label={c.property.gallery} className="m-auto h-dvh max-h-none w-dvw max-w-none bg-navy-deep p-4 text-ivory sm:p-6">
      <div className="flex h-full flex-col gap-4">
        <div className="flex items-center justify-between gap-4">
          <p aria-live="polite"><bdi className="font-semibold">{caption}</bdi>{!official && ` (${c.common.representative})`}<span className="block text-sm text-ivory/70">{fill(c.property.photoOf, { n: index + 1, total: photos.length })}</span></p>
          <button type="button" className={nav} onClick={() => dialog.current?.close()} aria-label={c.common.close}><X className="size-5" /></button>
        </div>
        <div
          className="relative min-h-0 flex-1 touch-pan-y" onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
          onTouchEnd={(e) => {
            const dx = e.changedTouches[0].clientX - touch.current
            if (Math.abs(dx) > 48) visual(dx < 0 ? 1 : -1)
          }}
        >
          <img src={photoSrc(p.id, 1600)} loading="lazy" alt={caption} className="absolute inset-0 size-full object-contain" />
          {photos.length > 1 && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-between *:pointer-events-auto">
              <button type="button" className={nav} onClick={() => move(-1)} aria-label={c.common.previous}><ChevronLeft className="rtl:-scale-x-100" /></button>
              <button type="button" className={nav} onClick={() => move(1)} aria-label={c.common.next}><ChevronRight className="rtl:-scale-x-100" /></button>
            </div>
          )}
        </div>
        {photos.length > 1 && (
          <div ref={strip} className="flex gap-2 overflow-x-auto pb-1 max-sm:hidden">
            {photos.map((x, i) => (
              <button key={x.id} type="button" onClick={() => setIndex(i)} aria-current={i === index ? 'true' : undefined} aria-label={fill(c.property.photoOf, { n: i + 1, total: photos.length })} className={`h-14 w-20 shrink-0 overflow-hidden rounded border-2 ${i === index ? 'border-champagne' : 'border-transparent opacity-60 hover:opacity-100'}`}>
                <img src={photoSrc(x.id)} loading="lazy" alt="" className="size-full object-cover" />
              </button>
            ))}
          </div>
        )}
      </div>
    </dialog>
  )
  return { open, lightbox }
}
