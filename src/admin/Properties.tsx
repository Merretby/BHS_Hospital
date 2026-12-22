import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Copy, Pencil, Plus, Trash2 } from 'lucide-react'
import type { PropertyData } from '../cms/model'
import { categoryDocs, propertyDocs, type Doc } from '../cms/store'
import { LIVE } from '../i18n/dicts'
import { adminLang, count, tx } from './i18n'
import { can, removeDocs, setActive, useCms } from './core'
import { propertyName } from './fields'
import { Thumb } from './photos'
import { abtn, Chips, DocStatus, Empty, FULL, IconBtn, Page, Panel, SearchBox, Switch, Table, td, th, tr, useUi, Toolbar } from './ui'

export function useRemoveProperty() {
  const { ask, toast } = useUi()
  return async (p: Doc<PropertyData>) => {
    const name = propertyName(p.value.data)
    const own = categoryDocs().filter((c) => c.value.data.property === p.value.data.slug)
    const ok = await ask({ title: tx('Delete {name}?', { name }), danger: true, confirm: 'Delete property', text: <><p>{own.length ? count('withCategory', own.length) : tx('It disappears from the website at once. Enquiries already received are kept.')}</p><p className="mt-2">{tx('To hide it for a while, deactivate it instead.')}</p></> })
    if (!ok) return false
    const done = removeDocs([p.id, ...own.map((c) => c.id)])
    toast(done ? tx('{name} deleted.', { name }) : FULL, !done)
    return done
  }
}

export default function Properties() {
  useCms()
  const { ask, toast } = useUi()
  const remove = useRemoveProperty()
  const [params, setParams] = useSearchParams()
  const kind = params.get('kind') ?? 'all'
  const [state, setState] = useState<'all' | 'published' | 'draft' | 'inactive'>('all')
  const [q, setQ] = useState('')
  const docs = propertyDocs()
  const words = q.trim().toLowerCase()
  const is = { all: () => true, published: (d: Doc<PropertyData>) => !!d.published && d.value.data.active, draft: (d: Doc<PropertyData>) => !!d.draft, inactive: (d: Doc<PropertyData>) => !d.value.data.active }
  const shown = docs.filter((d) => (kind === 'all' || d.value.data.kind === kind) && is[state](d) && (!words || `${propertyName(d.value.data)} ${LIVE[adminLang()].c.areas[d.value.data.area].name}`.toLowerCase().includes(words)))
  const toggle = async (d: Doc<PropertyData>, on: boolean) => {
    const name = propertyName(d.value.data)
    if (!on && !(await ask({ title: tx('Deactivate {name}?', { name }), text: 'Visitors can no longer find or open it. You can activate it again at any time.', confirm: 'Deactivate' }))) return
    toast(setActive(d, on) ? tx(on ? '{name} is now active.' : '{name} is now inactive.', { name }) : FULL)
  }
  return (
    <Page title="Properties" lead="Residences and hotels shown on the website." actions={<Link to="/admin/properties/new" className={abtn('primary')}><Plus className="size-4" aria-hidden />{tx('Add a property')}</Link>}>
      <Panel flush>
        <Toolbar>
          <SearchBox label="Search properties" value={q} onValue={setQ} />
          <Chips label="Accommodation type" value={kind} onChange={(k) => setParams(k === 'all' ? {} : { kind: k }, { replace: true })} options={[['all', 'All types'], ['apartment', 'Serviced apartments'], ['hotel', 'Hotels and suites']]} />
          <Chips label="Status" value={state} onChange={setState} options={[['all', 'Any status', docs.length], ['published', 'Published', docs.filter(is.published).length], ['draft', 'With a draft', docs.filter(is.draft).length], ['inactive', 'Inactive', docs.filter(is.inactive).length]]} />
        </Toolbar>
        <Table head={<><th className={th}>{tx('Property')}</th><th className={th}>{tx('Type')}</th><th className={th}>{tx('Information')}</th><th className={th}>{tx('Status')}</th><th className={th}>{tx('Active')}</th><th className={th}><span className="sr-only">{tx('Actions')}</span></th></>}>
          {shown.map((d) => {
            const p = d.value.data
            const name = propertyName(p)
            const n = categoryDocs().filter((c) => c.value.data.property === p.slug).length
            return (
              <tr key={d.id} className={tr}>
                <td className={td}><Link to={`/admin/properties/${p.slug}`} className="group flex items-center gap-4"><Thumb id={p.hero || p.photos[0]?.id || ''} className="h-14 w-20 shrink-0 rounded-md" /><span><span className="block font-semibold text-navy group-hover:underline">{name}</span><span className="text-sm text-muted">{LIVE[adminLang()].c.areas[p.area].name}{n > 0 && `, ${count('category', n)}`}</span></span></Link></td>
                <td className={td}>{p.kind === 'hotel' ? tx('Hotel') : tx('Serviced apartment')}</td>
                <td className={`${td} text-sm`}>{p.sample ? tx('Sample listing') : p.source === 'official' ? tx('Checked with the official source') : tx('Demo, to be validated')}</td>
                <td className={td}><DocStatus doc={d} /></td>
                <td className={td}><Switch label={tx('{name} is active', { name })} checked={p.active} disabled={!can('publish')} onChange={(v) => toggle(d, v)} /></td>
                <td className={td}><div className="flex md:justify-end">
                  <Link to={`/admin/properties/${p.slug}`} aria-label={tx('Edit {name}', { name })} title={tx('Edit')} className="grid size-10 place-items-center rounded-lg text-navy hover:bg-champagne-soft"><Pencil className="size-4" strokeWidth={1.75} /></Link>
                  <Link to={`/admin/properties/new?from=${p.slug}`} aria-label={tx('Duplicate {name}', { name })} title={tx('Duplicate')} className="grid size-10 place-items-center rounded-lg text-navy hover:bg-champagne-soft"><Copy className="size-4" strokeWidth={1.75} /></Link>
                  <IconBtn label={tx('Delete {name}', { name })} className="text-error" disabled={!can('publish')} onClick={() => remove(d)}><Trash2 className="size-4" strokeWidth={1.75} /></IconBtn>
                </div></td>
              </tr>
            )
          })}
        </Table>
        {!shown.length && <Empty>{tx('No property matches. Change the search or the filters.')}</Empty>}
      </Panel>
    </Page>
  )
}
