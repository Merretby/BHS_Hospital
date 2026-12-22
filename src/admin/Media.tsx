import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Trash2 } from 'lucide-react'
import type { CategoryData, DocId, MediaInfo, PropertyData } from '../cms/model'
import { categoryDocs, getDoc, mediaInfo, propertyDocs, saveUpload } from '../cms/store'
import { isOfficial, photoSrc } from '../data/media'
import { LANG_NAMES, LANGS, useI18n } from '../i18n'
import type { Photo, Room } from '../types'
import { locale, tx } from './i18n'
import { can, change, saveDraft } from './core'
import { docTitle } from './fields'
import { canEdit, editPath } from './Layout'
import { mediaKind, Thumb, UploadButton, useMediaFilter, useUpload, usesOf } from './photos'
import { Area, Btn, Choice, Empty, FULL, Input, Modal, Page, Panel, Tick, useUi } from './ui'

const ROOMS: Room[] = ['living', 'dining', 'kitchen', 'bedroom', 'bathroom', 'stairs', 'hotelRoom', 'lounge', 'reception', 'breakfast', 'restaurant', 'bar', 'fitness', 'meeting', 'sauna', 'terrace', 'garden', 'facade']

export default function Media() {
  const { ids, bar } = useMediaFilter()
  const [params, setParams] = useSearchParams()
  const [over, setOver] = useState(false)
  const { upload } = useUpload()
  const id = params.get('image')
  const open = (x?: string) => setParams(x ? { image: x } : {}, { replace: true })
  return (
    <Page title="Media library" lead="All images of the website, with their source and credit." actions={<UploadButton tone="primary" onDone={([x]) => open(x)} />}>
      {bar}
      <div onDragOver={(e) => { e.preventDefault(); setOver(true) }} onDragLeave={() => setOver(false)} onDrop={async (e) => { e.preventDefault(); setOver(false); const [x] = await upload(e.dataTransfer.files); if (x) open(x) }} className={`mt-4 rounded-xl border border-dashed px-4 py-3 text-[0.95rem] ${over || params.has('upload') ? 'border-navy bg-champagne-soft' : 'border-[#b9a67f]'}`}>
        {tx('Drop images here, or use the Upload button. They stay in this browser and are not sent to a server. Upload only images that BHS may publish.')}
      </div>
      <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5">
        {ids.map((x) => {
          const m = mediaInfo(x)!
          return <li key={x}><button type="button" onClick={() => open(x)} className="h-full w-full overflow-hidden rounded-xl border border-line bg-white text-start transition-colors hover:border-champagne"><Thumb id={x} className="aspect-[3/2] w-full" /><span className="block px-3 py-2.5"><span dir="auto" className="block truncate font-semibold text-navy rtl:text-right">{m.name}</span><span dir="auto" className="block truncate text-sm text-muted rtl:text-right">{m.credit || m.source}</span></span></button></li>
        })}
      </ul>
      {!ids.length && <Empty>{tx('No image matches your search.')}</Empty>}
      {id && mediaInfo(id) && !mediaInfo(id)!.hidden && <Details key={id} id={id} onClose={() => open()} />}
    </Page>
  )
}

function Details({ id, onClose }: { id: string; onClose: () => void }) {
  const { room } = useI18n()
  const { ask, toast } = useUi()
  const [m, setM] = useState<MediaInfo>(() => structuredClone(mediaInfo(id)!))
  const [error, setError] = useState('')
  const [target, setTarget] = useState('')
  const [size, setSize] = useState('')
  useEffect(() => {
    const img = new Image()
    img.onload = () => setSize(`${img.naturalWidth} × ${img.naturalHeight} px`)
    img.src = photoSrc(id, 1600)
  }, [id])
  const uses = usesOf(id)
  const set = (patch: Partial<MediaInfo>) => setM({ ...m, ...patch })
  const save = () => {
    if (!m.name.trim()) return setError('Enter a name.')
    const ok = change('Image updated', 'Media library', m.name, (s) => ({ ...s, media: { ...s.media, [id]: m } }))
    toast(ok ? 'Image saved. Descriptions are used on the website at once.' : FULL, !ok)
    if (ok) onClose()
  }
  const assign = () => {
    const doc = getDoc<PropertyData | CategoryData>(target as DocId)
    if (!doc) return
    if (doc.value.data.photos.some((p) => p.id === id)) return toast('This image is already in that gallery.', true)
    const photo: Photo = { id, room: m.room, ...(target.startsWith('category:') && { category: target.slice(9) }) }
    const ok = saveDraft(doc.id, { ...doc.value, data: { ...doc.value.data, photos: [...doc.value.data.photos, photo] } })
    toast(ok ? tx('Added to the draft of {a}. Publish it to show the image.', { a: docTitle(doc.id) }) : FULL, !ok)
    setTarget('')
  }
  const remove = async () => {
    if (!(await ask({ title: tx('Remove {name}?', { name: m.name }), text: 'The image leaves the library. It is not used anywhere on the website.', confirm: 'Remove image', danger: true }))) return
    const own = mediaKind(id) === 'upload'
    const ok = change('Image removed', 'Media library', m.name, (s) => {
      const media = { ...s.media }
      if (own) delete media[id]
      else media[id] = { ...media[id], hidden: true }
      return { ...s, media }
    })
    if (ok && own) saveUpload(id, null)
    toast(ok ? 'Image removed from the library.' : FULL, !ok)
    onClose()
  }
  const targets = [...(can('properties') ? propertyDocs() : []), ...(can('categories') ? categoryDocs() : [])]
  return (
    <Modal wide title={m.name || 'Image'} onClose={onClose} footer={<><Btn tone="danger" className="me-auto" disabled={uses.length > 0} title={uses.length ? 'Replace it where it is used first' : undefined} onClick={remove}><Trash2 className="size-4" strokeWidth={1.75} aria-hidden />{tx('Remove')}</Btn><Btn onClick={onClose}>{tx('Cancel')}</Btn><Btn tone="primary" onClick={save}>{tx('Save')}</Btn></>}>
      <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
        <div className="min-w-0">
          <img src={photoSrc(id, 1600)} alt={m.alt.en || m.name} className="max-h-[50vh] w-full rounded-lg bg-ivory object-contain" />
          <p className="mt-2 text-sm text-muted">{size}{m.uploadedAt && tx(', uploaded {a}', { a: new Date(m.uploadedAt).toLocaleDateString(locale()) })}. {isOfficial(id) ? tx('Shown as a photo of the property.') : tx('Labelled as a representative photo on the website.')}</p>
          <h3 className="mt-5 text-lg">{tx('Used in')}</h3>
          {uses.length ? <ul className="mt-1">{uses.map((u) => <li key={u.id} className="border-b border-line py-1.5 text-[0.95rem]">{canEdit(u.id) ? <Link to={editPath(u.id)} className="text-navy hover:underline">{u.title}</Link> : u.title}</li>)}</ul> : <p className="mt-1 text-[0.95rem]">{tx('Not used on the website.')}</p>}
          {targets.length > 0 && (
            <div className="mt-5 flex flex-wrap items-end gap-2">
              <div className="min-w-0 flex-1 basis-60"><Choice label="Assign to a property or a category" value={target} onValue={setTarget} options={[['', 'Choose'], ...targets.filter((d) => !(d.value.data as PropertyData).sample).map((d) => [d.id, `${d.id.startsWith('property:') ? tx('Property') : tx('Category')}: ${docTitle(d.id)}`] as const)]} /></div>
              <Btn className="min-h-11" disabled={!target} onClick={assign}>{tx('Add to gallery')}</Btn>
            </div>
          )}
        </div>
        <Panel><div className="space-y-4">
          <Input label="Name" value={m.name} onValue={(name) => { set({ name }); setError('') }} error={error} />
          <Choice label="What it shows" value={m.room} onValue={(v) => set({ room: v as Room })} options={ROOMS.map((r) => [r, room(r)] as const)} />
          {LANGS.map((l) => <Area key={l} label={tx('Description in {l}', { l: LANG_NAMES[l] })} lang={l} dir={l === 'ar' ? 'rtl' : 'ltr'} rows={2} value={m.alt[l] ?? ''} onValue={(v) => set({ alt: { ...m.alt, [l]: v } })} hint={l === 'fr' ? 'Read aloud to visitors who cannot see the image. Empty: an automatic description.' : undefined} />)}
          <Input label="Source" value={m.source} onValue={(source) => set({ source })} />
          <Input label="Credit" value={m.credit} onValue={(credit) => set({ credit })} hint={m.credit ? undefined : 'No credit recorded yet.'} />
          {mediaKind(id) === 'upload' && <Tick label="Real photo of the property, approved by BHS" checked={m.official} onChange={(official) => set({ official })} />}
        </div></Panel>
      </div>
    </Modal>
  )
}
