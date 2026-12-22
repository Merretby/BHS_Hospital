import { useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Trash2 } from 'lucide-react'
import { TIERS, type CategoryData, type DocValue, type PropertyData, type Tier } from '../cms/model'
import { categoryDocs, getDoc, propertyDocs } from '../cms/store'
import { isForeign } from '../data/media'
import type { Equipment } from '../data/details'
import { LIVE } from '../i18n/dicts'
import type { Lang } from '../types'
import { adminLang, tx } from './i18n'
import { categoryName, TIER_NAMES, useRemoveCategory } from './Categories'
import { can, newId } from './core'
import { EditorBar, LangPicker, TextField, useEditor, type Editor } from './editor'
import { groupsOf, propertyName } from './fields'
import { PhotoList } from './photos'
import { num } from './PropertyEdit'
import { abtn, Btn, Choice, Input, Page, Panel, Switch, Tick } from './ui'

export default function CategoryEdit() {
  const { id = '' } = useParams()
  const [params] = useSearchParams()
  const [fresh] = useState(() => `category-${newId()}`)
  if (id !== 'new') return getDoc(`category:${id}`) ? <Edit key={id} id={id} /> : <Page title="Category not found" crumbs={[['Categories', '/admin/categories']]}><Panel><p>{tx('It may have been deleted.')}</p><Link to="/admin/categories" className={abtn('primary', 'mt-4')}>{tx('All categories')}</Link></Panel></Page>
  const owner = getDoc<PropertyData>(`property:${params.get('property')}`) ?? propertyDocs()[0]
  if (!owner) return <Page title="Add a category"><Panel><p>{tx('Add a property first: each category belongs to one.')}</p></Panel></Page>
  const siblings = categoryDocs().filter((c) => c.value.data.property === owner.value.data.slug)
  return <Edit key={fresh} id={fresh} start={{ texts: {}, data: { id: fresh, property: owner.value.data.slug, tier: TIERS[owner.value.data.kind][0], order: Math.max(0, ...siblings.map((s) => s.value.data.order)) + 1, active: true, equipment: [], photos: [] } }} />
}

function Edit({ id, start }: { id: string; start?: DocValue<CategoryData> }) {
  const navigate = useNavigate()
  const [lang, setLang] = useState<Lang>('fr')
  const remove = useRemoveCategory()
  const editor = useEditor<CategoryData>(`category:${id}`, start, (v, publishing) => ({
    ...(!Object.values(v.texts).some((t) => t?.name?.trim()) && { name: 'Enter the name of the category.' }),
    ...(publishing && !v.data.photos.length && { photos: 'Add at least one image before publishing.' }),
    ...(publishing && v.data.photos.some((x) => isForeign(x.id, v.data.property)) && { photos: 'This gallery contains photos of another property. Take them out before publishing.' }),
    ...(publishing && !getDoc(`property:${v.data.property}`)?.published && { property: 'Publish the property first, then its categories.' }),
  }), { onSaved: () => start && navigate(`/admin/categories/${id}`, { replace: true }) })
  const { value, data, problems, doc } = editor
  const k = value.data
  const owner = getDoc<PropertyData>(`property:${k.property}`)
  const equipment = Object.entries(LIVE[adminLang()].d.equipment) as [Equipment, string][]
  return (
    <Page title={doc ? categoryName(doc) : 'Add a category'} crumbs={[['Categories', '/admin/categories']]} lead={owner && <>{tx('Part of')} <Link to={`/admin/properties/${k.property}`} className="link">{propertyName(owner.value.data)}</Link></>}
      actions={doc && can('publish') && <Btn tone="danger" onClick={async () => { if (await remove(doc)) navigate('/admin/categories') }}><Trash2 className="size-4" strokeWidth={1.75} aria-hidden />{tx('Delete')}</Btn>}>
      <EditorBar editor={editor as unknown as Editor} lang={lang} />
      <div className="grid items-start gap-5 xl:grid-cols-[1.6fr_1fr]">
        <div className="grid min-w-0 gap-5">
          <Panel title="Texts"><LangPicker editor={editor as unknown as Editor} lang={lang} onChange={setLang} /><div className="space-y-5">{groupsOf(editor.id, value as DocValue)[0].fields.map((f) => <TextField key={f.key} field={f} value={value as DocValue} lang={lang} onText={editor.text} error={problems[f.key]} />)}</div></Panel>
          <Panel title="Images"><PhotoList slug={k.property} photos={k.photos} first="The first one opens the category." onChange={(photos) => data({ photos: photos.map((p) => ({ ...p, category: id })) })} />{problems.photos && <p className="mt-2 text-sm text-error">{tx(problems.photos)}</p>}</Panel>
        </div>
        <div className="grid min-w-0 gap-5">
          <Panel title="Property and type"><div className="space-y-5">
            <Choice label="Property" value={k.property} error={problems.property} onValue={(v) => { const kind = getDoc<PropertyData>(`property:${v}`)!.value.data.kind; data({ property: v, ...(!(TIERS[kind] as readonly Tier[]).includes(k.tier) && { tier: TIERS[kind][0] }) }) }} options={propertyDocs().filter((p) => !p.value.data.sample || p.value.data.slug === k.property).map((p) => [p.value.data.slug, propertyName(p.value.data)] as const)} />
            <Choice label="Type" value={k.tier} onValue={(v) => data({ tier: v as Tier })} options={TIERS[owner?.value.data.kind ?? 'apartment'].map((t) => [t, tx(TIER_NAMES[t])] as const)} />
            <Switch text label="Active on the website" checked={k.active} onChange={(v) => data({ active: v })} />
          </div></Panel>
          <Panel title="Capacity and beds" note="Leave a field empty while it is not verified."><div className="space-y-5">
            <Input label="Guest capacity" type="number" min={1} value={k.guests ?? ''} onValue={(v) => data({ guests: num(v) })} />
            <Input label="Smallest surface area in m²" type="number" min={1} value={k.sizeFrom ?? ''} onValue={(v) => data({ sizeFrom: num(v) })} />
            <Input label="Bathrooms" type="number" min={0} value={k.bathrooms ?? ''} onValue={(v) => data({ bathrooms: num(v) })} />
            <Tick label="Guests can choose one large bed or two separate beds" checked={!!k.bedChoice} onChange={(v) => data({ bedChoice: v || undefined })} />
            <p className="text-sm text-muted">{tx('Describe the beds in the texts, in each language.')}</p>
          </div></Panel>
          <Panel title="Facilities">{equipment.map(([x, label]) => <Tick key={x} label={label} checked={k.equipment.includes(x)} onChange={(on) => data({ equipment: on ? [...k.equipment, x] : k.equipment.filter((y) => y !== x) })} />)}</Panel>
        </div>
      </div>
    </Page>
  )
}
