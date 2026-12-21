import { useCallback, useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react'
import { Check, ChevronDown, Search } from 'lucide-react'
import { useClickOutside } from '../hooks/useClickOutside'

export interface Option { value: string; label: string; icon?: ReactNode; hint?: string; /** Extra words that also find this option */ words?: string }
interface Props {
  id: string
  label: string
  value: string
  options: Option[]
  onChange: (value: string) => void
  /** What the closed field shows. Defaults to the chosen option's icon and label. */
  children?: ReactNode
  /** Adds a search box. Typing on the closed field opens it too. */
  search?: { placeholder: string; empty: string }
  /** The first `count` options form their own group until the visitor searches */
  groups?: { count: number; first: string; rest: string }
  menuClass?: string
}

/** Lower case, no accents, one form for each Arabic letter. */
const plain = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/['’-]/g, ' ').trim()

/** Select-style field with its own menu: icons, optional search, full keyboard use. */
export function Picker({ id, label, value, options, onChange, children, search, groups, menuClass = 'inset-x-0' }: Props) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const box = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  const focus = useRef<HTMLInputElement & HTMLUListElement>(null)
  const menu = useRef<HTMLDivElement>(null)
  const list = useRef<HTMLUListElement>(null)
  const uid = useId()
  const close = useCallback(() => setOpen(false), [])
  useClickOutside(box, close, open)

  const index = useMemo(() => (search ? options.map((o) => ({ o, name: plain(o.label), all: plain(`${o.label} ${o.words ?? ''}`), code: (o.hint ?? '').replace(/\D/g, '') })) : []), [options, search])
  const shown = useMemo(() => {
    const q = plain(query)
    if (!search || !q) return options
    const digits = /^[+\d\s]+$/.test(q) ? q.replace(/\D/g, '').replace(/^00/, '') : ''
    const rank = (x: (typeof index)[number]) => (digits ? (x.code === digits ? 0 : x.code.startsWith(digits) ? 1 : 9) : x.name.startsWith(q) ? 0 : ` ${x.all}`.includes(` ${q}`) ? 1 : x.all.includes(q) ? 2 : 9)
    return index.map((x) => ({ o: x.o, r: rank(x) })).filter((x) => x.r < 9).sort((a, b) => a.r - b.r).map((x) => x.o)
  }, [query, options, index, search])

  const show = (typed = '') => {
    setQuery(typed)
    setActive(typed ? 0 : Math.max(0, options.findIndex((o) => o.value === value)))
    setOpen(true)
  }
  const choose = (o?: Option) => {
    if (!o) return
    onChange(o.value)
    close()
    button.current?.focus()
  }
  useEffect(() => {
    if (!open) return
    focus.current?.focus({ preventScroll: true })
    menu.current?.scrollIntoView({ block: 'nearest' })
  }, [open])
  useEffect(() => {
    if (!open) return
    const ul = list.current
    const li = ul?.querySelector<HTMLElement>('[data-active]')
    // Moves the list only, never the page
    if (ul && li) {
      if (li.offsetTop < ul.scrollTop) ul.scrollTop = Math.max(0, li.offsetTop - 40)
      else if (li.offsetTop + li.offsetHeight > ul.scrollTop + ul.clientHeight) ul.scrollTop = li.offsetTop + li.offsetHeight - ul.clientHeight + 8
    }
  }, [open, active, shown])

  const onKey = (e: React.KeyboardEvent) => {
    const go = (i: number) => {
      e.preventDefault()
      setActive(Math.max(0, Math.min(shown.length - 1, i)))
    }
    if (e.key === 'ArrowDown') go(active + 1)
    else if (e.key === 'ArrowUp') go(active - 1)
    else if (e.key === 'PageDown') go(active + 6)
    else if (e.key === 'PageUp') go(active - 6)
    else if (e.key === 'Home' && !search) go(0)
    else if (e.key === 'End' && !search) go(shown.length - 1)
    else if (e.key === 'Enter' || (e.key === ' ' && !search)) {
      e.preventDefault()
      choose(shown[active])
    } else if (e.key === 'Escape') {
      e.preventDefault()
      e.stopPropagation()
      close()
      button.current?.focus()
    }
  }
  const current = options.find((o) => o.value === value)
  const combo = { onKeyDown: onKey, 'aria-label': label, 'aria-activedescendant': shown[active] && `${uid}-${active}` }
  const grouped = groups && !query

  return (
    <div ref={box} className="relative" onBlur={(e) => e.relatedTarget && !box.current?.contains(e.relatedTarget) && close()}>
      <button
        ref={button} id={id} type="button" aria-haspopup="listbox" aria-expanded={open} aria-label={`${label}: ${current?.label ?? ''} ${current?.hint ?? ''}`.trim()} onClick={() => (open ? close() : show())}
        onKeyDown={(e) => {
          if (open) return
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); show() }
          else if (search && e.key.length === 1 && e.key !== ' ' && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); show(e.key) }
        }}
        className={`field flex items-center gap-2.5 ${open ? 'border-navy' : ''}`}
      >
        {children ?? <>{current?.icon}<span className="min-w-0 flex-1 truncate">{current?.label}</span></>}
        <ChevronDown className={`ms-auto size-4 shrink-0 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} strokeWidth={1.75} aria-hidden />
      </button>
      {open && (
        <div ref={menu} className={`absolute top-full z-40 mt-1.5 scroll-mb-4 animate-[drop_.18s_ease-out] overflow-hidden rounded-xl border border-line bg-paper shadow-panel ${menuClass}`}>
          {search && (
            <div className="flex items-center gap-2.5 border-b border-line px-3.5 focus-within:border-navy">
              <Search className="size-4 shrink-0 text-gold" strokeWidth={1.75} aria-hidden />
              <input ref={focus} {...combo} role="combobox" aria-expanded aria-controls={uid} aria-autocomplete="list" autoComplete="off" autoCorrect="off" spellCheck={false} placeholder={search.placeholder} value={query} onChange={(e) => { setQuery(e.target.value); setActive(0) }} className="h-12 w-full min-w-0 bg-transparent text-base text-navy outline-none placeholder:text-muted" />
            </div>
          )}
          <ul ref={search ? list : (el) => { list.current = el; focus.current = el as never }} id={uid} role="listbox" {...(search ? { 'aria-label': label } : { ...combo, tabIndex: -1 })} className="relative max-h-[20.25rem] overflow-y-auto overscroll-contain p-1.5 outline-none">
            {shown.map((o, i) => (
              <li key={o.value} role="presentation">
                {grouped && (i === 0 || i === groups.count) && <p className={`px-2.5 pb-1 text-sm text-muted ${i ? 'mt-2 border-t border-line pt-3' : 'pt-1.5'}`} aria-hidden>{i ? groups.rest : groups.first}</p>}
                {/* Focus stays on the search box or list, so a press must not move it */}
                <div id={`${uid}-${i}`} role="option" aria-selected={o.value === value} data-active={i === active || undefined} onMouseDown={(e) => e.preventDefault()} onMouseMove={() => i !== active && setActive(i)} onClick={() => choose(o)} className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-2.5 text-[0.95rem] text-navy ${i === active ? 'bg-champagne-soft' : ''} ${o.value === value ? 'font-semibold' : ''}`}>
                  {o.icon}<span className="min-w-0 flex-1 py-1.5 leading-snug">{o.label}</span>
                  {o.hint && <bdi dir="ltr" className="shrink-0 tabular-nums text-muted">{o.hint}</bdi>}
                  <Check className={`size-4 shrink-0 text-gold ${o.value === value ? '' : 'invisible'}`} strokeWidth={2} aria-hidden />
                </div>
              </li>
            ))}
          </ul>
          {search && !shown.length && <p className="px-4 pb-5 pt-2 text-[0.95rem]" role="status">{search.empty}</p>}
        </div>
      )}
    </div>
  )
}
