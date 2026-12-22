import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { TIERS, type CategoryData, type PropertyData, type Tier } from '../cms/model'
import { categoryDocs, getDoc, type Doc } from '../cms/store'
import { adminLang, tx } from './i18n'
import { can, removeDocs, setActive, useCms } from './core'
import { docTitle, propertyName } from './fields'
import { Thumb } from './photos'
import { abtn, Chips, DocStatus, Empty, FULL, IconBtn, Page, Panel, SearchBox, Switch, Table, td, th, tr, useUi, Toolbar } from './ui'

export const TIER_NAMES: Record<Tier, string> = { studio: 'Studio', one: 'One-bedroom apartment', two: 'Two-bedroom apartment', three: 'Three-bedroom apartment', double: 'Double or twin room', superior: 'Superior room', suite: 'Suite' }
export const categoryName = (d: Doc<CategoryData>) => d.value.texts[adminLang()]?.name || d.value.texts.en?.name || d.value.texts.fr?.name || d.value.texts.ar?.name || tx('Untitled')
export function useRemoveCategory() {
  const { ask, toast } = useUi()
  return async (d: Doc<CategoryData>) => {
    if (!(await ask({ title: tx('Delete {a}?', { a: docTitle(d.id) }), text: 'It disappears from the property page at once. This cannot be undone.', confirm: 'Delete category', danger: true }))) return false
    const ok = removeDocs([d.id])
    toast(ok ? 'Category deleted.' : FULL, !ok)
    return ok
  }
}

export default function Categories() {
  useCms()
  const { toast } = useUi()
  const remove = useRemoveCategory()
  const [params, setParams] = useSearchParams()
  const [q, setQ] = useState('')
  const [kind, setKind] = useState<'all' | 'apartment' | 'hotel'>('all')
  const docs = categoryDocs()
  const property = params.get('property') ?? ''
  const owners = [...new Set(docs.map((d) => d.value.data.property))]
  const words = q.trim().toLowerCase()
  const shown = docs.filter((d) => (!property || d.value.data.property === property) && (kind === 'all' || (TIERS[kind] as readonly string[]).includes(d.value.data.tier)) && (!words || docTitle(d.id).toLowerCase().includes(words)))
  return (
    <Page title="Room & apartment categories" lead="Studios, apartments, rooms and suites, each linked to its property." actions={<Link to={`/admin/categories/new${property && `?property=${property}`}`} className={abtn('primary')}><Plus className="size-4" aria-hidden />{tx('Add a category')}</Link>}>
      <Panel flush>
        <Toolbar>
          <SearchBox label="Search categories" value={q} onValue={setQ} />
          <select aria-label={tx('Property')} className="field h-10 text-[0.95rem] sm:w-72" value={property} onChange={(e) => setParams(e.target.value ? { property: e.target.value } : {}, { replace: true })}><option value="">{tx('All properties')}</option>{owners.map((o) => <option key={o} value={o}>{docTitle(`property:${o}`)}</option>)}</select>
          <Chips label="Type" value={kind} onChange={setKind} options={[['all', 'All'], ['apartment', 'Apartments'], ['hotel', 'Hotel rooms']]} />
        </Toolbar>
        <Table head={<><th className={th}>{tx('Category')}</th><th className={th}>{tx('Property')}</th><th className={th}>{tx('Guests')}</th><th className={th}>{tx('Size')}</th><th className={th}>{tx('Status')}</th><th className={th}>{tx('Active')}</th><th className={th}><span className="sr-only">{tx('Actions')}</span></th></>}>
          {shown.map((d) => {
            const k = d.value.data
            const name = categoryName(d)
            const owner = getDoc<PropertyData>(`property:${k.property}`)
            return (
              <tr key={d.id} className={tr}>
                <td className={td}><Link to={`/admin/categories/${k.id}`} className="group flex items-center gap-4"><Thumb id={k.photos[0]?.id ?? ''} className="h-14 w-20 shrink-0 rounded-md" /><span><span className="block font-semibold text-navy group-hover:underline">{name}</span><span className="text-sm text-muted">{tx(TIER_NAMES[k.tier])}</span></span></Link></td>
                <td className={td}>{owner ? propertyName(owner.value.data) : tx('No property')}</td>
                <td className={td}><span className="md:hidden">{tx('Guests:')} </span>{k.guests ?? tx('To be confirmed')}</td>
                <td className={td}><span className="md:hidden">{tx('Size:')} </span>{k.sizeFrom ? tx('From {sizeFrom} m²', { sizeFrom: k.sizeFrom }) : tx('To be confirmed')}</td>
                <td className={td}><DocStatus doc={d} /></td>
                <td className={td}><Switch label={tx('{a} is active', { a: docTitle(d.id) })} checked={k.active} disabled={!can('publish')} onChange={(v) => toast(setActive(d, v) ? tx(v ? '{name} is now active.' : '{name} is now inactive.', { name }) : FULL)} /></td>
                <td className={td}><div className="flex md:justify-end"><Link to={`/admin/categories/${k.id}`} aria-label={tx('Edit {name}', { name })} title={tx('Edit')} className="grid size-10 place-items-center rounded-lg text-navy hover:bg-champagne-soft"><Pencil className="size-4" strokeWidth={1.75} /></Link><IconBtn label={tx('Delete {name}', { name })} className="text-error" disabled={!can('publish')} onClick={() => remove(d)}><Trash2 className="size-4" strokeWidth={1.75} /></IconBtn></div></td>
              </tr>
            )
          })}
        </Table>
        {!shown.length && <Empty>{tx('No category matches. Change the search or add a category.')}</Empty>}
      </Panel>
    </Page>
  )
}
