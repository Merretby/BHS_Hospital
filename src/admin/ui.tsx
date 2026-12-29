import { createContext, useContext, useEffect, useId, useRef, useState, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type TextareaHTMLAttributes } from 'react'
import { adminLang, show, tx } from './i18n'
import { Link } from 'react-router-dom'
import { ChevronRight, CircleAlert, CircleCheck, Search, X } from 'lucide-react'
import type { Doc } from '../cms/store'
import { LOCALES } from '../i18n'
import type { Lang } from '../types'

type Tone = 'primary' | 'gold' | 'outline' | 'quiet' | 'danger'
const TONES: Record<Tone, string> = {
  primary: 'bg-action text-white not-disabled:hover:bg-action-soft',
  gold: 'bg-champagne text-navy enabled:hover:brightness-105',
  outline: 'border border-edge bg-white text-navy enabled:hover:border-navy',
  quiet: 'text-navy enabled:hover:bg-champagne-soft',
  danger: 'border border-error/40 bg-white text-error enabled:hover:bg-error enabled:hover:text-white',
}
export const abtn = (tone: Tone = 'outline', extra = '') => `inline-flex min-h-10 items-center justify-center gap-2 whitespace-nowrap rounded-lg px-3.5 py-2 text-sm font-semibold leading-snug transition-colors disabled:opacity-50 ${TONES[tone]} ${extra}`
export const Btn = ({ tone, className, ...rest }: { tone?: Tone } & ButtonHTMLAttributes<HTMLButtonElement>) => <button type="button" className={abtn(tone, className)} {...rest} />
export const IconBtn = ({ label, className = '', ...rest }: { label: string } & ButtonHTMLAttributes<HTMLButtonElement>) => <button type="button" aria-label={show(label)} title={show(label)} className={`grid size-10 shrink-0 place-items-center rounded-lg text-navy transition-colors enabled:hover:bg-champagne-soft disabled:opacity-35 ${className}`} {...rest} />

export function Page({ home, title, lead, crumbs = [], actions, children }: { home?: boolean; title: string; lead?: ReactNode; crumbs?: [string, string][]; actions?: ReactNode; children: ReactNode }) {
  return (
    <>
      <title>{tx('{title} | BHS admin', { title: show(title) })}</title>
      {!home && <nav aria-label={tx('Breadcrumb')}><ol className="flex flex-wrap items-center gap-1.5 text-sm text-muted">
        {[['Dashboard', '/admin'] as [string, string], ...crumbs].map(([label, to]) => <li key={to} className="flex items-center gap-1.5"><Link to={to} className="hover:text-navy hover:underline">{show(label)}</Link><ChevronRight className="size-3.5" aria-hidden /></li>)}
        <li aria-current="page" className="text-navy">{show(title)}</li>
      </ol></nav>}
      <div className="mb-6 mt-2 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="min-w-0"><h1 className="text-[1.6rem] sm:text-[1.85rem]"><bdi>{show(title)}</bdi></h1>{lead && <p className="mt-1.5 max-w-3xl text-[0.95rem]">{show(lead)}</p>}</div>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
      {children}
    </>
  )
}
export function Panel({ title, note, action, children, className = '', flush }: { title?: string; note?: ReactNode; action?: ReactNode; children: ReactNode; className?: string; flush?: boolean }) {
  return (
    <section className={`overflow-clip rounded-xl border border-line bg-white ${className}`}>
      {title && <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-5 pt-4"><h2 className="text-[1.1rem]">{show(title)}</h2>{action}</header>}
      {note && <p className="px-5 pt-1 text-sm text-muted">{show(note)}</p>}
      <div className={flush ? 'pt-3' : 'p-5'}>{children}</div>
    </section>
  )
}

/* ---------- fields ---------- */
function Wrap({ id, label, hint, error, children }: { id: string; label: ReactNode; hint?: ReactNode; error?: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="label">{show(label)}</label>
      {children}
      {hint && <p id={`${id}-hint`} className="mt-1 text-sm text-muted">{show(hint)}</p>}
      {error && <p id={`${id}-error`} className="mt-1 flex items-center gap-1.5 text-sm text-error"><CircleAlert className="size-4 shrink-0" aria-hidden />{show(error)}</p>}
    </div>
  )
}
interface Common { label: ReactNode; hint?: ReactNode; error?: string; onValue: (v: string) => void }
const aria = (id: string, hint: unknown, error?: string) => ({ id, 'aria-invalid': !!error, 'aria-describedby': [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ') || undefined })
export function Input({ label, hint, error, onValue, className = '', ...rest }: Common & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId()
  return <Wrap {...{ id, label, hint, error }}><input {...aria(id, hint, error)} className={`field h-11 ${className}`} dir={/^(email|tel|url)$/.test(rest.type ?? '') ? 'ltr' : rest.value ? 'auto' : undefined} onChange={(e) => onValue(e.target.value)} {...rest} /></Wrap>
}
export function Area({ label, hint, error, onValue, value, ...rest }: Common & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const id = useId()
  const rows = Math.min(12, Math.max(3, String(value ?? '').split('\n').reduce((n, l) => n + Math.ceil((l.length || 1) / 75), 0)))
  return <Wrap {...{ id, label, hint, error }}><textarea {...aria(id, hint, error)} rows={rows} className="field" value={value} onChange={(e) => onValue(e.target.value)} {...rest} /></Wrap>
}
export function Choice({ label, hint, error, value, options, onValue, disabled }: Common & { value: string; options: readonly (readonly [string, string])[]; disabled?: boolean }) {
  const id = useId()
  return <Wrap {...{ id, label, hint, error }}><select {...aria(id, hint, error)} disabled={disabled} className="field h-11" value={value} onChange={(e) => onValue(e.target.value)}>{options.map(([v, l]) => <option key={v} value={v}>{show(l)}</option>)}</select></Wrap>
}
export function Tick({ label, checked, onChange, disabled }: { label: ReactNode; checked: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return <label className="flex min-h-10 items-center gap-3 text-[0.95rem] text-navy"><input type="checkbox" className="check" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} /><span>{show(label)}</span></label>
}
export function Switch({ label, checked, onChange, disabled, text }: { label: string; checked: boolean; onChange: (v: boolean) => void; disabled?: boolean; text?: boolean }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={show(label)} disabled={disabled} onClick={() => onChange(!checked)} className="inline-flex min-h-10 items-center gap-2.5 text-start text-sm text-navy disabled:opacity-50">
      <span className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${checked ? 'bg-action' : 'bg-[#a9b4b8]'}`}><span className={`absolute top-1 size-4 rounded-full bg-white transition-[inset-inline-start] ${checked ? 'start-6' : 'start-1'}`} /></span>
      {text && show(label)}
    </button>
  )
}
export function SearchBox({ value, onValue, label }: { value: string; onValue: (v: string) => void; label: string }) {
  return (
    <div className="relative w-full sm:w-72">
      <Search className="pointer-events-none absolute start-3 top-3 size-4 text-muted" strokeWidth={1.5} aria-hidden />
      <input type="search" aria-label={show(label)} placeholder={show(label)} value={value} onChange={(e) => onValue(e.target.value)} className="field h-10 ps-9 text-[0.95rem]" />
    </div>
  )
}
/** Filter row: one choice, always visible. */
export function Chips<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: readonly (readonly [T, ReactNode, (number | string)?])[]; onChange: (v: T) => void }) {
  return (
    <div role="group" aria-label={show(label)} className="flex max-w-full flex-wrap gap-0.5 rounded-lg bg-track p-0.5">
      {options.map(([v, text, n]) => <button key={v} type="button" aria-pressed={v === value} onClick={() => onChange(v)} className={`inline-flex min-h-9 items-center gap-2 rounded-md px-3 text-sm transition-colors ${v === value ? 'bg-white font-semibold text-navy shadow-card' : 'text-ink hover:text-navy'}`}>{show(text)}{n !== undefined && <span className="font-normal tabular-nums text-muted">{n}</span>}</button>)}
    </div>
  )
}
export function Tabs<T extends string>({ label, value, tabs, onChange }: { label: string; value: T; tabs: readonly (readonly [T, ReactNode])[]; onChange: (v: T) => void }) {
  const onKey = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const step = (e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0) * (adminLang() === 'ar' ? -1 : 1)
    if (!step) return
    const i = (tabs.findIndex(([v]) => v === value) + step + tabs.length) % tabs.length
    onChange(tabs[i][0])
    ;(e.currentTarget.children[i] as HTMLElement).focus()
  }
  return (
    <div role="tablist" aria-label={show(label)} onKeyDown={onKey} className="flex gap-1 overflow-x-auto overflow-y-hidden border-b border-line">
      {tabs.map(([v, text]) => <button key={v} type="button" role="tab" aria-selected={v === value} tabIndex={v === value ? 0 : -1} onClick={() => onChange(v)} className={`flex min-h-11 shrink-0 items-center gap-2 border-b-[3px] px-3 text-[0.95rem] transition-colors focus-visible:-outline-offset-2 ${v === value ? 'border-champagne font-semibold text-navy' : 'border-transparent text-ink hover:text-navy'}`}>{show(text)}</button>)}
    </div>
  )
}

/* ---------- status ---------- */
const DOTS = { good: 'bg-[#2f7a4f]', wait: 'bg-champagne', off: 'bg-[#9aa5ae]', info: 'bg-navy', bad: 'bg-error' }
export const Dot = ({ tone, children }: { tone: keyof typeof DOTS; children: ReactNode }) => <span className="inline-flex items-center gap-2 whitespace-nowrap text-sm text-navy"><span className={`size-2.5 shrink-0 rounded-full ${DOTS[tone]}`} aria-hidden />{children}</span>
export function DocStatus({ doc }: { doc: Doc }) {
  const active = (doc.value.data as { active?: boolean }).active !== false
  if (!doc.published) return <Dot tone="wait">{tx('Draft, never published')}</Dot>
  if (!active) return <Dot tone="off">{doc.draft ? tx('Inactive, draft waiting') : tx('Inactive')}</Dot>
  return doc.draft ? <Dot tone="wait">{tx('Published, draft waiting')}</Dot> : <Dot tone="good">{tx('Published')}</Dot>
}
export const Empty = ({ children }: { children: ReactNode }) => <p className="px-5 py-10 text-center text-[0.95rem] text-muted">{show(children)}</p>

/** Filters above a table, inside its panel. */
export const Toolbar = ({ children }: { children: ReactNode }) => <div className="flex flex-wrap items-center gap-x-3 gap-y-2 px-5 pb-3 pt-1 max-md:border-b max-md:border-line max-md:px-4">{children}</div>
export const Avatar = ({ name, className = '' }: { name: string; className?: string }) => <span aria-hidden className={`grid size-9 shrink-0 place-items-center rounded-full bg-champagne-soft text-[0.8rem] font-semibold text-navy ${className}`}>{name.split(/\s+/).filter((w) => /^\p{L}/u.test(w)).map((w) => w[0]).slice(0, 2).join('').toUpperCase() || '?'}</span>

/* ---------- tables: rows become blocks on phones ---------- */
export const th = 'px-4 py-2.5 text-start text-sm font-semibold text-muted first:ps-5 last:pe-5'
export const td = 'px-4 py-3 align-middle md:first:ps-5 md:last:pe-5 max-md:block max-md:px-0 max-md:py-1 max-md:first:pt-0'
export const tr = 'border-t border-line first:border-t-0 transition-colors hover:bg-ivory/60 max-md:block max-md:p-4'
export const Table = ({ head, children }: { head: ReactNode; children: ReactNode }) => <div className="relative overflow-x-auto"><table className="w-full text-[0.95rem] max-md:block"><thead className="border-y border-line bg-ivory/70 max-md:hidden"><tr>{head}</tr></thead><tbody className="max-md:block">{children}</tbody></table></div>

/* ---------- dialogs and messages ---------- */
export function Modal({ title, onClose, children, footer, wide }: { title: string; onClose: () => void; children: ReactNode; footer?: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null)
  const id = useId()
  useEffect(() => {
    const d = ref.current!
    if (!d.open) d.showModal()
    document.documentElement.style.overflow = 'hidden'
    return () => { if (document.querySelectorAll('dialog[open]').length <= 1) document.documentElement.style.overflow = '' }
  }, [])
  return (
    <dialog ref={ref} aria-labelledby={id} onCancel={(e) => { e.preventDefault(); e.stopPropagation(); onClose() }} onMouseDown={(e) => e.target === ref.current && onClose()} className={`m-auto max-h-[92dvh] w-[calc(100%-1.5rem)] overflow-hidden rounded-xl bg-white p-0 text-ink shadow-panel ${wide ? 'max-w-6xl' : 'max-w-xl'}`}>
      <div className="flex max-h-[92dvh] flex-col">
        <header className="flex items-center justify-between gap-4 border-b border-line py-2.5 pe-3 ps-5"><h2 id={id} className="text-xl">{show(title)}</h2><IconBtn label="Close" onClick={onClose}><X className="size-5" strokeWidth={1.75} /></IconBtn></header>
        <div className="min-h-0 flex-1 overflow-y-auto p-5">{children}</div>
        {footer && <footer className="flex flex-wrap justify-end gap-2 border-t border-line px-5 py-3">{footer}</footer>}
      </div>
    </dialog>
  )
}
interface Ask { title: string; text: ReactNode; confirm: string; danger?: boolean }
interface Ui { toast: (text: string, bad?: boolean) => void; ask: (a: Ask) => Promise<boolean> }
const UiCtx = createContext<Ui | null>(null)
export const useUi = () => useContext(UiCtx)!
export function UiProvider({ children }: { children: ReactNode }) {
  const [message, setMessage] = useState<{ text: string; bad?: boolean; n: number }>()
  const [question, setQuestion] = useState<Ask & { done: (v: boolean) => void }>()
  const [ui] = useState<Ui>(() => ({ toast: (text, bad) => setMessage({ text, bad, n: Date.now() }), ask: (a) => new Promise((done) => setQuestion({ ...a, done })) }))
  useEffect(() => {
    if (!message) return
    const t = setTimeout(() => setMessage(undefined), message.bad ? 9000 : 4500)
    return () => clearTimeout(t)
  }, [message])
  const answer = (v: boolean) => { question?.done(v); setQuestion(undefined) }
  return (
    <UiCtx.Provider value={ui}>
      {children}
      {question && (
        <Modal title={question.title} onClose={() => answer(false)} footer={<><Btn onClick={() => answer(false)}>{tx('Cancel')}</Btn><Btn tone={question.danger ? 'danger' : 'primary'} onClick={() => answer(true)}>{show(question.confirm)}</Btn></>}><div className="text-[0.95rem]">{show(question.text)}</div></Modal>
      )}
      <div role="status" aria-live="polite" className="fixed inset-x-3 bottom-[calc(1rem+var(--bar,0px))] pointer-events-none z-[60] flex justify-center">
        {message && <p key={message.n} className="pointer-events-auto flex max-w-lg animate-[drop_.18s_ease-out] items-center gap-3 rounded-lg bg-navy py-2.5 pe-2 ps-4 text-[0.95rem] text-ivory shadow-panel">{message.bad ? <CircleAlert className="size-5 shrink-0 text-champagne" aria-hidden /> : <CircleCheck className="size-5 shrink-0 text-champagne" aria-hidden />}{show(message.text)}<button type="button" aria-label={tx('Dismiss')} className="grid size-9 place-items-center" onClick={() => setMessage(undefined)}><X className="size-4" /></button></p>}
      </div>
    </UiCtx.Provider>
  )
}
export const FULL = 'This browser’s demo storage is full. Remove some uploaded images and try again.'
const when = (['en', 'fr', 'ar'] as const).reduce((all, l) => ({ ...all, [l]: new Intl.DateTimeFormat(LOCALES[l], { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) }), {} as Record<Lang, Intl.DateTimeFormat>)
export const time = (iso?: string) => (iso ? when[adminLang()].format(new Date(iso)) : '')
