import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from 'react'
import { Link, type LinkProps } from 'react-router-dom'
import { useI18n } from '../i18n'
import { waHref } from '../config/site'
import { MEDIA, photoSrc } from '../data/media'

type Tone = 'primary' | 'gold' | 'outline' | 'light'
const tones: Record<Tone, string> = {
  primary: 'bg-navy text-ivory hover:bg-navy-soft',
  gold: 'bg-champagne text-navy hover:bg-[#dfc392]',
  outline: 'border border-navy text-navy hover:bg-navy hover:text-ivory',
  light: 'border border-ivory/60 text-ivory hover:bg-ivory hover:text-navy',
}
export const btn = (tone: Tone = 'primary', extra = '') => `inline-flex min-h-12 items-center justify-center gap-2.5 rounded-lg px-6 py-2.5 text-center text-[0.95rem] font-semibold leading-snug transition-colors disabled:opacity-60 ${tones[tone]} ${extra}`

export function Button({ tone, className, ...rest }: { tone?: Tone } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="button" className={btn(tone, className)} {...rest} />
}

/** Router link that keeps the active language in the path. */
export function L({ to, ...rest }: Omit<LinkProps, 'to'> & { to: string }) {
  const { lang } = useI18n()
  return <Link to={`/${lang}${to === '/' ? '' : to}`} {...rest} />
}
export function ButtonLink({ tone, className, ...rest }: { tone?: Tone; to: string; className?: string; children: ReactNode; onClick?: () => void }) {
  return <L className={btn(tone, className)} {...rest} />
}

export function WhatsAppIcon({ className = 'size-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={`shrink-0 ${className}`} aria-hidden>
      <path d="M12.04 2a9.9 9.9 0 0 0-8.5 14.98L2 22l5.17-1.5A9.92 9.92 0 1 0 12.04 2Zm0 18.1a8.2 8.2 0 0 1-4.18-1.15l-.3-.18-3.07.9.92-2.98-.2-.31a8.18 8.18 0 1 1 6.83 3.72Zm4.5-6.12c-.25-.13-1.46-.72-1.68-.8-.23-.08-.39-.12-.56.13-.16.24-.64.8-.78.96-.14.17-.29.19-.53.06a6.7 6.7 0 0 1-3.36-2.93c-.25-.44.25-.4.72-1.35.08-.16.04-.3-.02-.43-.06-.12-.56-1.35-.77-1.84-.2-.49-.4-.42-.55-.43h-.48c-.16 0-.43.06-.65.31-.23.24-.86.84-.86 2.05 0 1.2.88 2.37 1 2.53.12.17 1.73 2.64 4.2 3.7 1.55.67 2.16.73 2.94.61.47-.07 1.46-.6 1.66-1.17.2-.58.2-1.07.14-1.17-.06-.1-.22-.17-.47-.29Z" />
    </svg>
  )
}

/** `kind` picks the prefilled message. No personal data ever goes in the link. */
export function WhatsAppLink({ kind, children, ...rest }: { kind: 'new' | 'guest' | 'extend' | 'issue'; children: ReactNode } & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'>) {
  const { c } = useI18n()
  return (
    <a href={waHref(c.wa[kind])} target="_blank" rel="noopener noreferrer" {...rest}>
      {children}
      <span className="sr-only"> ({c.common.newWindow})</span>
    </a>
  )
}

/** Photo from the media library, at two widths. A description written in the admin replaces the automatic one. */
export function Img({ id, alt, className = '', sizes = '100vw', eager }: { id: string; alt: string; className?: string; sizes?: string; /** low: loads at once, after the more important ones */ eager?: boolean | 'low' }) {
  const { lang } = useI18n()
  const src = photoSrc(id)
  return (
    <img
      src={src} srcSet={src.startsWith('data:') ? undefined : `${src} 800w, ${photoSrc(id, 1600)} 1600w`} sizes={sizes} alt={alt && (MEDIA.alt[id]?.[lang] || alt)}
      loading={eager ? 'eager' : 'lazy'} fetchPriority={eager === 'low' ? 'low' : eager ? 'high' : undefined} decoding="async" className={`object-cover ${className}`}
    />
  )
}

/** The recurring detail: a brass key tag, as handed over at a residence reception. */
export function KeyTag({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 rounded-e-md rounded-s-full bg-champagne py-1 pe-3 ps-2 text-sm font-semibold leading-snug text-navy ${className}`}>
      <span className="size-2 shrink-0 rounded-full bg-navy" aria-hidden />{children}
    </span>
  )
}

/** Opens every inner page. With a photo it becomes a framed navy panel. */
export function PageHead({ title, lead, photo, position = '', children }: { title: string; lead?: string; photo?: string; position?: string; children?: ReactNode }) {
  if (!photo) {
    return (
      <header className="wrap pb-7 pt-7 sm:pb-12 sm:pt-16">
        <h1 className="h1 max-w-4xl">{title}</h1>
        {lead && <p className="lead mt-3 max-w-2xl sm:mt-5">{lead}</p>}
        {children}
      </header>
    )
  }
  return (
    <div className="frame">
      <header className="relative grid overflow-hidden rounded-2xl bg-navy text-ivory/90 lg:min-h-[25rem] lg:grid-cols-[1fr_1.05fr]">
        <div className="flex flex-col justify-center px-6 py-7 sm:px-10 sm:py-12 lg:px-14 xl:px-20">
          <h1 className="h1 text-ivory">{title}</h1>
          {lead && <p className="lead mt-3 max-w-xl sm:mt-5">{lead}</p>}
          {children}
        </div>
        <div className="relative max-lg:order-first max-lg:h-48 sm:max-lg:h-64">
          <Img id={photo} alt="" eager sizes="(min-width: 1024px) 50vw, 100vw" className={`absolute inset-0 size-full ${position}`} />
        </div>
      </header>
    </div>
  )
}

export function Stepper({ id, label, hint, value, min, max, onChange }: { id: string; label: string; hint?: string; value: number; min: number; max: number; onChange: (n: number) => void }) {
  const { c } = useI18n()
  const b = 'grid size-11 place-items-center rounded-lg border border-[#cbc2ae] bg-white text-xl leading-none text-navy transition-colors enabled:hover:border-navy disabled:opacity-40'
  return (
    <div className="flex items-center justify-between gap-4" role="group" aria-labelledby={id}>
      <span>
        <span id={id} className="block font-semibold text-navy">{label}</span>
        {hint && <span className="block text-sm text-muted">{hint}</span>}
      </span>
      <span className="flex items-center gap-2">
        <button type="button" className={b} disabled={value <= min} onClick={() => onChange(value - 1)} aria-label={`${c.search.fewer}: ${label}`}>−</button>
        <output className="w-8 text-center text-lg tabular-nums text-navy" aria-live="polite">{value}</output>
        <button type="button" className={b} disabled={value >= max} onClick={() => onChange(value + 1)} aria-label={`${c.search.more}: ${label}`}>+</button>
      </span>
    </div>
  )
}

export function Check({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex min-h-11 items-center gap-3 text-[0.95rem] text-navy">
      <input type="checkbox" className="check" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      {label}
    </label>
  )
}
