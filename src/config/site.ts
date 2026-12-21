/**
 * Single place to update BHS contact details.
 * Source: BHS_Hospitality_Brief_Web.pdf (v02, 21.12.2026), "Coordonnées actuelles à tester".
 */
export const SITE = {
  name: 'BHS Hospitality',
  contactName: 'Fouad El Mheddeb',
  email: 'fouad@bhsagency.com',
  officePhone: '+32 2 899 05 99',
  mobilePhone: '+32 483 02 02 25',
  whatsapp: 'https://wa.me/32483020225',
} as const

export const telHref = (n: string) => `tel:${n.replace(/\s/g, '')}`
/** Messages must never contain personal data: they end up in a URL. */
export const waHref = (message: string) => `${SITE.whatsapp}?text=${encodeURIComponent(message)}`
