import { Link } from 'react-router-dom'
import { FileText } from 'lucide-react'
import { PAGE_IDS, type PageData } from '../cms/model'
import { getDoc } from '../cms/store'
import { LANG_NAMES, LANGS } from '../i18n'
import { adminLang, tx } from './i18n'
import { useCms } from './core'
import { pageInfo, progress } from './fields'
import { Thumb } from './photos'
import { DocStatus, Page, time } from './ui'

export default function Content() {
  useCms()
  return (
    <Page title="Website content" lead="Edit the text and images of each page. Changes stay in a draft until you publish them.">
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {PAGE_IDS.filter((id) => id !== 'settings').map((id) => {
          const doc = getDoc(id)!
          const slot = pageInfo(id).groups.flatMap((g) => g.slots ?? [])[0]
          const image = slot && ((doc.value.data as PageData).images?.[slot.key] || slot.original)
          return (
            <li key={id}><Link to={`/admin/content/${id}`} className="group flex h-full flex-col overflow-hidden rounded-xl border border-line bg-white transition-colors hover:border-champagne">
              {image ? <Thumb id={image} className="h-36 w-full" /> : <span className="grid h-36 place-items-center bg-champagne-soft/60 text-gold"><FileText className="size-7" strokeWidth={1.25} aria-hidden /></span>}
              <span className="flex flex-1 flex-col p-5">
                <span className="font-serif text-xl leading-tight text-navy group-hover:underline">{tx(pageInfo(id).title)}</span>
                <span className="mt-1 text-sm text-muted">{pageInfo(id).groups.map((g) => tx(g.title)).slice(0, 3).join(adminLang() === 'ar' ? '، ' : ', ')}</span>
                <span className="mb-4 mt-3 block"><DocStatus doc={doc} />{doc.updatedAt && <span className="block text-sm text-muted">{doc.updatedBy}, {time(doc.updatedAt)}</span>}</span>
                <span className="mt-auto grid grid-cols-3 gap-4 border-t border-line pt-3 text-sm">{LANGS.map((l) => {
                  const p = progress(id, doc.value, l)
                  const left = p.missing + p.check
                  return <span key={l}><span className="block text-navy">{LANG_NAMES[l]}</span><span className={`tabular-nums ${left ? 'font-semibold text-gold' : 'text-muted'}`}>{left ? tx('{left} to do', { left }) : tx('Complete')}</span></span>
                })}</span>
              </span>
            </Link></li>
          )
        })}
      </ul>
    </Page>
  )
}
