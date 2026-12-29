import type { CategoryData, DocId, DocValue, PageData, PageId, PropertyData } from '../cms/model'
import { FAQ_CATEGORIES } from '../cms/model'
import { getDoc } from '../cms/store'
import { DICTS } from '../i18n/dicts'
import type { Lang } from '../types'
import { adminLang, known, tx } from './i18n'

export interface Field { key: string; label: string; long?: boolean; hint?: string }
export interface Slot { key: string; label: string; original: string }
export interface Group { id: string; title: string; note?: string; fields: Field[]; slots?: Slot[]; custom?: 'banner' | 'featured' | 'promos' | 'stats' | 'faq' | 'contact' | 'general' | 'languages' | 'social' }

const at = (root: unknown, path: string) => path.split('.').reduce<unknown>((o, k) => (o as Record<string, unknown> | undefined)?.[k], root)
/** The text the website was delivered with. Empty for content created in the admin. */
export const original = (key: string, lang: Lang) => {
  const v = at(DICTS[lang], key)
  return typeof v === 'string' ? v : ''
}
export const textOf = (v: DocValue, key: string, lang: Lang) => v.texts[lang]?.[key] ?? original(key, lang)

const WORDS: Record<string, string> = { cta: 'button', q: 'question', a: 'answer', h: 'heading', p: 'text', lead: 'introduction', body: 'paragraph', why: 'reason', steps: 'step', points: 'point', coreTitle: 'section title', extraTitle: 'section title', needsTitle: 'section title', quoteTitle: 'section title', moreTitle: 'title', moreText: 'text', needs: 'type of stay', quote: 'line', needsNote: 'note about needs', billingInfo: 'centralised billing', whyLine: 'closing line', hint: 'text below the search', extended: 'extended stays', extendedCta: 'button', extra: 'additional requirements', contactTitle: 'contact details', link: 'link text', portal: 'client area', new: 'new enquiry', offer: 'in the offer', request: 'on request', legend: 'label', legendText: 'explanation', category: 'preferred category', short: 'short name', meta: '' }
const TOKENS: Record<string, string> = { cta: 'button', wa: 'WhatsApp', lead: 'introduction' }
const words = (s: string) => WORDS[s] ?? s.replace(/([A-Z])/g, ' $1').toLowerCase().split(' ').map((w) => TOKENS[w] ?? w).join(' ')
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
/** Every text below a path of the dictionary becomes a field. New texts show up here by themselves. */
function leaves(path: string, from: string): Field[] {
  const v = at(DICTS.en, path)
  if (typeof v === 'string') {
    const label = path.slice(from.length + 1).split('.').reduce<string[]>((l, k) => (/^\d+$/.test(k) ? [...l.slice(0, -1), `${l.at(-1) ?? 'item'} ${Number(k) + 1}`] : [...l, words(k)]), []).filter(Boolean).join(', ')
    return [{ key: path, label: cap(label), long: v.length > 70 }]
  }
  return Object.keys((v ?? {}) as object).flatMap((k) => leaves(`${path}.${k}`, from))
}
const g = (id: string, title: string, from: string, keys: string, more: Partial<Group> = {}): Group => ({ id, title, fields: keys ? keys.split(' ').flatMap((k) => leaves(k === '.' ? from : `${from}.${k}`, from)) : [], ...more })
const slot = (key: string, label: string, original: string): Slot => ({ key, label, original })

const PAGES: Record<PageId, { title: string; path: string; groups: Group[] }> = {
  home: { title: 'Homepage', path: '', groups: [
    g('hero', 'Hero', 'home', 'title lead', { custom: 'banner', note: 'The pictures slide to the left, one after the other, in this order. A single picture stays still.' }),
    g('search', 'Search', 'search', 'submit note hint'),
    g('spaces', 'Apartments and hotels', 'home', 'spaceTitle apartments hotels', { slots: [slot('home.apartments', 'Apartments image', 'living-beige'), slot('home.hotels', 'Hotels image', 'hotel-calm')] }),
    g('featured', 'Featured properties', 'home', 'featuredTitle featuredCta', { custom: 'featured', note: 'Shown in this order. The first one also appears in the Accommodation menu.' }),
    { id: 'promos', title: 'Promotional blocks', fields: [], custom: 'promos', note: 'An image, a text and a button between the featured properties and the booking steps.' },
    g('how', 'How to book', 'home', 'howTitle howLead steps'),
    g('why', 'Why choose BHS', 'home', 'whyTitle why whyLine', { slots: [slot('home.why', 'Image', 'dining-light')] }),
    g('who', 'Who we serve', 'home', 'whoTitle whoCta', { note: 'The four profiles come from the Who we serve page.' }),
    g('stay', 'Guest assistance', 'home', 'stayTitle stayText stayExtend stayExtendText stayIssue stayIssueText stayWa stayWaText'),
  ] },
  about: { title: 'About us', path: '/about-us', groups: [
    g('head', 'Page header', 'about', 'title lead', { slots: [slot('about.header', 'Header image', 'brussels-grand-place')] }),
    g('company', 'Company description', 'about', 'bodyTitle body'),
    { id: 'stats', title: 'Company statistics', fields: [], custom: 'stats', note: 'Publish only figures that BHS can prove.' },
  ] },
  who: { title: 'Who we serve', path: '/who-we-serve', groups: [
    g('head', 'Page header', 'who', 'title lead'),
    g('companies', 'Companies and international organisations', 'who.profiles.companies', '.', { slots: [slot('who.companies', 'Image', 'office')] }),
    g('embassies', 'Embassies and delegations', 'who.profiles.embassies', '.', { slots: [slot('who.embassies', 'Image', 'brussels-berlaymont')] }),
    g('patients', 'Medical stays and accompanying families', 'who.profiles.patients', '.', { slots: [slot('who.patients', 'Image', 'bedroom-white')] }),
    g('families', 'Families and leisure travellers', 'who.profiles.families', '.', { slots: [slot('who.families', 'Image', 'dining-green')] }),
  ] },
  services: { title: 'Our services', path: '/our-services', groups: [
    g('head', 'Page header', 'services', 'title lead', { slots: [slot('services.header', 'Header image', 'living-kitchen')] }),
    g('legend', 'What is included', 'services', 'legend legendText'),
    g('accommodation', 'Accommodation', 'services', 'coreTitle items.accommodation'),
    g('extended', 'Extended stays', 'services', 'items.extended extendedCta'),
    g('assistance', 'Guest assistance', 'services', 'items.assistance'),
    g('transport', 'Transport', 'services', 'extraTitle items.transport', { slots: [slot('services.transport', 'Image', 'brussels-cinquantenaire')] }),
    g('vip', 'VIP and delegation services', 'services', 'items.vip', { slots: [slot('services.vip', 'Image', 'hotel-salon')] }),
    g('meetings', 'Meetings and events', 'services', 'items.meetings', { slots: [slot('services.meetings', 'Image', 'meeting-space')] }),
    g('cta', 'Closing block', 'services', 'ctaTitle ctaText'),
  ] },
  extended: { title: 'Extended stays', path: '/extended-stays', groups: [
    g('head', 'Page header', 'extended', 'title lead cta', { slots: [slot('extended.header', 'Header image', 'living-sunny')] }),
    g('needs', 'Types of stay', 'extended', 'needsTitle needs'),
    g('quote', 'What the quote specifies', 'extended', 'quoteTitle quote'),
    g('extension', 'Extending a stay', 'extended', 'moreTitle moreText'),
    g('form', 'Form labels', 'extended', 'category extra contactTitle'),
  ] },
  contact: { title: 'Contact', path: '/contact', groups: [
    { id: 'details', title: 'Contact details', custom: 'contact', note: 'Used in the header, the footer, the Contact page and all WhatsApp links.', fields: [{ key: 'office.hours', label: 'Office information, such as opening hours', long: true, hint: 'Hidden while it is empty.' }] },
    g('head', 'Page header', 'contact', 'title lead'),
    g('direct', 'Direct contact', 'contact', 'directTitle directText guestText'),
    g('wa', 'WhatsApp messages', 'wa', '.', { note: 'Text already typed when a visitor opens WhatsApp. Never ask for personal data here.' }),
    g('form', 'Form notices', 'contact', 'terms noSensitive needsNote billingInfo', { note: 'The first text stands next to every button that sends an enquiry. An enquiry is never a booking.' }),
    g('success', 'After a request is sent', 'contact.success', 'title text confirm nextTitle next'),
  ] },
  faq: { title: 'Questions and answers', path: '/about-us#faq', groups: [
    g('title', 'Section title', 'about', 'faqTitle askTitle'),
    { id: 'questions', title: 'Questions', fields: [], custom: 'faq' },
    g('categories', 'Category names', 'about.faqCategories', '.'),
  ] },
  settings: { title: 'Website settings', path: '', groups: [
    { id: 'general', title: 'General and logo', fields: [], custom: 'general' },
    { id: 'languages', title: 'Languages', fields: [], custom: 'languages' },
    g('seo', 'Search engines', 'meta', '.', { note: 'The title and description that search engines show for each page.' }),
    { id: 'social', title: 'Social links', fields: [], custom: 'social' },
    g('footer', 'Footer', 'footer', '.'),
    g('menu', 'Menu and buttons', 'nav', 'home accommodation who services extended about contact cta ctaShort'),
    g('areas', 'Neighbourhoods', 'areas', '.'),
    g('legal', 'Legal pages', 'legal', '.', { note: 'These texts still need legal validation by BHS.' }),
  ] },
}
/** Labels are built from words, such as "Step 1, title", so they are translated part by part. */
export const fieldLabel = (label: string) => (known(label) ? tx(label) : label.startsWith('Label for ') ? tx('Label for {a}', { a: label.slice(10) }) : label.split(', ').map((part) => { const [, word, n = ''] = part.match(/^(.*?)( \d+)?$/)!; const w = word.charAt(0).toUpperCase() + word.slice(1); return tx(w) + n }).join(adminLang() === 'ar' ? '، ' : ', '))
export const pageInfo = (id: PageId) => PAGES[id]

const PROPERTY: Field[] = [
  { key: 'short', label: 'Short description', long: true, hint: 'One or two sentences, shown on the property card.' },
  { key: 'lead', label: 'Full description', long: true },
  { key: 'district', label: 'Location, in words', long: true },
  { key: 'arrival', label: 'Arrival instructions', long: true, hint: 'One step per line.' },
]
const CATEGORY: Field[] = [
  { key: 'name', label: 'Name' }, { key: 'text', label: 'Description', long: true },
  { key: 'beds', label: 'Bed configuration', hint: 'Leave empty until it is verified.' }, { key: 'note', label: 'Note to visitors', long: true },
]

export function groupsOf(id: DocId, v: DocValue): Group[] {
  if (id.startsWith('property:')) return [{ id: 'texts', title: 'Texts', fields: PROPERTY }]
  if (id.startsWith('category:')) return [{ id: 'texts', title: 'Texts', fields: CATEGORY }]
  const d = v.data as PageData
  return PAGES[id as PageId].groups.map((group) => {
    const own: Field[] = group.custom === 'promos' ? (d.promos ?? []).flatMap((p, i) => [{ key: `promo.${p.id}.title`, label: `Block ${i + 1}, title` }, { key: `promo.${p.id}.text`, label: `Block ${i + 1}, text`, long: true }, { key: `promo.${p.id}.cta`, label: `Block ${i + 1}, button` }])
      : group.custom === 'stats' ? (d.stats ?? []).map((s) => ({ key: `stat.${s.id}`, label: s.value ? `Label for ${s.value}` : 'Label for the figure' }))
        : group.custom === 'faq' ? (d.items ?? []).flatMap((q, i) => [{ key: `q.${q.id}`, label: `Question ${i + 1}` }, { key: `a.${q.id}`, label: `Answer ${i + 1}`, long: true }]) : []
    return own.length ? { ...group, fields: [...group.fields, ...own] } : group
  })
}
export const fieldsOf = (id: DocId, v: DocValue) => groupsOf(id, v).flatMap((x) => x.fields)
/** Optional texts do not count as missing translations unless another language has them. */
export function progress(id: DocId, v: DocValue, lang: Lang) {
  const fields = fieldsOf(id, v).filter((f) => (['fr', 'en', 'ar'] as Lang[]).some((l) => textOf(v, f.key, l).trim()))
  const done = fields.filter((f) => textOf(v, f.key, lang).trim()).length
  return { done, total: fields.length, missing: fields.length - done, check: (v.review?.[lang] ?? []).filter((k) => fields.some((f) => f.key === k)).length }
}

export const propertyName = (p: PropertyData) => p.name || tx('Untitled')
export function docTitle(id: DocId, value?: DocValue): string {
  const v = value ?? getDoc(id)?.value
  if (id.startsWith('property:')) return v ? propertyName(v.data as PropertyData) : id.slice(9)
  if (id.startsWith('category:')) {
    if (!v) return id.slice(9)
    const p = getDoc<PropertyData>(`property:${(v.data as CategoryData).property}`)
    return `${v.texts[adminLang()]?.name || v.texts.en?.name || v.texts.fr?.name || v.texts.ar?.name || tx('Untitled')}${p ? `, ${propertyName(p.value.data)}` : ''}`
  }
  return tx(PAGES[id as PageId].title)
}
/** Where the content shows up on the public site. */
export function publicPath(id: DocId, v: DocValue) {
  if (id.startsWith('property:')) return `/accommodation/${(v.data as PropertyData).slug}`
  if (id.startsWith('category:')) return `/accommodation/${(v.data as CategoryData).property}?category=${(v.data as CategoryData).id}`
  return PAGES[id as PageId].path
}
/** Images used on pages, for "Used in" and for choosing another one. */
export const pageSlots = (Object.entries(PAGES) as [PageId, (typeof PAGES)[PageId]][]).flatMap(([id, p]) => p.groups.flatMap((x) => (x.slots ?? []).map((s) => ({ ...s, page: id }))))
export const FAQ_NAMES: Record<(typeof FAQ_CATEGORIES)[number], string> = { booking: 'Booking', arrival: 'Payment and arrival', stay: 'During the stay', other: 'Other questions' }
