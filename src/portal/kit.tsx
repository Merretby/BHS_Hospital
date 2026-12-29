import { useCallback, useRef, useState, type ReactNode } from 'react'
import { Check, Globe } from 'lucide-react'
import { adminLang, tx } from '../admin/i18n'
import { contentChanged } from '../cms/signal'
import { SITE } from '../config/site'
import { useClickOutside } from '../hooks/useClickOutside'
import { LANG_NAMES, saveLang } from '../i18n'
import type { View } from '../clients/model'
import type { Account } from '../clients/portal'

export interface Screen { a: Account; v: View; title: string }
/** Buttons of the client area are larger than in the admin: they are used on phones, by people who come rarely. */
export const big = (tone: 'primary' | 'outline' = 'outline', extra = '') => `inline-flex min-h-12 items-center justify-center gap-2 rounded-lg px-5 py-2.5 text-center font-semibold leading-snug transition-colors disabled:opacity-50 ${tone === 'primary' ? 'bg-action text-white not-disabled:hover:bg-action-soft' : 'border border-edge bg-white text-navy not-disabled:hover:border-navy'} ${extra}`
export const Title = ({ title, lead, action }: { title: string; lead?: string; action?: ReactNode }) => <div className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-4 lg:min-h-14"><div className="min-w-0 lg:pe-[30rem]"><h1 className="text-[1.65rem] sm:text-[1.8rem]">{tx(title)}</h1>{lead && <p className="mt-1 max-w-2xl text-muted">{tx(lead)}</p>}</div>{action}</div>
/** Punctuation differs between the three languages. */
export const colon = () => tx(' : ')
export const list = (items: (string | false | undefined)[]) => items.filter(Boolean).join(tx(', '))
export const optional = (label: string) => `${tx(label)} ${tx('(facultatif)')}`

/** Only the languages that are switched on for the website. */
export function LangButton({ short, round }: { /** Only the globe on phones, where the header is full */ short?: boolean; /** Shape of the buttons in the partner portal */ round?: boolean }) {
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  useClickOutside(box, useCallback(() => setOpen(false), []), open)
  const now = adminLang()
  if (SITE.languages.length < 2) return null
  return (
    <div ref={box} className="relative" onKeyDown={(e) => { if (e.key === 'Escape') { setOpen(false); box.current?.querySelector('button')?.focus() } }}>
      <button type="button" aria-expanded={open} aria-label={tx('Langue : {name}', { name: LANG_NAMES[now] })} onClick={() => setOpen(!open)} className={`flex min-h-11 min-w-11 items-center justify-center gap-2 ${round ? 'rounded-full' : 'rounded-lg'} border border-line bg-white px-3 text-sm font-semibold text-navy transition-colors hover:border-navy`}><Globe className="size-5 shrink-0" strokeWidth={1.5} aria-hidden /><span lang={now} className={short ? 'max-sm:hidden' : ''}>{LANG_NAMES[now]}</span></button>
      {open && <ul className="absolute end-0 top-full z-50 mt-2 w-48 animate-[drop_.18s_ease-out] rounded-xl border border-line bg-white p-1.5 shadow-panel">{SITE.languages.map((l) => <li key={l}><button type="button" lang={l} aria-current={l === now || undefined} onClick={() => { setOpen(false); if (l !== now) { saveLang(l); contentChanged() } }} className={`flex min-h-12 w-full items-center justify-between gap-3 rounded-lg px-3 text-navy hover:bg-champagne-soft ${l === now ? 'font-semibold' : ''}`}>{LANG_NAMES[l]}{l === now && <Check className="size-4 text-gold" strokeWidth={2} aria-hidden />}</button></li>)}</ul>}
    </div>
  )
}
