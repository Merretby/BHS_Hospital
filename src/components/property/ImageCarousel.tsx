import { useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useI18n } from '../../i18n'

/** Small image slider used inside property cards. */
export function ImageCarousel({ images, alt, className = '' }: { images: string[]; alt: string; className?: string }) {
  const { t } = useI18n()
  const [i, setI] = useState(0)
  const go = (d: number) => (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setI((x) => (x + d + images.length) % images.length)
  }
  const arrow = 'absolute top-1/2 -translate-y-1/2 grid size-8 place-items-center rounded-full bg-white/90 text-ink opacity-0 shadow transition group-hover:opacity-100 focus-visible:opacity-100'
  return (
    <div className={`group relative overflow-hidden bg-mist ${className}`}>
      <img src={images[i]} alt={`${alt} — ${i + 1}/${images.length}`} loading="lazy" className="size-full object-cover transition duration-500 group-hover:scale-[1.03]" />
      {images.length > 1 && (
        <>
          <button type="button" onClick={go(-1)} className={`${arrow} start-2`} aria-label={t('card.prevPhoto')}>
            <ChevronLeft className="size-4 rtl:-scale-x-100" />
          </button>
          <button type="button" onClick={go(1)} className={`${arrow} end-2`} aria-label={t('card.nextPhoto')}>
            <ChevronRight className="size-4 rtl:-scale-x-100" />
          </button>
          <div className="absolute inset-x-0 bottom-2 flex justify-center gap-1.5" aria-hidden>
            {images.map((_, k) => <span key={k} className={`h-1.5 rounded-full transition-all ${k === i ? 'w-4 bg-white' : 'w-1.5 bg-white/60'}`} />)}
          </div>
        </>
      )}
    </div>
  )
}
