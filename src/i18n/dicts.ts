import type { Lang, Photo } from '../types'
import dEn, { type DetailDict } from './details/en'
import dFr from './details/fr'
import dAr from './details/ar'
import en, { type Dict } from './en'
import fr from './fr'
import ar from './ar'

/** Texts as delivered. The admin's published changes are applied to copies, never to these. */
export const LANGS: Lang[] = ['fr', 'en', 'ar']
export const DICTS: Record<Lang, Dict> = { en, fr, ar }
export const DETAIL_DICTS: Record<Lang, DetailDict> = { en: dEn, fr: dFr, ar: dAr }

/** Categories and properties can be added in the admin, so they are looked up by any id. */
export type CategoryText = { name: string; text: string; beds: string; note: string }
export type PropertyText = { short: string; lead: string; district: string; arrival: string }
export type LiveDetailDict = Omit<DetailDict, 'categories' | 'properties'> & { categories: Record<string, CategoryText>; properties: Record<string, PropertyText> }
export interface LivePromo { id: string; image: string; link: string; title: string; text: string; cta: string }
export interface LiveExtras {
  images: Record<string, string>
  featured: string[]
  promos: LivePromo[]
  banner: LiveSlide[]
  bannerSeconds: number
  stats: { id: string; value: string; label: string }[]
  faq: { q: string; a: string; category: string }[]
  hours: string
}
/** A picture of the homepage banner, with the page it opens */
export interface LiveSlide { id: string; image: string; link: string; room: Photo['room'] }
export interface LiveTexts { c: Dict; d: LiveDetailDict; x: LiveExtras }
const start = (l: Lang): LiveTexts => ({ c: DICTS[l], d: DETAIL_DICTS[l] as unknown as LiveDetailDict, x: { images: {}, featured: [], promos: [], banner: [], bannerSeconds: 6, stats: [], faq: [], hours: '' } })
export let LIVE: Record<Lang, LiveTexts> = { en: start('en'), fr: start('fr'), ar: start('ar') }
export const setLive = (v: Record<Lang, LiveTexts>) => { LIVE = v }
