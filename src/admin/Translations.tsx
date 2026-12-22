import { useState } from 'react'
import { Link } from 'react-router-dom'
import { allDocs, type Doc } from '../cms/store'
import type { PropertyData } from '../cms/model'
import { LANG_NAMES, LANGS } from '../i18n'
import type { Lang } from '../types'
import { tx } from './i18n'
import { useCms } from './core'
import { docTitle, progress } from './fields'
import { Chips, Dot, Empty, Page, Panel, SearchBox, Table, td, th, tr, Toolbar } from './ui'

const kindOf = (d: Doc) => (d.id.startsWith('property:') ? 'property' : d.id.startsWith('category:') ? 'category' : 'page')

export default function Translations() {
  useCms()
  const [q, setQ] = useState('')
  const [kind, setKind] = useState<'all' | 'page' | 'property' | 'category'>('all')
  const [state, setState] = useState<'all' | 'todo'>('all')
  // Sample listings are described automatically in each language
  const docs = allDocs().filter((d) => !(d.value.data as PropertyData).sample)
  const todo = (d: Doc, l: Lang) => { const p = progress(d.id, d.value, l); return p.missing + p.check }
  const shown = docs.filter((d) => (kind === 'all' || kindOf(d) === kind) && (state === 'all' || LANGS.some((l) => todo(d, l))) && docTitle(d.id).toLowerCase().includes(q.trim().toLowerCase()))
  const totals = LANGS.map((l) => docs.reduce((t, d) => { const p = progress(d.id, d.value, l); return { l, done: t.done + p.done, total: t.total + p.total, check: t.check + p.check } }, { l, done: 0, total: 0, check: 0 }))
  return (
    <Page title="Translations" lead="French, English and Arabic are edited independently.">
      <ul className="mb-5 grid gap-3 sm:grid-cols-3">{totals.map((t) => { const pct = t.total ? Math.floor((t.done / t.total) * 100) : 100; return (
        <li key={t.l} className="rounded-xl border border-line bg-white px-5 py-4"><p className="flex items-baseline justify-between gap-4"><span className="font-serif text-xl text-navy">{LANG_NAMES[t.l]}</span><span className="tabular-nums text-navy">{pct}%</span></p><div className="mt-2 h-2 rounded-e bg-ivory" aria-hidden><div className="h-2 rounded-e bg-navy" style={{ width: `${pct}%` }} /></div><p className="mt-2 text-sm text-muted">{tx('{done} of {total} texts', { done: t.done, total: t.total })}{t.check > 0 && `, ${tx('{check} to check', { check: t.check })}`}</p></li>
      ) })}</ul>
      <Panel flush>
        <Toolbar>
          <SearchBox label="Search content" value={q} onValue={setQ} />
          <Chips label="Type of content" value={kind} onChange={setKind} options={[['all', 'All'], ['page', 'Pages'], ['property', 'Properties'], ['category', 'Categories']]} />
          <Chips label="Progress" value={state} onChange={setState} options={[['all', 'Any progress'], ['todo', 'Needs work', docs.filter((d) => LANGS.some((l) => todo(d, l))).length]]} />
        </Toolbar>
        <Table head={<><th className={th}>{tx('Content')}</th>{LANGS.map((l) => <th key={l} className={th}>{LANG_NAMES[l]}</th>)}</>}>
          {shown.map((d) => (
            <tr key={d.id} className={tr}>
              <td className={td}><span className="font-semibold text-navy">{docTitle(d.id)}</span></td>
              {LANGS.map((l) => {
                const p = progress(d.id, d.value, l)
                return <td key={l} className={td}><Link to={`/admin/translations/${encodeURIComponent(d.id)}?lang=${l}`} aria-label={tx('Translate {a}, {l}', { a: docTitle(d.id), l: LANG_NAMES[l] })} className="inline-flex min-h-10 items-center gap-2 hover:underline"><span className="text-sm md:hidden">{LANG_NAMES[l]}: </span><Dot tone={p.missing || p.check ? 'wait' : 'good'}>{p.missing ? tx('{missing} missing', { missing: p.missing }) : p.check ? tx('{check} to check', { check: p.check }) : p.total ? tx('Complete') : tx('No text yet')}</Dot></Link></td>
              })}
            </tr>
          ))}
        </Table>
        {!shown.length && <Empty>{tx('Nothing matches these filters.')}</Empty>}
      </Panel>
    </Page>
  )
}
