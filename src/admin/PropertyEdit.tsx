import { useState } from 'react'
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Plus, Trash2 } from 'lucide-react'
import type { DocValue, PropertyData } from '../cms/model'
import { categoryDocs, getDoc, propertyDocs } from '../cms/store'
import { isForeign } from '../data/media'
import type { FacilityId, ServiceId, Status } from '../data/details'
import { LIVE } from '../i18n/dicts'
import type { AreaId, BedConfig, Lang } from '../types'
import { AREAS } from '../utils/criteria'
import { adminLang, inEnglish, tx } from './i18n'
import { can } from './core'
import { EditorBar, LangPicker, TextField, useEditor, type Editor, type Problems } from './editor'
import { groupsOf, propertyName } from './fields'
import { useRemoveProperty } from './Properties'
import { PhotoField, PhotoList, Thumb } from './photos'
import { abtn, Btn, Choice, Dot, Empty, Input, Page, Panel, Switch, Tabs, Tick } from './ui'

const slugify = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const SERVICES: ServiceId[] = ['internet', 'housekeeping', 'linen', 'gym', 'keys', 'parking', 'cleaning']
const PLACES: FacilityId[] = ['reception', 'breakfast', 'restaurant', 'bar', 'fitness', 'meeting']
const STATUSES: Status[] = ['confirmed', 'validate', 'optional', 'condition', 'onsite', 'request']
const NONE = 'Not verified yet'
export const num = (v: string) => (v.trim() === '' || !Number.isFinite(Number(v)) ? undefined : Math.max(0, Math.round(Number(v))))

export default function PropertyEdit() {
  const { id = '' } = useParams()
  const [params] = useSearchParams()
  const from = params.get('from')
  return id === 'new' ? <NewProperty key={from} from={from} /> : getDoc(`property:${id}`) ? <EditProperty key={id} slug={id} /> : <Page title="Property not found" crumbs={[['Properties', '/admin/properties']]}><Panel><p>{tx('It may have been deleted.')}</p><Link to="/admin/properties" className={abtn('primary', 'mt-4')}>{tx('All properties')}</Link></Panel></Page>
}

/** The first step asks only for what the website address needs. */
function NewProperty({ from }: { from: string | null }) {
  const source = from ? getDoc<PropertyData>(`property:${from}`) : undefined
  const [name, setName] = useState(source ? `${inEnglish(() => propertyName(source.value.data))} (copy)` : '')
  const [kind, setKind] = useState(source?.value.data.kind ?? 'apartment')
  const [area, setArea] = useState<AreaId>(source?.value.data.area ?? 'louise')
  const slug = slugify(name)
  const [created, setCreated] = useState<DocValue<PropertyData>>()
  const [error, setError] = useState('')
  if (created) return <EditProperty slug={created.data.slug} start={created} />
  const create = (e: React.FormEvent) => {
    e.preventDefault()
    if (!slug) return setError(name.trim() ? 'Write the name in Latin letters: the website address is made from it.' : 'Enter the name of the property.')
    if (slug === 'new' || getDoc(`property:${slug}`)) return setError('Another property already uses this name.')
    const order = Math.max(0, ...propertyDocs().map((p) => p.value.data.order)) + 1
    const base: PropertyData = source ? { ...structuredClone(source.value.data), source: 'demo' } : { slug, kind, area, name, order, active: true, source: 'demo', photos: [], services: [], facilities: [] }
    setCreated({ texts: source ? structuredClone(source.value.texts) : {}, data: { ...base, name: name.trim(), slug, kind, area, order, active: true } })
  }
  return (
    <Page title={source ? 'Duplicate a property' : 'Add a property'} crumbs={[['Properties', '/admin/properties']]}>
      <Panel className="max-w-2xl"><form onSubmit={create} className="space-y-5" noValidate>
        <Input label="Name" value={name} onValue={(v) => { setName(v); setError('') }} error={error} hint={slug ? tx('Address on the website: {path}', { path: `/accommodation/${slug}` }) : 'The website address is made from the name.'} autoFocus />
        <div className="grid gap-5 sm:grid-cols-2">
          <Choice label="Accommodation type" value={kind} onValue={(v) => setKind(v as typeof kind)} options={[['apartment', 'Serviced apartment'], ['hotel', 'Hotel and suites']]} />
          <Choice label="Neighbourhood" value={area} onValue={(v) => setArea(v as AreaId)} options={AREAS.map((a) => [a, LIVE[adminLang()].c.areas[a].name] as const)} />
        </div>
        <button type="submit" className={abtn('primary')}>{tx('Continue')}</button>
      </form></Panel>
    </Page>
  )
}

const check = (v: DocValue<PropertyData>, publishing: boolean): Problems => {
  const p: Problems = {}
  if (!v.data.sample && !v.data.name.trim()) p.name = 'Enter the name of the property.'
  if (publishing && !v.data.hero && !v.data.photos.length) p.photos = 'Add at least one image before publishing.'
  if (publishing && [v.data.hero ?? '', ...v.data.photos.map((x) => x.id)].some((x) => isForeign(x, v.data.slug))) p.photos = 'This gallery contains photos of another property. Take them out before publishing.'
  if (publishing && !v.data.sample && !['fr', 'en', 'ar'].some((l) => v.texts[l as Lang]?.short?.trim()) && !getDoc(`property:${v.data.slug}`)?.published) p.short = 'Write a short description before publishing.'
  return p
}
type Tab = 'general' | 'texts' | 'photos' | 'rooms' | 'services' | 'arrival'

function EditProperty({ slug, start }: { slug: string; start?: DocValue<PropertyData> }) {
  const navigate = useNavigate()
  const [tab, setTab] = useState<Tab>((useLocation().state as { tab?: Tab } | null)?.tab ?? 'general')
  const [lang, setLang] = useState<Lang>('fr')
  const remove = useRemoveProperty()
  const editor = useEditor<PropertyData>(`property:${slug}`, start, check, { onSaved: () => start && navigate(`/admin/properties/${slug}`, { replace: true, state: { tab } }) })
  const { value, data, problems, doc } = editor
  const p = value.data
  const { c, d } = LIVE[adminLang()]
  const own = categoryDocs().filter((x) => x.value.data.property === slug)
  const main = p.hero || p.photos[0]?.id || ''
  const yesNo = (key: 'kitchen' | 'lift' | 'stepFree' | 'parking' | 'internalStairs' | 'wifi') => <Choice key={key} label={c.facts[key]} value={p[key] === undefined ? '' : String(p[key])} onValue={(v) => data({ [key]: v === '' ? undefined : v === 'true' })} options={[['', NONE], ['true', 'Yes'], ['false', 'No']]} />
  const texts = groupsOf(editor.id, value as DocValue)[0].fields
  const field = (key: string) => <TextField key={key} field={texts.find((f) => f.key === key)!} value={value as DocValue} lang={lang} onText={editor.text} error={problems[key]} />
  const tabs: [Tab, string][] = [['general', 'General'], ['texts', 'Descriptions'], ['photos', 'Images'], ['rooms', 'Rooms and capacity'], ['services', 'Amenities and services'], ['arrival', 'Arrival and keys']]
  return (
    <Page
      title={propertyName(p)} crumbs={[['Properties', '/admin/properties']]} lead={p.source === 'demo' ? 'Demo content. The facts below have not been validated yet.' : undefined}
      actions={doc && can('publish') && <Btn tone="danger" onClick={async () => { if (await remove(doc)) navigate('/admin/properties') }}><Trash2 className="size-4" strokeWidth={1.75} aria-hidden />{tx('Delete')}</Btn>}
    >
      <EditorBar editor={editor as unknown as Editor} lang={lang} />
      <Tabs label="Property sections" value={tab} onChange={setTab} tabs={tabs} />
      <div className="mt-5 grid gap-5" role="tabpanel" aria-label={tx(tabs.find(([t]) => t === tab)![1])}>
        {tab === 'general' && <>
          <Panel title="Identity"><div className="grid gap-5 sm:grid-cols-2">
            <Input label="Name" value={p.name} onValue={(v) => data({ name: v })} error={problems.name} hint={p.sample ? 'Sample listings have no name of their own. The website describes them.' : undefined} />
            <Choice label="Accommodation type" value={p.kind} disabled={own.length > 0} hint={own.length ? 'Fixed while the property has categories.' : undefined} onValue={(v) => data({ kind: v as PropertyData['kind'] })} options={[['apartment', 'Serviced apartment'], ['hotel', 'Hotel and suites']]} />
            <Choice label="Neighbourhood" value={p.area} onValue={(v) => data({ area: v as AreaId })} options={AREAS.map((a) => [a, c.areas[a].name] as const)} />
            <Input label="Address" value={p.address ?? ''} onValue={(v) => data({ address: v || undefined })} hint="Leave empty until it is confirmed." />
          </div></Panel>
          <Panel title="Publication"><div className="space-y-4">
            <Switch text label="Active: visitors can find this property once it is published" checked={p.active} onChange={(v) => data({ active: v })} />
            <Choice label="Origin of the information" value={p.source} onValue={(v) => data({ source: v as PropertyData['source'] })} options={[['demo', 'Demo content, still to be validated'], ['official', 'Checked with the official source']]} hint="Demo content is marked as such on the property page." />
            <Tick label="Sample listing with invented characteristics, labelled on the website" checked={!!p.sample} onChange={(v) => data({ sample: v })} />
            <p className="text-sm text-muted">{tx('Address on the website: {path}', { path: `/accommodation/${slug}` })}</p>
          </div></Panel>
        </>}
        {tab === 'texts' && <Panel><LangPicker editor={editor as unknown as Editor} lang={lang} onChange={setLang} /><div className="space-y-5">{['short', 'lead', 'district'].map(field)}</div></Panel>}
        {tab === 'photos' && <>
          <Panel title="Main image" note="Shown on the property card and at the top of the page."><PhotoField label="Main image" value={main} onChange={(id) => data({ hero: id || undefined })} />{problems.photos && <p className="mt-2 text-sm text-error">{tx(problems.photos)}</p>}</Panel>
          <Panel title="Gallery"><PhotoList slug={slug} photos={p.photos} main={main} first="The first five open the gallery on the page." onChange={(photos) => data({ photos })} onMain={(id) => data({ hero: id })} /></Panel>
        </>}
        {tab === 'rooms' && <>
          <Panel title="Accommodation categories" flush action={doc && <Link to={`/admin/categories/new?property=${slug}`} className={abtn('outline')}><Plus className="size-4" aria-hidden />{tx('Add a category')}</Link>} note="With at least one category, the property gets its full page with a choice of apartments or rooms.">
            {own.length ? <ul>{own.map((k) => <li key={k.id}><Link to={`/admin/categories/${k.value.data.id}`} className="flex items-center gap-4 border-t border-line px-5 py-3 hover:bg-ivory/60"><Thumb id={k.value.data.photos[0]?.id ?? ''} className="h-12 w-16 rounded-md" /><span className="font-semibold text-navy">{k.value.texts[adminLang()]?.name || k.value.texts.en?.name || k.value.texts.fr?.name || tx('Untitled')}</span><span className="ms-auto"><Dot tone={k.value.data.active ? 'good' : 'off'}>{k.value.data.active ? tx('Active') : tx('Inactive')}</Dot></span></Link></li>)}</ul> : <Empty>{doc ? tx('No categories yet.') : tx('Save the property as a draft first, then add its categories.')}</Empty>}
          </Panel>
          <Panel title="Capacity" note="Leave a field empty while it is not verified. The website then says that it is to be confirmed."><div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <Input label="Guest capacity" type="number" min={1} value={p.guests ?? ''} onValue={(v) => data({ guests: num(v) })} />
            {p.kind === 'apartment' && <>
              <Choice label="Number of bedrooms" value={String(p.bedrooms ?? '')} onValue={(v) => data({ bedrooms: v === '' ? undefined : (Number(v) as 0 | 1 | 2 | 3) })} options={[['', own.length ? 'Several, see categories' : NONE], ['0', 'Studio'], ['1', '1'], ['2', '2'], ['3', '3']]} />
              <Choice label="Bed configuration" value={p.beds ?? ''} onValue={(v) => data({ beds: (v || undefined) as BedConfig | undefined })} options={[['', NONE], ...Object.entries(c.facts.bedOptions)]} />
              <Input label="Surface area in m²" type="number" min={1} value={p.size ?? ''} onValue={(v) => data({ size: num(v) })} />
              <Input label="Bathrooms" type="number" min={0} value={p.bathrooms ?? ''} onValue={(v) => data({ bathrooms: num(v) })} />
              <Input label="Floor" type="number" min={0} value={p.floor ?? ''} onValue={(v) => data({ floor: num(v) })} hint="0 is the ground floor." />
            </>}
          </div></Panel>
        </>}
        {tab === 'services' && <>
          <Panel title="Amenities"><div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {(['kitchen', 'lift', 'stepFree', 'parking', 'wifi', 'internalStairs'] as const).map(yesNo)}
            <Choice label={c.facts.laundry} value={p.laundry ?? ''} onValue={(v) => data({ laundry: (v || undefined) as PropertyData['laundry'] })} options={[['', NONE], ...Object.entries(c.facts.laundryOptions)]} />
          </div></Panel>
          <Offer title="Facilities" note="What exists in the building. Shown on the full property page." ids={PLACES} names={(x) => d.facilities.items[x].title} list={p.facilities} start="request" photo={main} onChange={(facilities) => data({ facilities })} />
          <Offer title="Included and optional services" note="Say how each service is offered. Never list a paid option as included." ids={SERVICES} names={(x) => d.services.items[x].title} list={p.services} start="validate" onChange={(services) => data({ services })} />
        </>}
        {tab === 'arrival' && <>
          <Panel title="Arrival instructions"><LangPicker editor={editor as unknown as Editor} lang={lang} onChange={setLang} />{field('arrival')}</Panel>
          <Panel title="Key collection" note="Fill this in only when guests collect their keys in another building."><div className="grid gap-5 sm:grid-cols-2">
            <Input label="Place" value={p.keys?.name ?? ''} onValue={(v) => data({ keys: v || p.keys?.address ? { name: v, address: p.keys?.address ?? '', photo: p.keys?.photo || main } : undefined })} />
            <Input label="Address" value={p.keys?.address ?? ''} onValue={(v) => data({ keys: v || p.keys?.name ? { name: p.keys?.name ?? '', address: v, photo: p.keys?.photo || main } : undefined })} />
            {p.keys && <PhotoField label="Image" value={p.keys.photo} onChange={(photo) => data({ keys: { ...p.keys!, photo: photo || main } })} />}
          </div></Panel>
        </>}
      </div>
    </Page>
  )
}

function Offer<I extends string, T extends { id: I; status: Status; photo?: string }>({ title, note, ids, names, list, start, photo, onChange }: { title: string; note: string; ids: I[]; names: (id: I) => string; list: T[]; start: Status; photo?: string; onChange: (list: T[]) => void }) {
  return (
    <Panel title={title} note={note}><ul className="divide-y divide-line">{ids.map((id) => {
      const item = list.find((x) => x.id === id)
      return (
        <li key={id} className="grid min-h-14 items-center gap-x-6 py-1.5 sm:grid-cols-2">
          <Tick label={names(id)} checked={!!item} onChange={(on) => onChange(on ? ids.flatMap((x) => (x === id ? [{ id, status: start, ...(photo !== undefined && { photo }) } as T] : list.filter((y) => y.id === x))) : list.filter((x) => x.id !== id))} />
          {item && <select aria-label={tx('How {a} is offered', { a: names(id) })} className="field h-11" value={item.status} onChange={(e) => onChange(list.map((x) => (x.id === id ? { ...x, status: e.target.value as Status } : x)))}>{STATUSES.map((s) => <option key={s} value={s}>{LIVE[adminLang()].d.status[s]}</option>)}</select>}
        </li>
      )
    })}</ul></Panel>
  )
}
