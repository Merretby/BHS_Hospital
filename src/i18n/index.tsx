import { createContext, useContext, useEffect, useMemo, type ReactNode } from 'react'
import type { AreaId, Lang, Property, Room } from '../types'
import dEn, { type DetailDict } from './details/en'
import dFr from './details/fr'
import dAr from './details/ar'
import en, { type CountName, type Dict } from './en'
import fr from './fr'
import ar from './ar'
import { fromISO } from '../utils/dates'

export const LANGS: Lang[] = ['en', 'fr', 'ar']
export const LANG_NAMES: Record<Lang, string> = { en: 'English', fr: 'Français', ar: 'العربية' }
export const DEFAULT_LANG: Lang = 'fr'
const LANG_KEY = 'bhs.lang'
const DICTS: Record<Lang, Dict> = { en, fr, ar }
const DETAIL_DICTS: Record<Lang, DetailDict> = { en: dEn, fr: dFr, ar: dAr }
const LOCALES: Record<Lang, string> = { en: 'en-GB', fr: 'fr-BE', ar: 'ar-u-nu-latn' }

export const isLang = (v?: string): v is Lang => (LANGS as string[]).includes(v ?? '')
export function savedLang(): Lang {
  try {
    const v = localStorage.getItem(LANG_KEY) ?? undefined
    return isLang(v) ? v : DEFAULT_LANG
  } catch {
    return DEFAULT_LANG
  }
}

/** Fill `{name}` placeholders. */
export const fill = (s: string, vars: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m))

function build(lang: Lang) {
  const c = DICTS[lang]
  const locale = LOCALES[lang]
  const plural = new Intl.PluralRules(locale)
  const formats = {
    short: new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short' }),
    medium: new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', year: 'numeric' }),
    long: new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }),
  }
  const month = new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' })
  const weekday = new Intl.DateTimeFormat(locale, { weekday: lang === 'ar' ? 'short' : 'narrow' })
  return {
    lang,
    dir: (lang === 'ar' ? 'rtl' : 'ltr') as 'rtl' | 'ltr',
    c,
    /** Texts of the full property pages */
    d: DETAIL_DICTS[lang],
    n: (key: CountName, n: number) => {
      const forms = c.count[key]
      const cat = n === 0 && forms.zero ? 'zero' : plural.select(n)
      return fill(forms[cat] ?? forms.other, { n })
    },
    date: (iso: string, style: keyof typeof formats = 'medium') => (iso ? formats[style].format(fromISO(iso)) : ''),
    month: (d: Date) => month.format(d),
    // 2024-01-01 was a Monday
    weekdays: Array.from({ length: 7 }, (_, i) => weekday.format(new Date(2024, 0, 1 + i))),
    room: (r: Room) => (r in c.rooms ? c.rooms[r as keyof typeof c.rooms] : DETAIL_DICTS[lang].rooms[r as keyof DetailDict['rooms']]),
    area: (id: AreaId) => c.areas[id].name,
    /** Named establishments keep their name in every language; sample listings are described. */
    nameOf: (p: Property) => {
      if (p.name) return p.name
      const key = p.type === 'duplex' ? 'duplex' : p.bedrooms ? (`b${p.bedrooms}` as 'b1' | 'b2' | 'b3') : 'studio'
      return fill(c.acc.sampleName, { type: c.acc.sampleTypes[key], area: c.areas[p.area].name })
    },
  }
}
export type I18n = ReturnType<typeof build>

const Ctx = createContext<I18n | null>(null)

export function I18nProvider({ lang, children }: { lang: Lang; children: ReactNode }) {
  const value = useMemo(() => build(lang), [lang])
  useEffect(() => {
    document.documentElement.lang = lang
    document.documentElement.dir = value.dir
    try {
      localStorage.setItem(LANG_KEY, lang)
    } catch {
      /* storage unavailable */
    }
  }, [lang, value.dir])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useI18n() {
  const v = useContext(Ctx)
  if (!v) throw new Error('useI18n must be used inside I18nProvider')
  return v
}
