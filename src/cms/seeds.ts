import { SITE_BASE } from '../config/site'
import { BASE_DETAILS } from '../data/details'
import { BASE_PROPERTIES } from '../data/properties'
import { DETAIL_DICTS, LANGS } from '../i18n/dicts'
import { isThonPhoto } from '../data/media'
import type { Lang, Photo } from '../types'
import { PAGE_IDS, type CategoryData, type DocId, type DocValue, type FaqCategory, type MediaInfo, type PageData, type PropertyData, type Slide, type Texts, type Tier } from './model'

const each = (make: (l: Lang) => Record<string, string>): Texts => Object.fromEntries(LANGS.map((l) => [l, make(l)]))
const HOTEL = 'Thon Hotel Bristol Stephanie'

/** The website as delivered. Nothing here is stored: the browser only keeps what the admin changes. */
export const SEEDS: Record<string, DocValue> = {}
const put = (id: DocId, data: object, texts: Texts = {}) => { SEEDS[id] = { texts, data } }

BASE_PROPERTIES.forEach((p, order) => {
  const detail = BASE_DETAILS[p.slug]
  const data: PropertyData = {
    ...p, name: p.name ?? '', order, active: true, source: detail ? 'official' : 'demo',
    photos: detail ? detail.gallery : p.photos, hero: detail?.hero,
    address: detail?.arrival.place.address, keys: detail?.arrival.keys, services: detail?.services?.items ?? [], facilities: detail?.facilities ?? [], groupPhoto: detail?.groupStays?.photo,
  }
  put(`property:${p.slug}`, data, detail && each((l) => {
    const t = (DETAIL_DICTS[l].properties as Record<string, { district: string; lead: string; short: string }>)[p.slug]
    const a = DETAIL_DICTS[l].arrival
    return { short: t.short, lead: t.lead, district: t.district, arrival: (detail.arrival.keys ? a.keysSteps : a.hotelSteps).join('\n') }
  }))
  detail?.groups.forEach((g, gi) => g.categories.forEach((k, ki) => {
    const { bedrooms, ...rest } = k
    const tier: Tier = g.id === 'apartments' ? (['studio', 'one', 'two', 'three'] as const)[bedrooms ?? 0] : g.id
    const c: CategoryData = { ...rest, property: p.slug, tier, order: gi * 10 + ki, active: true }
    put(`category:${k.id}`, c, each((l) => ({ ...(DETAIL_DICTS[l].categories as Record<string, Record<string, string>>)[k.id] })))
  }))
})

const FAQ: FaqCategory[] = ['booking', 'booking', 'booking', 'arrival', 'stay', 'stay']
const BANNER: Slide[] = [
  { id: 'b1', image: 'living-kitchen', link: '' },
  { id: 'b2', image: 'florence/two-living', link: '/accommodation/thon-residence-florence' },
  { id: 'b3', image: 'bristol/suite-living', link: '/accommodation/thon-hotel-bristol-stephanie' },
]
/** Pages saved before the banner existed keep the single picture that was chosen then. */
export const bannerOf = (d: PageData): Slide[] => (d.banner?.length ? d.banner : d.images?.['home.hero'] ? [{ ...BANNER[0], image: d.images['home.hero'] }, ...BANNER.slice(1)] : BANNER)
const pages: Record<(typeof PAGE_IDS)[number], object> = {
  home: { images: {}, banner: BANNER, bannerSeconds: 6, featured: ['thon-residence-florence', 'thon-hotel-bristol-stephanie'], promos: [] } satisfies PageData,
  about: { images: {}, stats: [{ id: 'units', value: '250+' }] } satisfies PageData,
  who: { images: {} }, services: { images: {} }, extended: { images: {} },
  contact: { email: SITE_BASE.email, officePhone: SITE_BASE.officePhone, mobilePhone: SITE_BASE.mobilePhone, address: '' },
  faq: { items: FAQ.map((category, i) => ({ id: `q${i + 1}`, category })) } satisfies PageData,
  settings: { siteName: SITE_BASE.name, logo: '', defaultLang: 'fr', languages: ['fr', 'en', 'ar'], social: {} },
}
export function seedPages(dict: (l: Lang) => { about: { statUnits: string; faq: { q: string; a: string }[] } }) {
  PAGE_IDS.forEach((id) => put(id, pages[id]))
  SEEDS.about.texts = each((l) => ({ 'stat.units': dict(l).about.statUnits }))
  SEEDS.faq.texts = each((l) => Object.fromEntries(dict(l).about.faq.flatMap((x, i) => [[`q.q${i + 1}`, x.q], [`a.q${i + 1}`, x.a]])))
}

const STOCK: [string, Photo['room']][] = [
  ...(['living-beige', 'living-bright', 'living-grey', 'living-kitchen', 'living-loft', 'living-mirror', 'living-open', 'living-parquet', 'living-sunny', 'living-tan', 'living-white', 'studio-yellow'] as const).map((x): [string, Photo['room']] => [x, 'living']),
  ...(['bedroom-grey', 'bedroom-oak', 'bedroom-plants', 'bedroom-sunlit', 'bedroom-white'] as const).map((x): [string, Photo['room']] => [x, 'bedroom']),
  ...(['bathroom-dark', 'bathroom-glass', 'bathroom-tub'] as const).map((x): [string, Photo['room']] => [x, 'bathroom']),
  ...(['kitchen-black', 'kitchen-island', 'kitchen-white'] as const).map((x): [string, Photo['room']] => [x, 'kitchen']),
  ['dining-green', 'dining'], ['dining-light', 'dining'], ['stairs', 'stairs'], ['hotel-calm', 'hotelRoom'], ['hotel-classic', 'hotelRoom'], ['hotel-modern', 'hotelRoom'], ['hotel-suite', 'hotelRoom'], ['hotel-salon', 'lounge'],
  ['meeting-space', 'meeting'], ['office', 'meeting'], ['brussels-berlaymont', 'facade'], ['brussels-cinquantenaire', 'facade'], ['brussels-grand-place', 'facade'],
]
const title = (id: string) => {
  const s = id.replace('/', ', ').replace(/-/g, ' ')
  return s[0].toUpperCase() + s.slice(1)
}
export const MEDIA_SEEDS: Record<string, MediaInfo> = {}
Object.values(BASE_DETAILS).forEach((d) => d.gallery.forEach((p) => {
  MEDIA_SEEDS[p.id] = { name: title(p.id), alt: {}, room: p.room, official: true, source: `Official page of ${p.id.startsWith('bristol') ? HOTEL : 'Thon Residence Florence'}, 21.12.2026`, credit: p.id === 'bristol/breakfast-tray' ? 'Thon Hotels, Carl Filip Olsson' : 'Thon Hotels' }
}))
STOCK.forEach(([id, room]) => {
  const wiki = id === 'brussels-berlaymont' || id === 'brussels-grand-place'
  MEDIA_SEEDS[id] = { name: title(id), alt: {}, room, official: isThonPhoto(id), source: wiki ? 'Wikimedia Commons' : 'Unsplash', credit: wiki ? 'Author and licence to be checked' : '' }
})
