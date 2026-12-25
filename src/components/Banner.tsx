import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Pause, Play } from 'lucide-react'
import { fill, useI18n } from '../i18n'
import type { LiveSlide } from '../i18n/dicts'
import { isForeign, isOfficial, ownerOf } from '../data/media'
import { findProperty } from '../data/properties'
import { useReducedMotion } from '../hooks/useReducedMotion'
import { Img, L } from './ui'

const MOVE = 700

/** Homepage pictures chosen in the admin. They always travel to the left, and the last one leads back to the first. */
export function Banner({ slides, seconds, className = '' }: { slides: LiveSlide[]; seconds: number; className?: string }) {
  const { c, lang, nameOf, room } = useI18n()
  const still = useReducedMotion()
  const n = slides.length
  // Position n is a copy of the first picture, so the last one can also leave to the left
  const [at, setAt] = useState({ i: 0, slide: true })
  const [stopped, setStopped] = useState<boolean>()
  const [held, setHeld] = useState(false)
  const [ready, setReady] = useState(false)
  const touch = useRef<number>(undefined)
  const paused = stopped ?? still
  const many = n > 1
  const i = at.i > n ? 0 : at.i
  const now = i % n

  // The other pictures wait until the page has loaded the first one
  useEffect(() => { const t = setTimeout(() => setReady(true), 800); return () => clearTimeout(t) }, [])
  useEffect(() => {
    if (!many || paused || held) return
    const t = setInterval(() => { if (!document.hidden) setAt((x) => (x.i >= n ? x : { i: x.i + 1, slide: true })) }, seconds * 1000)
    return () => clearInterval(t)
  }, [many, paused, held, seconds, n, now])
  useEffect(() => {
    if (!many || i !== n) return
    const t = setTimeout(() => setAt({ i: 0, slide: false }), MOVE + 50)
    return () => clearTimeout(t)
  }, [many, i, n])

  /** Jumps to the twin position without moving, then slides from there. */
  const jump = (from: number, to: number) => { setAt({ i: from, slide: false }); requestAnimationFrame(() => requestAnimationFrame(() => setAt({ i: to, slide: true }))) }
  const next = () => (i === n ? jump(0, 1) : setAt({ i: i + 1, slide: true }))
  const back = () => (now === 0 ? jump(n, n - 1) : setAt({ i: now - 1, slide: true }))

  const label = (link: string) => {
    const slug = /^\/accommodation\/(.+)$/.exec(link)?.[1]
    if (slug) { const p = findProperty(slug); return p && nameOf(p) }
    return ({ '/accommodation': c.nav.accommodation, '/accommodation?kind=apartment': c.home.apartments.title, '/accommodation?kind=hotel': c.home.hotels.title, '/who-we-serve': c.nav.who, '/our-services': c.nav.services, '/about-us': c.nav.about, '/contact': c.common.requestQuote } as Record<string, string>)[link]
  }
  const alt = (s: LiveSlide) => {
    const owner = findProperty(ownerOf(s.image) ?? '')
    return owner ? `${nameOf(owner)}, ${room(s.room)}` : isOfficial(s.image) ? room(s.room) : `${room(s.room)} (${c.common.representative})`
  }
  const picture = (s: LiveSlide, k: number) => {
    const name = label(s.link)
    const slug = s.link.split('/accommodation/')[1]
    // A photo of somewhere else must not pass for the property it links to
    const other = !!slug && (!isOfficial(s.image) || isForeign(s.image, slug))
    return (
      <div key={k === n ? 'copy' : s.id} inert={k !== i} className="relative h-full w-full shrink-0">
        {(k === 0 || ready) && <Img id={s.image} eager={k === 0 ? true : 'low'} sizes="(min-width: 1024px) 56vw, 100vw" alt={alt(s)} className="absolute inset-0 size-full" />}
        {name && <L to={s.link} draggable={false} className="group absolute inset-0 outline-none">
          <span className="absolute bottom-3 start-3 flex max-w-[calc(100%-12.25rem)] items-center gap-2.5 rounded-lg bg-paper px-3.5 py-2 text-[0.95rem] font-semibold leading-snug text-navy shadow-card transition-colors group-hover:bg-champagne-soft group-focus-visible:outline-2 group-focus-visible:outline-offset-2 group-focus-visible:outline-gold lg:bottom-32 lg:start-6"><span>{name}{other && <span className="block text-sm font-normal text-muted">{c.common.representative}</span>}</span><ArrowRight className="size-4 shrink-0 text-gold rtl:-scale-x-100" strokeWidth={1.75} aria-hidden /></span>
        </L>}
      </div>
    )
  }
  const b = 'grid size-10 place-items-center rounded-md text-navy transition-colors hover:bg-champagne-soft'
  return (
    <div role={many ? 'group' : undefined} aria-roledescription={many ? 'carousel' : undefined} aria-label={many ? c.common.slides : undefined} className={`overflow-hidden ${className}`}
      onFocus={(e) => e.target.matches(':focus-visible') && setHeld(true)} onBlur={() => setHeld(false)}
      onTouchStart={(e) => { touch.current = e.touches[0].clientX }} onTouchEnd={(e) => { const by = e.changedTouches[0].clientX - (touch.current ?? 0); if (many && Math.abs(by) > 45) (by < 0 ? next : back)() }}>
      {/* Left in every language, also in Arabic */}
      <div dir="ltr" className="flex h-full" style={{ transform: `translateX(${-100 * i}%)`, transition: at.slide && !still ? `transform ${MOVE}ms cubic-bezier(.4,0,.2,1)` : 'none' }}>
        {[...slides, ...(many ? [slides[0]] : [])].map((s, k) => <div key={k === n ? 'copy' : s.id} dir={lang === 'ar' ? 'rtl' : 'ltr'} className="contents">{picture(s, k)}</div>)}
      </div>
      {many && <div className="absolute bottom-3 end-3 lg:bottom-32 lg:end-6"><div dir="ltr" className="flex items-center rounded-lg bg-paper p-0.5 shadow-card">
        <button type="button" className={b} aria-label={c.common.previous} onClick={back}><ArrowLeft className="size-4" strokeWidth={1.75} /></button>
        <span className="min-w-9 text-center text-sm tabular-nums text-navy"><span className="sr-only">{fill(c.common.slideOf, { a: now + 1, b: n })}</span><span aria-hidden>{now + 1}/{n}</span></span>
        <button type="button" className={b} aria-label={c.common.next} onClick={next}><ArrowRight className="size-4" strokeWidth={1.75} /></button>
        <button type="button" className={b} aria-label={paused ? c.common.slidePlay : c.common.slidePause} onClick={() => setStopped(!paused)}>{paused ? <Play className="size-4" strokeWidth={1.75} /> : <Pause className="size-4" strokeWidth={1.75} />}</button>
      </div></div>}
    </div>
  )
}
