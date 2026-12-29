import { shrink } from '../admin/photos'
import { MEDIA, photoSrc } from '../data/media'
import type { FileRef } from './model'

/** Demo only: files live in this browser, next to the records and not inside them. */
const KEY = 'bhs.partner-files'
const read = (): Record<string, string> => {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}') as Record<string, string>
  } catch {
    return {}
  }
}
let files = read()
window.addEventListener('storage', (e) => { if (e.key === KEY || e.key === null) files = read() })
const put = (next: Record<string, string>) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(next))
  } catch {
    return false
  }
  files = next
  return true
}
const id = () => `file-${Math.random().toString(36).slice(2, 10)}`

/** A photo of a partner, or a photo that already belongs to the website (samples). */
export const src = (photo: string, width: 800 | 1600 = 800) => files[photo] ?? MEDIA.uploads[photo] ?? (photo.startsWith('file-') ? '' : photoSrc(photo, width))
export const fileData = (f: string) => files[f]
export const resetFiles = () => { localStorage.removeItem(KEY); files = {} }

export const MAX_FILE = 400_000
export const FULL = 'This browser’s demo storage is full. Use smaller files, or reset the demonstration in the admin settings.'
export type Added = { ok: FileRef } | { error: string }
/** Images are reduced. Other files are kept as they are, so they must be small. */
export async function addFile(file: File, imagesOnly?: boolean): Promise<Added> {
  const image = /^image\/(jpeg|png|webp|avif)$/.test(file.type)
  if (!image && (imagesOnly || file.type !== 'application/pdf')) return { error: imagesOnly ? '{name} is not a JPG, PNG, WebP or AVIF image.' : '{name} is not a PDF or an image.' }
  if (image ? file.size > 20e6 : file.size > MAX_FILE) return { error: image ? '{name} is larger than 20 MB.' : '{name} is larger than 400 KB. This demonstration keeps files in the browser, so use a small one.' }
  try {
    const data = image ? await shrink(file, 1200) : await new Promise<string>((done, fail) => { const r = new FileReader(); r.onload = () => done(String(r.result)); r.onerror = () => fail(r.error); r.readAsDataURL(file) })
    const key = id()
    if (!put({ ...files, [key]: data })) return { error: FULL }
    return { ok: { id: key, name: file.name, type: image ? 'image/webp' : file.type, size: image ? Math.round(data.length * 0.75) : file.size } }
  } catch {
    return { error: '{name} could not be read.' }
  }
}
