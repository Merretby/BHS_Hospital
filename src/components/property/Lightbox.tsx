import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { ChevronLeft, ChevronRight, X } from 'lucide-react'
import { useI18n } from '../../i18n'

export function Lightbox({ images, start, title, onClose }: { images: string[]; start: number; title: string; onClose: () => void }) {
  const { t, dir } = useI18n()
  const [i, setI] = useState(start)
  const go = (d: number) => setI((x) => (x + d + images.length) % images.length)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      // arrow keys follow the reading direction
      if (e.key === 'ArrowRight') go(dir === 'rtl' ? -1 : 1)
      if (e.key === 'ArrowLeft') go(dir === 'rtl' ? 1 : -1)
    }
    document.addEventListener('keydown', onKey)
    const o = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = o
    }
  }) // re-binds with latest i/dir
  return createPortal(
    <div className="fixed inset-0 z-[90] flex flex-col bg-black/95 text-white" role="dialog" aria-modal="true" aria-label={t('details.gallery')}>
      <div className="flex items-center justify-between px-4 py-3 sm:px-6">
        <div className="min-w-0">
          <p className="truncate font-semibold">{title}</p>
          <p className="text-sm text-white/60">{t('details.photoOf', { i: i + 1, n: images.length })}</p>
        </div>
        <button onClick={onClose} className="rounded-full p-2 hover:bg-white/10" aria-label={t('details.closeGallery')} autoFocus>
          <X className="size-6" />
        </button>
      </div>
      <div className="relative flex flex-1 items-center justify-center px-4 pb-4 sm:px-16">
        <img key={i} src={images[i]} alt={`${title} — ${i + 1}`} className="animate-fade-in max-h-[72vh] max-w-full rounded-lg object-contain" />
        <button onClick={() => go(-1)} className="absolute start-2 top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-white/10 hover:bg-white/20 sm:start-4" aria-label={t('common.previous')}>
          <ChevronLeft className="size-6 rtl:-scale-x-100" />
        </button>
        <button onClick={() => go(1)} className="absolute end-2 top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-white/10 hover:bg-white/20 sm:end-4" aria-label={t('common.next')}>
          <ChevronRight className="size-6 rtl:-scale-x-100" />
        </button>
      </div>
      <div className="flex justify-center gap-2 overflow-x-auto px-4 pb-5">
        {images.map((src, k) => (
          <button key={k} onClick={() => setI(k)} className={`h-14 w-20 shrink-0 overflow-hidden rounded-md ring-2 transition ${k === i ? 'ring-white' : 'opacity-50 ring-transparent hover:opacity-90'}`} aria-label={t('details.photoOf', { i: k + 1, n: images.length })} aria-current={k === i}>
            <img src={src} alt="" className="size-full object-cover" />
          </button>
        ))}
      </div>
    </div>,
    document.body,
  )
}
