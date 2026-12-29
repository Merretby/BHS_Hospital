import type { AreaId, Lang, Photo } from '../types'
import { TIER_GROUP, type CategoryData, type DocValue, type PropertyData } from '../cms/model'
import { getDoc, mediaInfo, propertyDocs, saveUpload } from '../cms/store'
import { change, publish, setActive } from '../admin/core'
import type { Content, Property } from './model'
import { fileData } from './files'

/**
 * From an approved partner property to the public website. It becomes an ordinary property of the content manager, so
 * texts, translations and photos can then be improved there. Prices and availability are never copied: BHS quotes on request.
 */
const plain = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
export const slugFor = (p: Property) => p.slug ?? `${plain(p.live!.fields.name).slice(0, 40) || 'property'}-${p.id.split('-')[1]}`
const num = (v?: string) => (v && /^\d+$/.test(v) ? Number(v) : undefined)
const has = (c: Content, f: string) => ((c.fields.facilities ?? '').split(',').includes(f) ? true : undefined)

export interface SiteChoice { area: AreaId; lang: Lang; /** BHS has checked that the photos show this property and may be used */ genuine: boolean }
export function putOnSite(p: Property, choice?: SiteChoice): string | undefined {
  const c = p.live!
  const slug = slugFor(p)
  const old = getDoc<PropertyData>(`property:${slug}`)?.value
  const hotel = c.units.some((u) => TIER_GROUP[u.tier] !== 'apartments') || c.fields.kind === 'hotel'
  const lang = choice?.lang ?? 'fr'
  // Uploaded photos join the media library
  for (const x of c.photos) {
    const data = fileData(x.id)
    if (data && !saveUpload(x.id, data)) return
  }
  const own = c.photos.filter((x) => fileData(x.id))
  const room = (id: string): Photo['room'] => mediaInfo(id)?.room ?? (hotel ? 'hotelRoom' : 'living')
  const photo = (x: { id: string }): Photo => ({ id: x.id, room: room(x.id) })
  if (own.length && !change('New image added', 'Media library', c.fields.name, (s) => ({ ...s, media: { ...s.media, ...Object.fromEntries(own.map((x) => [x.id, { name: x.text || c.fields.name, alt: x.text ? { [lang]: x.text } : {}, source: 'Accommodation partner', credit: '', room: room(x.id), official: choice?.genuine ?? s.media[x.id]?.official ?? false, uploadedAt: new Date().toISOString() }])) } }))) return
  const data: PropertyData = {
    services: [], facilities: [], order: Math.max(0, ...propertyDocs().map((d) => d.value.data.order)) + 1, ...old?.data,
    slug, kind: hotel ? 'hotel' : 'apartment', name: c.fields.name, area: choice?.area ?? old?.data.area ?? 'city-centre', active: true, source: 'demo', address: c.fields.address,
    photos: c.photos.map(photo), hero: c.cover || c.photos[0]?.id, guests: num(c.fields.guests), kitchen: has(c, 'kitchen'), lift: has(c, 'lift'), wifi: has(c, 'wifi'), parking: has(c, 'parking'),
  }
  const text = { short: c.fields.description, lead: c.fields.description, district: c.fields.area ?? '' }
  // A text that BHS improved in the content manager is kept
  const value: DocValue<PropertyData> = { data, texts: old ? old.texts : { [lang]: text } }
  if (!publish(`property:${slug}`, value)) return
  c.units.forEach((u, i) => {
    const id = `${slug}-${plain(u.id)}`
    const before = getDoc<CategoryData>(`category:${id}`)?.value
    const k: CategoryData = { equipment: [], ...before?.data, id, property: slug, tier: u.tier, order: i + 1, active: true, guests: num(u.guests), sizeFrom: num(u.size), bathrooms: num(u.bathrooms), photos: c.photos.filter((x) => x.place === u.id).map(photo) }
    publish(`category:${id}`, { data: k, texts: before?.texts ?? { [lang]: { name: u.name, text: u.text, beds: u.beds, note: '' } } })
  })
  return slug
}
export function takeOffSite(slug?: string) {
  const doc = slug ? getDoc<PropertyData>(`property:${slug}`) : undefined
  return !doc || setActive(doc, false)
}
