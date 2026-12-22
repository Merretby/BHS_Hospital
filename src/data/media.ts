/** Facts about photos that the media library can change. Filled by cms/store.ts. */
export const MEDIA = {
  /** Uploaded photos live in this browser as data addresses, the others in public/images */
  uploads: {} as Record<string, string>,
  official: new Set<string>(),
  alt: {} as Record<string, Partial<Record<string, string>>>,
}
export const photoSrc = (id: string, width: 800 | 1600 = 800) => MEDIA.uploads[id] ?? `/images/${id}-${width}.webp`
/** Only these two have a separate crop for phones */
export const PHONE_CROPS = ['florence/two-dining', 'bristol/superior-wide']
export const isThonPhoto = (id: string) => /^(florence|bristol)\//.test(id)
/** Whose building a supplied photo shows. It may not illustrate another property. */
export const ownerOf = (id: string) => (id.startsWith('florence/') ? 'thon-residence-florence' : id.startsWith('bristol/') ? 'thon-hotel-bristol-stephanie' : undefined)
export const isForeign = (id: string, slug: string) => !!ownerOf(id) && ownerOf(id) !== slug
/** Official photos show the named property. All others are labelled as representative. */
export const isOfficial = (id: string) => isThonPhoto(id) || MEDIA.official.has(id)
