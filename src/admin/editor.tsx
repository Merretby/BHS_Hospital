import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Eye, Monitor, Smartphone } from 'lucide-react'
import type { DocId, DocValue } from '../cms/model'
import { getDoc, PREVIEW_NAME } from '../cms/store'
import { LANG_NAMES, LANGS } from '../i18n'
import type { Lang } from '../types'
import { tx } from './i18n'
import { can, discardDraft, publish, saveDraft, useCms } from './core'
import { fieldLabel, original, progress, publicPath, textOf, type Field } from './fields'
import { Area, Btn, Chips, DocStatus, FULL, Input, Modal, time, useUi } from './ui'

export type Problems = Record<string, string>

/** Working copy of one document. Nothing reaches the draft before "Save draft", nor the website before "Publish". */
export function useEditor<D>(id: DocId, start?: DocValue<D>, check: (v: DocValue<D>, publishing: boolean) => Problems = () => ({}), opts: { translation?: boolean; onSaved?: () => void } = {}) {
  useCms()
  const { ask, toast } = useUi()
  const navigate = useNavigate()
  const doc = getDoc<D>(id)
  const [value, setValue] = useState<DocValue<D>>(() => structuredClone(doc?.value ?? start!))
  const [saved, setSaved] = useState(() => JSON.stringify(doc?.value ?? null))
  const [problems, setProblems] = useState<Problems>({})
  const dirty = useMemo(() => JSON.stringify(value) !== saved, [value, saved])
  const leaving = useRef(false)

  useEffect(() => {
    if (!dirty) return
    const unload = (e: BeforeUnloadEvent) => e.preventDefault()
    // Links inside the admin ask first. "leaving" lets the confirmed click through.
    const click = async (e: MouseEvent) => {
      const a = (e.target as Element).closest?.('a[href]') as HTMLAnchorElement | null
      if (!a || a.target || leaving.current || e.ctrlKey || e.metaKey || a.origin !== location.origin) return
      e.preventDefault()
      e.stopPropagation()
      if (await ask({ title: 'Leave without saving?', text: 'Your latest changes are not saved as a draft yet. They will be lost.', confirm: 'Leave', danger: true })) navigate(a.pathname + a.search + a.hash)
    }
    window.addEventListener('beforeunload', unload)
    document.addEventListener('click', click, true)
    return () => { window.removeEventListener('beforeunload', unload); document.removeEventListener('click', click, true) }
  }, [dirty, ask, navigate])

  const settle = (message: string) => {
    // The store may add review flags, so read the version it kept
    const kept = getDoc<D>(id)!.value
    setValue(structuredClone(kept))
    setSaved(JSON.stringify(kept))
    toast(message)
    opts.onSaved?.()
  }
  const valid = (publishing: boolean) => {
    const found = check(value, publishing)
    setProblems(found)
    const first = Object.values(found)[0]
    if (first) toast(first, true)
    return !first
  }
  const save = (message = 'Draft saved. Visitors do not see it yet.') => {
    if (!valid(false)) return false
    if (!saveDraft(id, value, opts.translation)) { toast(FULL, true); return false }
    settle(message)
    return true
  }
  return {
    id, doc, value, dirty, problems, save,
    set: useCallback((fn: (v: DocValue<D>) => DocValue<D>) => setValue(fn), []),
    data: useCallback((patch: Partial<D>) => setValue((v) => ({ ...v, data: { ...v.data, ...patch } })), []),
    text: useCallback((lang: Lang, key: string, t: string) => setValue((v) => ({ ...v, texts: { ...v.texts, [lang]: { ...v.texts[lang], [key]: t } } })), []),
    publish: async () => {
      if (!valid(true)) return
      if (!(await ask({ title: 'Publish these changes?', text: 'Visitors of the public website will see them straight away.', confirm: 'Publish' }))) return
      if (publish(id, value)) settle('Published. The website now shows this version.')
      else toast(FULL, true)
    },
    discard: async () => {
      if (!(await ask({ title: 'Discard the draft?', text: 'The editor goes back to the published version. This cannot be undone.', confirm: 'Discard draft', danger: true }))) return
      discardDraft(id)
      settle('Draft discarded.')
    },
  }
}
export type Editor = ReturnType<typeof useEditor>

export function EditorBar({ editor, lang = 'fr' }: { editor: Editor; lang?: Lang }) {
  const [preview, setPreview] = useState(false)
  const { doc, dirty } = editor
  const open = () => { if ((!dirty && doc) || editor.save('Saved as a draft, so you can preview it.')) setPreview(true) }
  return (
    <div className="sticky top-16 z-20 -mx-4 mb-5 flex flex-wrap items-center gap-x-5 gap-y-2 border-y border-line bg-white px-4 py-2.5 sm:mx-0 sm:rounded-xl sm:border">
      <div className="min-w-0 max-sm:w-full" aria-live="polite">{dirty ? <span className="inline-flex items-center gap-2 text-sm font-semibold text-navy"><span className="size-2.5 rounded-full border-2 border-gold" aria-hidden />{tx('Changes not saved')}</span> : doc && <DocStatus doc={doc} />}{doc?.updatedAt && <span className="text-sm text-muted max-md:hidden ms-3">{doc.updatedBy}, {time(doc.updatedAt)}</span>}</div>
      <div className="flex flex-wrap gap-2 sm:ms-auto">
        {doc?.draft && doc.published && !dirty && <Btn tone="quiet" onClick={editor.discard}>{tx('Discard draft')}</Btn>}
        <Btn onClick={open}><Eye className="size-4" strokeWidth={1.75} aria-hidden />{tx('Preview')}</Btn>
        <Btn disabled={!dirty} onClick={() => editor.save()}>{tx('Save draft')}</Btn>
        {can('publish') && <Btn tone="primary" disabled={!dirty && !doc?.draft} onClick={editor.publish}>{tx('Publish')}</Btn>}
      </div>
      {preview && <Preview id={editor.id} value={editor.value} lang={lang} onClose={() => setPreview(false)} />}
    </div>
  )
}

/** The real website in a frame, showing drafts. The frame's name switches the preview on, see cms/store.ts. */
export function Preview({ id, value, lang: first, onClose }: { id: DocId; value: DocValue; lang: Lang; onClose: () => void }) {
  const [lang, setLang] = useState(first)
  const [size, setSize] = useState<'desktop' | 'mobile'>(() => (window.innerWidth < 700 ? 'mobile' : 'desktop'))
  const [width, setWidth] = useState(0)
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const o = new ResizeObserver(([e]) => setWidth(e.contentRect.width))
    o.observe(box.current!)
    return () => o.disconnect()
  }, [])
  const frame = size === 'desktop' ? Math.max(1280, width) : 390
  const scale = Math.min(1, width / frame)
  const height = Math.max(420, Math.round(window.innerHeight * 0.62))
  return (
    <Modal wide title="Preview of the draft" onClose={onClose}>
      <div className="mb-4 flex flex-wrap items-center gap-x-6 gap-y-2">
        <Chips label="Language" value={lang} onChange={setLang} options={LANGS.map((l) => [l, LANG_NAMES[l]] as const)} />
        <Chips label="Screen" value={size} onChange={setSize} options={([['desktop', 'Desktop', Monitor], ['mobile', 'Mobile', Smartphone]] as const).map(([v, label, Icon]) => [v, <><Icon className="size-4" strokeWidth={1.5} aria-hidden />{tx(label)}</>] as const)} />
      </div>
      <div ref={box} dir="ltr" className="overflow-hidden rounded-lg border border-line bg-ivory" style={{ height }}>
        {width > 0 && <iframe key={lang} title={tx('Website preview, {lang}, {size}', { lang: LANG_NAMES[lang], size: tx(size === 'desktop' ? 'Desktop' : 'Mobile') })} name={`${PREVIEW_NAME}:${id}`} src={`/${lang}${publicPath(id, value)}`} className="mx-auto block origin-top-left border-0 bg-ivory" style={{ width: frame, height: height / scale, transform: `scale(${scale})`, marginInline: size === 'mobile' ? Math.max(0, (width - frame) / 2) : 0 }} />}
      </div>
      <p className="mt-3 text-sm text-muted">{tx('This is the real website with your drafts. Links work inside the preview.')}</p>
    </Modal>
  )
}

/** One field in one language, with the right direction for Arabic. */
export function TextField({ field, value, lang, onText, error, note }: { field: Field; value: DocValue; lang: Lang; onText: Editor['text']; error?: string; note?: string }) {
  const v = textOf(value, field.key, lang)
  const base = original(field.key, lang)
  const props = {
    label: fieldLabel(field.label), value: v, error, lang, dir: lang === 'ar' ? 'rtl' : 'ltr', onValue: (t: string) => onText(lang, field.key, t),
    hint: note ?? (!v.trim() ? (base ? 'Empty: the website keeps showing the original text.' : lang !== 'fr' && textOf(value, field.key, 'fr').trim() ? 'Empty: visitors see the French text.' : field.hint) : field.hint),
  }
  return field.long || v.length > 90 ? <Area {...props} /> : <Input {...props} />
}
export function LangPicker({ editor, lang, onChange }: { editor: Editor; lang: Lang; onChange: (l: Lang) => void }) {
  return (
    <div className="mb-5 flex flex-wrap items-center gap-x-4 gap-y-2">
      <span className="text-sm font-semibold text-navy">{tx('Language of the texts')}</span>
      <Chips label="Language of the texts, with the number filled in" value={lang} onChange={onChange} options={LANGS.map((l) => { const p = progress(editor.id, editor.value, l); return [l, LANG_NAMES[l], `${p.done}/${p.total}`] as const })} />
    </div>
  )
}
