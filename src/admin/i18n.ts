import { contentChanged } from '../cms/signal'
import { LOCALES } from '../i18n'
import type { Lang } from '../types'
import { AR, AR_COUNT } from './texts.ar'
import { FR, FR_COUNT, type Counts } from './texts.fr'

/**
 * Language of the admin itself, separate from the language visitors choose.
 * English is written in the components. French and Arabic are looked up by that English text.
 */
const KEY = 'bhs.admin-lang'
const read = (): Lang => {
  try {
    const v = localStorage.getItem(KEY)
    return v === 'en' || v === 'ar' ? v : 'fr'
  } catch {
    return 'fr'
  }
}
let chosen = read()
let lang = chosen
export const adminLang = () => lang
/** Texts of the client portal, looked up by their French wording. Set only while the portal is shown. */
let extra: Record<string, string> | undefined
/** The clients section of the admin exists in French only. It calls this before it renders. */
export const frenchOnly = (on: boolean) => { lang = on ? 'fr' : chosen; extra = undefined }
/** The client portal follows the language of the website, not the one of the admin. */
export const portalLang = (l: Lang, texts?: Record<string, string>) => { lang = l; extra = texts }
export const isFrenchOnly = () => lang !== chosen
export const locale = () => LOCALES[lang]
export function setAdminLang(next: Lang) {
  chosen = lang = next
  try {
    localStorage.setItem(KEY, next)
  } catch {
    /* storage unavailable: the choice lasts until the page is reloaded */
  }
  contentChanged()
}
window.addEventListener('storage', (e) => { if (e.key === KEY) { chosen = lang = read(); contentChanged() } })

type Vars = Record<string, string | number>
// In Arabic, Latin names inside a sentence are isolated so the punctuation stays in place
const put = (s: string, vars?: Vars) => (vars ? s.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? (lang === 'ar' ? `\u2068${vars[k]}\u2069` : String(vars[k])) : m)) : s)
const TEXTS: Record<Lang, Record<string, string>> = { en: {}, fr: { ...FR }, ar: { ...AR } }
/** Texts of a part that is loaded separately, such as the partner pages. Existing entries stay as they are. */
export const addTexts = (more: Partial<Record<Lang, Record<string, string>>>) => { for (const l of ['en', 'fr', 'ar'] as const) TEXTS[l] = { ...more[l], ...TEXTS[l] } }
export const known = (text: string) => lang === 'en' || text in TEXTS[lang]
/** Translates an interface text. A text without translation, such as a name, is returned as it is. */
export const tx = (text: string, vars?: Vars) => put(extra?.[text] ?? TEXTS[lang][text] ?? text, vars)
/** The same for anything React can show. */
export const show = <T,>(node: T): T => (typeof node === 'string' ? (tx(node) as T) : node)

const EN_COUNT: Record<Counts, Partial<Record<Intl.LDMLPluralRule, string>>> = {
  image: { one: '{n} image', other: '{n} images' },
  addImage: { one: 'Add {n} image', other: 'Add {n} images' },
  addedImage: { one: 'Image added to the library.', other: '{n} images added to the library.' },
  category: { one: '{n} category', other: '{n} categories' },
  withCategory: { one: 'It disappears from the website at once, with its {n} category. Enquiries already received are kept.', other: 'It disappears from the website at once, with its {n} categories. Enquiries already received are kept.' },
  night: { one: '{n} night', other: '{n} nights' },
  newEnquiry: { one: '{n} new enquiry to answer', other: '{n} new enquiries to answer' },
  moreDraft: { one: '{n} more draft', other: '{n} more drafts' },
  toValidate: { one: '{n} property to validate', other: '{n} properties to validate' },
  guest: { one: '{n} guest', other: '{n} guests' },
  person: { one: '{n} person', other: '{n} people' },
  unit: { one: '{n} unit', other: '{n} units' },
  toPay: { one: '{n} invoice to pay', other: '{n} invoices to pay' },
  late: { one: '{n} invoice is past its due date.', other: '{n} invoices are past their due date.' },
  toComplete: { one: '{n} text to complete in {lang}', other: '{n} texts to complete in {lang}' },
}
export function count(key: Counts, n: number, vars?: Vars) {
  const forms = { en: EN_COUNT, fr: FR_COUNT, ar: AR_COUNT }[lang][key]
  return put(forms[new Intl.PluralRules(locale()).select(n)] ?? forms.other ?? '', { n, ...vars })
}
/** The activity log is stored in English, whoever writes it, and translated when it is shown. */
export function inEnglish<T>(fn: () => T): T {
  const now = lang
  lang = 'en'
  try {
    return fn()
  } finally {
    lang = now
  }
}
