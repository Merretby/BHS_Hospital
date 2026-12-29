import { createContext, useContext, useEffect, useLayoutEffect, useMemo, useSyncExternalStore, type ReactNode } from 'react'
import type { AreaId, Lang, Property, Room } from '../types'
import { SITE } from '../config/site'
import { isPreview } from '../cms/store'
import { contentVersion, subscribeContent } from '../cms/signal'
import { LANGS, LIVE } from './dicts'
import type { CountName } from './en'
import { fromISO } from '../utils/dates'

export { LANGS }
export const LANG_NAMES: Record<Lang, string> = { en: 'English', fr: 'Français', ar: 'العربية' }
const LANG_KEY = 'bhs.lang'
export const LOCALES: Record<Lang, string> = { en: 'en-GB', fr: 'fr-BE', ar: 'ar-u-nu-latn' }

export const isLang = (v?: string): v is Lang => (SITE.languages as string[]).includes(v ?? '')
export function savedLang(): Lang {
  try {
    const v = localStorage.getItem(LANG_KEY) ?? undefined
    return isLang(v) ? v : SITE.defaultLang
  } catch {
    return SITE.defaultLang
  }
}

/** The client area shares the visitor's language, but its address does not contain it. */
export function saveLang(lang: Lang) {
  try {
    localStorage.setItem(LANG_KEY, lang)
  } catch {
    /* storage unavailable */
  }
}

/** Fill `{name}` placeholders. */
export const fill = (s: string, vars: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m))

function build(lang: Lang) {
  const { c, d, x } = LIVE[lang]
  const locale = LOCALES[lang]
  const plural = new Intl.PluralRules(locale)
  const formats = {
    short: new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short' }),
    medium: new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', year: 'numeric' }),
    long: new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }),
  }
  const month = new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' })
  const weekday = new Intl.DateTimeFormat(locale, { weekday: 'narrow' })
  return {
    lang,
    dir: (lang === 'ar' ? 'rtl' : 'ltr') as 'rtl' | 'ltr',
    c,
    /** Texts of the full property pages */
    d,
    /** Content that only exists in the admin: promo blocks, statistics, chosen images */
    x,
    /** The image chosen in the admin, or the original one */
    img: (key: string, original: string) => x.images[key] || original,
    n: (key: CountName, n: number) => {
      const forms = c.count[key]
      const cat = n === 0 && forms.zero ? 'zero' : plural.select(n)
      return fill(forms[cat] ?? forms.other, { n })
    },
    date: (iso: string, style: keyof typeof formats = 'medium') => (iso ? formats[style].format(fromISO(iso)) : ''),
    month: (d: Date) => month.format(d),
    // 2024-01-01 was a Monday
    weekdays: Array.from({ length: 7 }, (_, i) => weekday.format(new Date(2024, 0, 1 + i))),
    room: (r: Room) => (r in c.rooms ? c.rooms[r as keyof typeof c.rooms] : d.rooms[r as keyof typeof d.rooms]),
    area: (id: AreaId) => c.areas[id].name,
    /** Establishments keep their name in every language. */
    nameOf: (p: Property) => p.name ?? '',
  }
}
export type I18n = ReturnType<typeof build>

const Ctx = createContext<I18n | null>(null)

/** `fixed`: used by the admin, whose interface language is not the visitor's choice. */
export function I18nProvider({ lang, fixed, children }: { lang: Lang; fixed?: boolean; children: ReactNode }) {
  const version = useSyncExternalStore(subscribeContent, contentVersion)
  const value = useMemo(() => ({ ...build(lang), version }), [lang, version])
  // Before the page is painted, so that Arabic never appears left to right first
  useLayoutEffect(() => {
    document.documentElement.lang = lang
    document.documentElement.dir = value.dir
  }, [lang, value.dir])
  useEffect(() => {
    // A preview in the admin must not change the visitor's language
    if (fixed || isPreview()) return
    try {
      localStorage.setItem(LANG_KEY, lang)
    } catch {
      /* storage unavailable */
    }
  }, [lang, fixed])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useI18n() {
  const v = useContext(Ctx)
  if (!v) throw new Error('useI18n must be used inside I18nProvider')
  return v
}
