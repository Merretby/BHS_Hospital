import type { Lang } from '../types'

/**
 * Single place to update BHS contact details.
 * Source: BHS_Hospitality_Brief_Web.pdf (v02, 21.12.2026), "Coordonnées actuelles à tester".
 */
/** The portrait and biography of the founder stay off the website until Fouad El Mheddeb approves them. See components/Founder.tsx */
export const FOUNDER_APPROVED: boolean = false

export const SITE_BASE = {
  name: 'BHS Hospitality',
  email: 'fouad@bhsagency.com',
  officePhone: '+32 2 899 05 99',
  mobilePhone: '+32 483 02 02 25',
}
/** Live values: the admin's published settings are copied in here by cms/store.ts. */
export const SITE = {
  ...SITE_BASE,
  address: '',
  /** Photo id from the media library, or empty for the official BHS logo */
  logo: '',
  defaultLang: 'fr' as Lang,
  languages: ['fr', 'en', 'ar'] as Lang[],
  social: {} as Record<string, string>,
}

export const telHref = (n: string) => `tel:${n.replace(/\s/g, '')}`
/** Messages must never contain personal data: they end up in a URL. */
export const waHref = (message: string) => `https://wa.me/${SITE.mobilePhone.replace(/\D/g, '')}?text=${encodeURIComponent(message)}`
