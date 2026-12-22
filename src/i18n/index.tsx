import { createContext, useContext, useEffect, useMemo, useSyncExternalStore, type ReactNode } from 'react'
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
  const weekday = new Intl.DateTimeFormat(locale, { weekday: lang === 'ar' ? 'short' : 'narrow' })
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

/** `fixed`: used by the admin, whose interface language is not the visitor's choice. */
export function I18nProvider({ lang, fixed, children }: { lang: Lang; fixed?: boolean; children: ReactNode }) {
  const version = useSyncExternalStore(subscribeContent, contentVersion)
  const value = useMemo(() => ({ ...build(lang), version }), [lang, version])
  useEffect(() => {
    document.documentElement.lang = lang
    document.documentElement.dir = value.dir
    // A preview in the admin must not change the visitor's language
    if (fixed || isPreview()) return
    try {
      localStorage.setItem(LANG_KEY, lang)
    } catch {
      /* storage unavailable */
    }
  }, [lang, value.dir, fixed])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useI18n() {
  const v = useContext(Ctx)
  if (!v) throw new Error('useI18n must be used inside I18nProvider')
  return v
}
