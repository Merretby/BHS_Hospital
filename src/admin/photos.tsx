import { useRef, useState, type ReactNode } from 'react'
import { ArrowLeft, ArrowRight, ImagePlus, Trash2, Upload } from 'lucide-react'
import { isForeign, isOfficial, isThonPhoto, photoSrc } from '../data/media'
import { bannerOf } from '../cms/seeds'
import { mediaIds, mediaInfo, saveUpload } from '../cms/store'
import type { DocId, PageData, PropertyData, CategoryData } from '../cms/model'
import { allDocs, type Doc } from '../cms/store'
import type { Photo } from '../types'
import { count, show, tx } from './i18n'
import { change, newId, useCms } from './core'
import { docTitle, pageSlots } from './fields'
import { Btn, Chips, FULL, IconBtn, Modal, SearchBox, useUi } from './ui'

/** Shrinks the image in the browser, so a few of them fit in the demo storage. */
export async function shrink(file: File, max = 1400): Promise<string> {
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    const scale = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale))
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale))
    canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height)
    // WebP keeps the transparency of a logo
    return canvas.toDataURL('image/webp', 0.78)
  } finally {
    URL.revokeObjectURL(url)
  }
}
export function useUpload() {
  const { toast } = useUi()
  const [busy, setBusy] = useState(false)
  const upload = async (files: Iterable<File>) => {
    setBusy(true)
    const done: string[] = []
    for (const file of files) {
      if (!/^image\/(jpeg|png|webp|avif)$/.test(file.type)) { toast(tx('{name} is not a JPG, PNG, WebP or AVIF image.', { name: file.name }), true); continue }
      if (file.size > 20e6) { toast(tx('{name} is larger than 20 MB.', { name: file.name }), true); continue }
      try {
        const id = `upload-${newId()}`
        const name = file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ')
        if (!saveUpload(id, await shrink(file))) { toast(FULL, true); break }
        if (!change('New image added', 'Media library', name, (s) => ({ ...s, media: { [id]: { name, alt: {}, source: 'Uploaded in the admin', credit: '', room: 'living', official: false, uploadedAt: new Date().toISOString() }, ...s.media } }))) {
          saveUpload(id, null)
          toast(FULL, true)
          break
        }
        done.push(id)
      } catch {
        toast(tx('{name} could not be read as an image.', { name: file.name }), true)
      }
    }
    setBusy(false)
    if (done.length) toast(count('addedImage', done.length))
    return done
  }
  return { upload, busy }
}
export function UploadButton({ onDone, tone, label = 'Upload images' }: { onDone?: (ids: string[]) => void; tone?: 'primary' | 'outline'; label?: string }) {
  const input = useRef<HTMLInputElement>(null)
  const { upload, busy } = useUpload()
  return (
    <>
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple hidden onChange={async (e) => { const files = [...(e.target.files ?? [])]; e.target.value = ''; const ids = await upload(files); if (ids.length) onDone?.(ids) }} />
      <Btn tone={tone} disabled={busy} onClick={() => input.current?.click()}><Upload className="size-4" strokeWidth={1.75} aria-hidden />{busy ? tx('Adding…') : tx(label)}</Btn>
    </>
  )
}

/** Drafts and published versions both count: neither may lose its image. */
export function usesOf(photo: string): { id: DocId; title: string }[] {
  const inDoc = (d: Doc) => [d.value, d.published].some((v) => {
    if (!v) return false
    if (d.id.startsWith('property:')) { const p = v.data as PropertyData; return p.hero === photo || p.groupPhoto === photo || p.photos.some((x) => x.id === photo) || p.facilities.some((f) => f.photo === photo) }
    if (d.id.startsWith('category:')) return (v.data as CategoryData).photos.some((x) => x.id === photo)
    const data = v.data as PageData & { logo?: string }
    return data.logo === photo || (d.id === 'home' && bannerOf(data).some((s) => s.image === photo)) || !!data.promos?.some((p) => p.image === photo) || pageSlots.some((s) => s.page === d.id && (data.images?.[s.key] || s.original) === photo)
  })
  return allDocs().filter(inDoc).map((d) => ({ id: d.id, title: docTitle(d.id) }))
}
export const mediaKind = (id: string) => (id.startsWith('upload-') ? 'upload' : isThonPhoto(id) ? 'official' : 'stock')
const KINDS = [['all', 'All'], ['official', 'Property photos'], ['stock', 'Representative'], ['upload', 'Uploaded']] as const
export function useMediaFilter() {
  useCms()
  const [q, setQ] = useState('')
  const [kind, setKind] = useState<(typeof KINDS)[number][0]>('all')
  const words = q.trim().toLowerCase()
  const ids = mediaIds().filter((id) => (kind === 'all' || mediaKind(id) === kind) && (!words || `${mediaInfo(id)!.name} ${mediaInfo(id)!.room} ${mediaInfo(id)!.credit} ${Object.values(mediaInfo(id)!.alt).join(' ')}`.toLowerCase().includes(words)))
  return { ids, bar: <div className="flex flex-wrap items-center gap-2"><SearchBox label="Search images" value={q} onValue={setQ} /><Chips label="Type of image" value={kind} onChange={setKind} options={KINDS} /></div> }
}
export const Thumb = ({ id, className = '' }: { id: string; className?: string }) => (id && (mediaInfo(id) || id.startsWith('upload-')) ? <img src={photoSrc(id)} alt="" loading="lazy" className={`bg-ivory object-cover ${className}`} /> : <span className={`grid place-items-center bg-ivory text-muted ${className}`}><ImagePlus className="size-5" strokeWidth={1.5} aria-hidden /></span>)

export function PhotoPicker({ onPick, onClose, multiple }: { onPick: (ids: string[]) => void; onClose: () => void; multiple?: boolean }) {
  const { ids, bar } = useMediaFilter()
  const [chosen, setChosen] = useState<string[]>([])
  const toggle = (id: string) => (multiple ? setChosen((now) => (now.includes(id) ? now.filter((x) => x !== id) : [...now, id])) : onPick([id]))
  return (
    <Modal wide title={multiple ? 'Choose images' : 'Choose an image'} onClose={onClose} footer={<><UploadButton onDone={(x) => (multiple ? setChosen([...chosen, ...x]) : onPick(x.slice(0, 1)))} />{multiple && <Btn tone="primary" disabled={!chosen.length} onClick={() => onPick(chosen)}>{chosen.length ? count('addImage', chosen.length) : tx('Add images')}</Btn>}</>}>
      {bar}
      <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {ids.map((id) => (
          <li key={id}><button type="button" aria-pressed={multiple ? chosen.includes(id) : undefined} onClick={() => toggle(id)} className={`w-full overflow-hidden rounded-lg border-2 text-start ${chosen.includes(id) ? 'border-navy' : 'border-line hover:border-champagne'}`}>
            <Thumb id={id} className="aspect-[4/3] w-full" /><span dir="auto" className="block truncate px-2.5 py-1.5 text-sm text-navy rtl:text-right">{mediaInfo(id)!.name}</span>
          </button></li>
        ))}
      </ul>
      {!ids.length && <p className="py-8 text-center">{tx('No image matches. Upload one or change the search.')}</p>}
    </Modal>
  )
}
/** One image, such as a page header. `original` is what the website shows when nothing is chosen. */
export function PhotoField({ label, value, original = '', onChange, note, contain }: { label: string; value: string; original?: string; onChange: (id: string) => void; note?: ReactNode; contain?: boolean }) {
  const [open, setOpen] = useState(false)
  const id = value || original
  return (
    <div role="group" aria-label={show(label)}>
      <p className="label">{show(label)}</p>
      <div className="flex flex-wrap items-center gap-4">
        <Thumb id={id} className={`h-24 w-36 rounded-lg border border-line ${contain ? 'object-contain! p-2' : ''}`} />
        <div>
          <p className="text-sm text-ink">{mediaInfo(id)?.name ?? tx('No image chosen')}{id && !contain && !isOfficial(id) && <span className="block text-muted">{tx('Representative photo')}</span>}</p>
          <div className="mt-2 flex flex-wrap gap-2"><Btn onClick={() => setOpen(true)}>{id ? tx('Replace') : tx('Choose an image')}</Btn>{value && <Btn tone="quiet" onClick={() => onChange('')}>{original ? tx('Use the original') : tx('Remove')}</Btn>}</div>
        </div>
      </div>
      {note && <p className="mt-1.5 text-sm text-muted">{show(note)}</p>}
      {open && <PhotoPicker onClose={() => setOpen(false)} onPick={([x]) => { onChange(x); setOpen(false) }} />}
    </div>
  )
}
export function PhotoList({ photos, onChange, main, onMain, first, slug }: { slug: string; photos: Photo[]; onChange: (p: Photo[]) => void; main?: string; onMain?: (id: string) => void; first?: string }) {
  const [open, setOpen] = useState(false)
  const move = (i: number, by: number) => {
    const next = [...photos]
    ;[next[i], next[i + by]] = [next[i + by], next[i]]
    onChange(next)
  }
  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3"><p className="text-sm text-muted">{count('image', photos.length)}. {show(first)}</p><Btn onClick={() => setOpen(true)}><ImagePlus className="size-4" strokeWidth={1.75} aria-hidden />{tx('Add images')}</Btn></div>
      <ul className="grid gap-3 min-[420px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {photos.map((p, i) => {
          const name = mediaInfo(p.id)?.name ?? p.id
          return (
            <li key={p.id} className="overflow-hidden rounded-lg border border-line">
              <div className="relative"><Thumb id={p.id} className="aspect-[3/2] w-full" />{main === p.id && <span className="absolute start-2 top-2 rounded bg-champagne px-2 py-0.5 text-sm font-semibold text-navy">{tx('Main image')}</span>}</div>
              <p dir="auto" className="truncate px-3 pt-2 text-sm text-navy rtl:text-right">{name}</p>
              {isForeign(p.id, slug) && <p className="px-3 text-sm text-error">{tx('Shows another property')}</p>}
              <div className="flex items-center px-1 pb-1">
                <IconBtn label={tx('Move {name} earlier', { name })} disabled={!i} onClick={() => move(i, -1)}><ArrowLeft className="size-4" /></IconBtn>
                <IconBtn label={tx('Move {name} later', { name })} disabled={i === photos.length - 1} onClick={() => move(i, 1)}><ArrowRight className="size-4" /></IconBtn>
                {onMain && main !== p.id && <button type="button" className="min-h-10 px-2 text-sm font-semibold text-navy hover:underline" onClick={() => onMain(p.id)}>{tx('Set as main')}</button>}
                <IconBtn label={tx('Take {name} out of this gallery', { name })} className="ms-auto text-error" onClick={() => onChange(photos.filter((x) => x !== p))}><Trash2 className="size-4" strokeWidth={1.75} /></IconBtn>
              </div>
            </li>
          )
        })}
      </ul>
      {open && <PhotoPicker multiple onClose={() => setOpen(false)} onPick={(ids) => { onChange([...photos, ...ids.filter((id) => !photos.some((p) => p.id === id)).map((id) => ({ id, room: mediaInfo(id)!.room }))]); setOpen(false) }} />}
    </div>
  )
}
