import { useState } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import type { DocId, DocValue } from '../cms/model'
import { getDoc } from '../cms/store'
import { LANG_NAMES, LANGS } from '../i18n'
import type { Lang } from '../types'
import { tx } from './i18n'
import { EditorBar, TextField, useEditor } from './editor'
import { docTitle, groupsOf, textOf } from './fields'
import { Btn, Choice, Dot, Empty, Page, Panel, Tick } from './ui'

const crumbs: [string, string][] = [['Translations', '/admin/translations']]
export default function TranslationEdit() {
  const { id = '' } = useParams()
  return getDoc(id as DocId) ? <Edit key={id} id={id as DocId} /> : <Page title="Content not found" crumbs={crumbs}><Panel><p>{tx('It may have been deleted.')}</p></Panel></Page>
}

function Edit({ id }: { id: DocId }) {
  const [params, setParams] = useSearchParams()
  const lang = (LANGS as string[]).includes(params.get('lang') ?? '') ? (params.get('lang') as Lang) : 'ar'
  const [from, setFrom] = useState<Lang>(lang === 'fr' ? 'en' : 'fr')
  const [todo, setTodo] = useState(false)
  const editor = useEditor<unknown>(id, undefined, undefined, { translation: true })
  const { value } = editor
  const source = from === lang ? LANGS.find((l) => l !== lang)! : from
  const flagged = value.review?.[lang] ?? []
  const missingIn = (v: DocValue, key: string) => !textOf(v, key, lang).trim() && LANGS.some((l) => textOf(v, key, l).trim())
  const missing = (key: string) => missingIn(value, key)
  // The filter follows the saved version, so a field does not disappear while someone types in it
  const kept = editor.doc!.value
  const groups = groupsOf(id, value).map((g) => ({ ...g, fields: g.fields.filter((f) => !todo || kept.review?.[lang]?.includes(f.key) || missingIn(kept, f.key)) })).filter((g) => g.fields.length)
  const checked = (keys: string[]) => editor.set((v) => ({ ...v, review: { ...v.review, [lang]: (v.review?.[lang] ?? []).filter((k) => !keys.includes(k)) } }))
  return (
    <Page title={docTitle(id)} crumbs={crumbs}>
      <EditorBar editor={editor} lang={lang} />
      <div className="mb-5 flex flex-wrap items-end gap-x-5 gap-y-3">
        <div className="w-44"><Choice label="Translate into" value={lang} onValue={(l) => setParams({ lang: l }, { replace: true })} options={LANGS.map((l) => [l, LANG_NAMES[l]] as const)} /></div>
        <div className="w-44"><Choice label="Compare with" value={source} onValue={(l) => setFrom(l as Lang)} options={LANGS.filter((l) => l !== lang).map((l) => [l, LANG_NAMES[l]] as const)} /></div>
        <Tick label="Only missing texts and texts to check" checked={todo} onChange={setTodo} />
        {flagged.length > 0 && <Btn onClick={() => checked(flagged)}>{tx('Mark all as checked')}</Btn>}
      </div>
      <div className="grid gap-5">
        {groups.map((g) => (
          <Panel key={g.id} title={g.title}><div className="divide-y divide-line">
            {g.fields.map((f) => (
              <div key={f.key} className="grid gap-x-8 gap-y-3 py-4 first:pt-0 last:pb-0 lg:grid-cols-2">
                <div className="min-w-0"><p className="mb-1.5 text-sm text-muted">{LANG_NAMES[source]}</p><p lang={source} dir={source === 'ar' ? 'rtl' : 'ltr'} className="whitespace-pre-line text-[0.95rem]">{textOf(value, f.key, source) || <span className="text-muted">{tx('No text')}</span>}</p></div>
                <div className="min-w-0">
                  <TextField field={f} value={value} lang={lang} onText={editor.text} />
                  {missing(f.key) && <p className="mt-1.5"><Dot tone="wait">{tx('Missing')}</Dot></p>}
                  {flagged.includes(f.key) && !missing(f.key) && <p className="mt-1.5 flex flex-wrap items-center gap-3"><Dot tone="wait">{tx('Another language changed')}</Dot><button type="button" className="min-h-10 text-sm font-semibold text-navy hover:underline" onClick={() => checked([f.key])}>{tx('Mark as checked')}</button></p>}
                </div>
              </div>
            ))}
          </div></Panel>
        ))}
        {!groups.length && <Panel><Empty>{tx('Nothing is missing in {lang}.', { lang: LANG_NAMES[lang] })}</Empty></Panel>}
      </div>
    </Page>
  )
}
