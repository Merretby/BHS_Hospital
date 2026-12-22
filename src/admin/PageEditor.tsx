import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import type { ContactData, DocValue, PageData, PageId, SettingsData } from '../cms/model'
import type { Lang } from '../types'
import { tx } from './i18n'
import { Blocks } from './blocks'
import { EditorBar, LangPicker, TextField, useEditor, type Editor, type Problems } from './editor'
import { groupsOf } from './fields'
import { PhotoField } from './photos'
import { Panel } from './ui'

const phone = (v: string) => /^\+[\d\s]{8,20}$/.test(v.trim())
export const isUrl = (v: string) => { try { return new URL(v).protocol === 'https:' } catch { return false } }
function check(id: PageId) {
  return (v: DocValue): Problems => {
    const p: Problems = {}
    if (id === 'contact') {
      const d = v.data as ContactData
      if (!/^\S+@\S+\.\S+$/.test(d.email)) p.email = 'Enter a valid email address.'
      if (!phone(d.officePhone)) p.officePhone = 'Enter the office phone with its country code, such as +32 2 000 00 00.'
      if (!phone(d.mobilePhone)) p.mobilePhone = 'Enter the WhatsApp number with its country code, such as +32 400 00 00 00.'
    }
    if (id === 'home') (v.data as PageData).promos?.forEach((x, i) => {
      if (x.on && !['fr', 'en', 'ar'].some((l) => v.texts[l as Lang]?.[`promo.${x.id}.title`]?.trim())) p[`promo.${x.id}`] = tx('Write a title for promotional block {a}, or hide it.', { a: i + 1 })
    })
    if (id === 'faq') (v.data as PageData).items?.forEach((x, i) => {
      if (!['fr', 'en', 'ar'].some((l) => v.texts[l as Lang]?.[`q.${x.id}`]?.trim())) p[`faq.${x.id}`] = tx('Write question {a}, or delete it.', { a: i + 1 })
    })
    if (id === 'settings') {
      const d = v.data as SettingsData
      if (!d.siteName.trim()) p.siteName = 'Enter the name of the website.'
      for (const [name, url] of Object.entries(d.social)) if (url && !isUrl(url)) p[`social.${name}`] = tx('The {name} link must be a full address that starts with https://', { name })
    }
    return p
  }
}

/** Every page of the site is edited here: sections on the left, texts and images on the right. */
export function PageEditor({ id }: { id: PageId }) {
  const editor = useEditor<unknown>(id, undefined, check(id)) as Editor
  const [lang, setLang] = useState<Lang>('fr')
  const [params, setParams] = useSearchParams()
  const groups = groupsOf(id, editor.value)
  const group = groups.find((g) => g.id === params.get('section')) ?? groups[0]
  const images = (editor.value.data as PageData).images ?? {}
  // Languages and social links have no text to translate
  const hasTexts = groups.some((g) => g.fields.length) && (group.fields.length > 0 || ['promos', 'stats', 'faq'].includes(group.custom ?? ''))
  return (
    <>
      <EditorBar editor={editor} lang={lang} />
      <div className="grid items-start gap-5 lg:grid-cols-[15rem_minmax(0,1fr)]">
        <nav aria-label={tx('Sections of this page')} className="flex gap-1 overflow-x-auto lg:sticky lg:top-36 lg:flex-col">
          {groups.map((g) => <button key={g.id} type="button" aria-current={g === group || undefined} onClick={() => setParams({ section: g.id }, { replace: true })} className={`min-h-10 shrink-0 rounded-lg px-3 py-1.5 text-start text-[0.95rem] leading-snug transition-colors ${g === group ? 'bg-white font-semibold text-navy shadow-card' : 'text-ink hover:bg-white/70 hover:text-navy'}`}>{tx(g.title)}</button>)}
        </nav>
        <Panel title={group.title} note={group.note}>
          {hasTexts && <LangPicker editor={editor} lang={lang} onChange={setLang} />}
          <div key={group.id} className="space-y-5">
            {group.slots?.map((s) => <PhotoField key={s.key} label={s.label} value={images[s.key] ?? ''} original={s.original} onChange={(x) => { const next = { ...images, [s.key]: x }; if (!x) delete next[s.key]; editor.set((v) => ({ ...v, data: { ...(v.data as object), images: next } })) }} />)}
            {group.custom && <Blocks kind={group.custom} editor={editor} lang={lang} />}
            {group.fields.filter((f) => !/^(promo|stat|q|a)\./.test(f.key)).map((f) => <TextField key={f.key} field={f} value={editor.value} lang={lang} onText={editor.text} />)}
          </div>
        </Panel>
      </div>
    </>
  )
}
