import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Lang, Localized } from '../types'
import en, { type Dict } from './en'
import fr from './fr'
import ar from './ar'
import { KEYS } from '../utils/storage'
import { fromISO } from '../utils/dates'

export const LANGS: Lang[] = ['fr', 'ar', 'en']
export const DEFAULT_LANG: Lang = 'fr'
const DICTS: Record<Lang, Dict> = { fr, en, ar }
const LOCALES: Record<Lang, string> = { fr: 'fr-BE', en: 'en-GB', ar: 'ar-u-nu-latn' }

type Leaves<T, P extends string = ''> = {
  [K in keyof T & string]: T[K] extends string ? `${P}${K}` : Leaves<T[K], `${P}${K}.`>
}[keyof T & string]
export type TKey = Leaves<Omit<Dict, 'count'>>
export type CountKey = keyof Dict['count']
type Vars = Record<string, string | number>

const interpolate = (s: string, vars?: Vars) =>
  vars ? s.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m)) : s

function lookup(dict: Dict, key: string): string | undefined {
  let cur: unknown = dict
  for (const part of key.split('.')) {
    if (cur && typeof cur === 'object' && part in (cur as object)) cur = (cur as Record<string, unknown>)[part]
    else return undefined
  }
  return typeof cur === 'string' ? cur : undefined
}

export interface I18n {
  lang: Lang
  dir: 'ltr' | 'rtl'
  locale: string
  setLang: (l: Lang) => void
  t: (key: TKey, vars?: Vars) => string
  tn: (key: CountKey, n: number, vars?: Vars) => string
  L: (v: Localized) => string
  price: (n: number, opts?: { cents?: boolean }) => string
  num: (n: number, digits?: number) => string
  date: (iso: string, style?: 'short' | 'medium' | 'long' | 'weekday') => string
  monthName: (d: Date) => string
  weekdays: () => string[]
}

const I18nContext = createContext<I18n | null>(null)

function initialLang(): Lang {
  try {
    const saved = localStorage.getItem(KEYS.lang)
    if (saved && (LANGS as string[]).includes(saved)) return saved as Lang
  } catch {
    /* ignore */
  }
  return DEFAULT_LANG
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(initialLang)
  const dict = DICTS[lang]
  const locale = LOCALES[lang]
  const dir = lang === 'ar' ? 'rtl' : 'ltr'

  useEffect(() => {
    document.documentElement.lang = lang
    document.documentElement.dir = dir
    document.title = dict.meta.title
  }, [lang, dir, dict])

  const setLang = useCallback((l: Lang) => {
    setLangState(l)
    try {
      localStorage.setItem(KEYS.lang, l)
    } catch {
      /* ignore */
    }
  }, [])

  const value = useMemo<I18n>(() => {
    const plural = new Intl.PluralRules(locale)
    const t = (key: TKey, vars?: Vars) => interpolate(lookup(dict, key) ?? lookup(en, key) ?? key, vars)
    const tn = (key: CountKey, n: number, vars?: Vars) => {
      const forms = dict.count[key]
      const cat = n === 0 && forms.zero ? 'zero' : plural.select(n)
      return interpolate(forms[cat] ?? forms.other, { n, ...vars })
    }
    const currency = (cents: boolean) =>
      new Intl.NumberFormat(locale, { style: 'currency', currency: 'EUR', minimumFractionDigits: cents ? 2 : 0, maximumFractionDigits: cents ? 2 : 0 })
    const fmt0 = currency(false)
    const fmt2 = currency(true)
    const dateFormats = {
      short: new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short' }),
      medium: new Intl.DateTimeFormat(locale, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }),
      long: new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }),
      weekday: new Intl.DateTimeFormat(locale, { weekday: 'short', day: 'numeric', month: 'short' }),
    }
    const monthFmt = new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' })
    const wdFmt = new Intl.DateTimeFormat(locale, { weekday: 'narrow' })
    return {
      lang, dir, locale, setLang, t, tn,
      L: (v) => v[lang] ?? v.en,
      price: (n, opts) => (opts?.cents || !Number.isInteger(n) ? fmt2 : fmt0).format(n),
      num: (n, digits = 0) => new Intl.NumberFormat(locale, { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(n),
      date: (iso, style = 'medium') => (iso ? dateFormats[style].format(fromISO(iso)) : ''),
      monthName: (d) => monthFmt.format(d),
      // Monday-first week: 2024-01-01 is a Monday
      weekdays: () => Array.from({ length: 7 }, (_, i) => wdFmt.format(new Date(2024, 0, 1 + i))),
    }
  }, [lang, dir, locale, dict, setLang])

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

export function useI18n() {
  const ctx = useContext(I18nContext)
  if (!ctx) throw new Error('useI18n must be used inside I18nProvider')
  return ctx
}
