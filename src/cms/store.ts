import { SITE } from '../config/site'
import { setDetails, type Category, type Detail } from '../data/details'
import { MEDIA } from '../data/media'
import { setProperties } from '../data/properties'
import { DETAIL_DICTS, DICTS, LANGS, setLive, type CategoryText, type LiveTexts, type PropertyText } from '../i18n/dicts'
import { rewritten } from '../i18n/rewritten'
import type { Lang, Photo, Property } from '../types'
import { DEMO_LOG, DEMO_USERS } from './demo'
import { PAGE_IDS, ROLE_PERMS, TIER_BEDROOMS, TIER_GROUP, type CategoryData, type ContactData, type DocId, type DocValue, type LogEntry, type MediaInfo, type PageData, type Perm, type PropertyData, type SettingsData, type User } from './model'
import { bannerOf, MEDIA_SEEDS, SEEDS, seedPages } from './seeds'
import { contentChanged } from './signal'

seedPages((l) => DICTS[l])

/** Demo only: this browser's localStorage stands in for the database. */
const KEY = 'bhs.cms'
const UPLOADS = 'bhs.cms-uploads'
export const SESSION = 'bhs.admin-session'

export interface StoredDoc { draft?: DocValue; published?: DocValue; deleted?: boolean; updatedAt?: string; updatedBy?: string; publishedAt?: string }
interface State { docs: Record<string, StoredDoc>; media: Record<string, Partial<MediaInfo>>; users: User[]; log: LogEntry[]; seen?: string; /** Set once the accounts know the clients section */ clients?: boolean; partners?: boolean; /** Text revision this content was saved with */ revision?: number }

const fresh = (): State => ({ docs: {}, media: {}, users: DEMO_USERS, log: DEMO_LOG })
const parse = <T,>(key: string, fallback: T): T => {
  try {
    return { ...fallback, ...(JSON.parse(localStorage.getItem(key) ?? 'null') as T | null) }
  } catch {
    return fallback
  }
}
/**
 * Content saved in this browser before the text revision of December 2026 would hide the approved texts. Saved versions of the rewritten
 * texts are dropped, and so are the fictional listings (revision 1). Arabic joins the languages saved before it was published (revision 2).
 * The rest is kept.
 */
const REVISION = 2
function revise(s: State): State {
  const from = s.revision ?? 0
  if (from >= REVISION) return s
  const old = (id: string, key: string) => from < 1 && (rewritten(key) || /^(stat\.units|a\.q[134])$/.test(key) || (/^property:thon-(residence-florence|hotel-bristol-stephanie)$/.test(id) && (key === 'lead' || key === 'short')))
  const clean = (id: string, v?: DocValue): DocValue | undefined => v && {
    ...v,
    data: id === 'settings' ? { ...(v.data as SettingsData), languages: LANGS.filter((l) => l === 'ar' || (v.data as SettingsData).languages.includes(l)) } : v.data,
    texts: Object.fromEntries(Object.entries(v.texts).map(([l, t]) => [l, Object.fromEntries(Object.entries(t ?? {}).filter(([k]) => !old(id, k)))])),
  }
  const docs = Object.entries(s.docs).filter(([id, d]) => !id.startsWith('property:sample-') && !((d.published ?? d.draft)?.data as { sample?: boolean } | undefined)?.sample)
  return { ...s, revision: REVISION, docs: Object.fromEntries(docs.map(([id, d]) => [id, { ...d, draft: clean(id, d.draft), published: clean(id, d.published) }])) }
}
/** Accounts saved before the clients or the partners section existed receive it with their role. */
function load(): State {
  const s = revise(parse(KEY, fresh()))
  const missing: Perm[] = [...(s.clients ? [] : (['clients'] as const)), ...(s.partners ? [] : (['partners', 'partnerReview'] as const))]
  return missing.length ? { ...s, clients: true, partners: true, users: s.users.map((u) => ({ ...u, perms: [...u.perms, ...missing.filter((p) => ROLE_PERMS[u.role].includes(p) && !u.perms.includes(p))] })) } : s
}
let state = load()
export const getState = () => state

export function hasSession() {
  try {
    return !!(sessionStorage.getItem(SESSION) ?? localStorage.getItem(SESSION))
  } catch {
    return false
  }
}
/** The admin names its preview windows. Without an admin session the name has no effect. */
export const PREVIEW_NAME = 'bhs-preview'
/** An inactive property or category can still be previewed on its own. */
const previewed = () => window.name.slice(PREVIEW_NAME.length + 1)
export const isPreview = () => window.name.startsWith(PREVIEW_NAME) && hasSession()

/** False when the browser refuses to store more. */
function save(next: State): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(next))
  } catch {
    return false
  }
  state = next
  applyContent()
  return true
}
export const update = (change: (s: State) => State) => save(change(structuredClone(state)))
export const restore = (s: State) => save(s)

/* ---------- documents ---------- */
export interface Doc<D = unknown> extends Omit<StoredDoc, 'draft' | 'published'> { id: DocId; draft?: DocValue<D>; published?: DocValue<D>; /** Draft if there is one */ value: DocValue<D> }
export function getDoc<D = unknown>(id: DocId): Doc<D> | undefined {
  const s = state.docs[id]
  const published = s?.published ?? SEEDS[id]
  const value = s?.draft ?? published
  return value && !s?.deleted ? ({ ...s, id, published, value } as unknown as Doc<D>) : undefined
}
const list = <D extends { order: number }>(prefix: string) => [...new Set([...Object.keys(SEEDS), ...Object.keys(state.docs)])].filter((id) => id.startsWith(prefix)).map((id) => getDoc<D>(id as DocId)).filter((d) => !!d).sort((a, b) => a.value.data.order - b.value.data.order)
export const propertyDocs = () => list<PropertyData>('property:')
export const categoryDocs = () => list<CategoryData>('category:')
export const allDocs = (): Doc[] => [...PAGE_IDS.map((id) => getDoc(id)!), ...propertyDocs(), ...categoryDocs()]
export const draftDocs = () => allDocs().filter((d) => d.draft)

export const mediaInfo = (id: string): MediaInfo | undefined => {
  const seed = MEDIA_SEEDS[id]
  const own = state.media[id]
  return seed || own ? ({ ...seed, ...own } as MediaInfo) : undefined
}
export const mediaIds = () => [...new Set([...Object.keys(state.media), ...Object.keys(MEDIA_SEEDS)])].filter((id) => !mediaInfo(id)?.hidden)
export function saveUpload(id: string, src: string | null): boolean {
  const next = { ...MEDIA.uploads }
  if (src) next[id] = src
  else delete next[id]
  try {
    localStorage.setItem(UPLOADS, JSON.stringify(next))
  } catch {
    return false
  }
  MEDIA.uploads = next
  return true
}

/* ---------- from documents to the public site ---------- */
const filled = (s?: string) => (s?.trim() ? s : undefined)
/** A missing translation falls back to French, the primary language, then to any other. */
const text = (v: DocValue, key: string, lang: Lang) => filled(v.texts[lang]?.[key]) ?? filled(v.texts.fr?.[key]) ?? filled(v.texts.en?.[key]) ?? filled(v.texts.ar?.[key]) ?? ''

function setPath(root: unknown, path: string, value: string) {
  const keys = path.split('.')
  const last = keys.pop()!
  const parent = keys.reduce<unknown>((o, k) => (o as Record<string, unknown> | undefined)?.[k], root) as Record<string, unknown> | undefined
  if (parent && typeof parent[last] === 'string' && value.trim()) parent[last] = value
}

export function applyContent() {
  const draft = isPreview()
  const pick = <D,>(d?: Doc<D>) => (draft ? d?.value : d?.published)
  const page = <D = PageData,>(id: DocId) => pick(getDoc<D>(id))!
  const live = <D extends { active: boolean }>(docs: Doc<D>[]) => docs.filter((x) => { const v = pick(x); return !!v && (v.data.active || (draft && x.id === previewed())) }).map((x) => pick(x)!)

  MEDIA.uploads = parse(UPLOADS, {})
  MEDIA.official = new Set(Object.keys(state.media).filter((id) => mediaInfo(id)?.official))
  MEDIA.alt = Object.fromEntries(Object.entries(state.media).map(([id, m]) => [id, m.alt ?? {}]))

  const categories = live(categoryDocs())
  const properties = live(propertyDocs())
  const details: Record<string, Detail> = {}
  const publicList: Property[] = properties.map(({ data: p }) => {
    const own = categories.filter((k) => k.data.property === p.slug)
    const groups = [...new Set(own.map((k) => TIER_GROUP[k.data.tier]))].map((id) => ({
      id, categories: own.filter((k) => TIER_GROUP[k.data.tier] === id).map(({ data: k }): Category => ({ ...k, bedrooms: TIER_BEDROOMS[k.tier], photos: k.photos.length ? k.photos.map((x) => ({ ...x, category: k.id })) : p.photos.slice(0, 1) })),
    }))
    const main = p.hero || p.photos[0]?.id || 'living-kitchen'
    if (own.length) {
      details[p.slug] = {
        slug: p.slug, hero: main, gallery: p.photos.length ? p.photos : [{ id: main, room: 'living' }], groups, official: p.source === 'official',
        services: p.services.length ? { photo: p.slug === 'thon-residence-florence' ? { id: 'bristol/fitness', room: 'fitness' } : undefined, items: p.services } : undefined,
        facilities: p.facilities.length ? p.facilities.map((f) => ({ ...f, photo: f.photo || main })) : undefined,
        groupStays: p.kind === 'hotel' ? { photo: p.groupPhoto || 'meeting-space' } : undefined,
        arrival: { place: { name: p.name, address: p.address ?? '', photo: p.slug === 'thon-hotel-bristol-stephanie' ? 'bristol/facade' : (p.photos.find((x) => x.room === 'facade' || x.room === 'garden')?.id ?? main) }, keys: p.keys?.name ? p.keys : undefined },
      }
    }
    const rooms = p.kind === 'apartment' && own.length ? [...new Set(own.map((k) => TIER_BEDROOMS[k.data.tier]!))].sort() : p.bedroomOptions
    const cover: Photo = p.photos.find((x) => x.id === main) ?? { id: main, room: 'living' }
    return { ...p, name: p.name || undefined, bedroomOptions: rooms, photos: [cover, ...p.photos.filter((x) => x.id !== main)] }
  })
  setProperties(publicList)
  setDetails(details)

  const contact = page<ContactData>('contact')
  const settings = page<SettingsData>('settings').data
  Object.assign(SITE, { name: settings.siteName, logo: settings.logo, defaultLang: settings.defaultLang, languages: LANGS.filter((l) => settings.languages.includes(l)), social: settings.social, email: contact.data.email, officePhone: contact.data.officePhone, mobilePhone: contact.data.mobilePhone, address: contact.data.address })

  const texts = PAGE_IDS.map((id) => page(id))
  const home = page('home')
  const about = page('about')
  const faq = page('faq')
  setLive(Object.fromEntries(LANGS.map((lang): [Lang, LiveTexts] => {
    const c = structuredClone(DICTS[lang])
    const base = DETAIL_DICTS[lang]
    for (const v of texts) for (const [path, value] of Object.entries(v.texts[lang] ?? {})) setPath(c, path, value)
    const propertyTexts = Object.fromEntries(properties.map((v): [string, PropertyText] => [v.data.slug, { short: text(v, 'short', lang), lead: text(v, 'lead', lang), district: text(v, 'district', lang), arrival: text(v, 'arrival', lang) }]))
    const categoryTexts = Object.fromEntries(categories.map((v): [string, CategoryText] => [v.data.id, { name: text(v, 'name', lang), text: text(v, 'text', lang), beds: text(v, 'beds', lang), note: text(v, 'note', lang) }]))
    const x = {
      images: Object.assign({}, ...texts.map((v) => v.data.images ?? {})) as Record<string, string>,
      featured: home.data.featured ?? [],
      banner: bannerOf(home.data).map((s) => ({ ...s, room: mediaInfo(s.image)?.room ?? 'living' })),
      bannerSeconds: home.data.bannerSeconds ?? 6,
      promos: (home.data.promos ?? []).filter((p) => p.on).map((p) => ({ ...p, title: text(home, `promo.${p.id}.title`, lang), text: text(home, `promo.${p.id}.text`, lang), cta: text(home, `promo.${p.id}.cta`, lang) })),
      stats: (about.data.stats ?? []).map((s) => ({ ...s, label: text(about, `stat.${s.id}`, lang) })),
      faq: (faq.data.items ?? []).map((i) => ({ category: i.category, q: text(faq, `q.${i.id}`, lang), a: text(faq, `a.${i.id}`, lang) })),
      hours: text(contact, 'office.hours', lang),
    }
    return [lang, { c, d: { ...base, categories: categoryTexts, properties: propertyTexts }, x }]
  })) as Record<Lang, LiveTexts>)
  contentChanged()
}

/** Called once before the first render. Published changes made in another tab show up without a reload. */
export function startContent() {
  applyContent()
  window.addEventListener('storage', (e) => {
    if (e.key !== KEY && e.key !== UPLOADS && e.key !== null) return
    state = load()
    applyContent()
  })
}

export function resetContent() {
  localStorage.removeItem(KEY)
  localStorage.removeItem(UPLOADS)
  state = load()
  applyContent()
}
