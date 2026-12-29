import { useState } from 'react'
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react'
import { BANNER_MAX, BANNER_SECONDS, FAQ_CATEGORIES, type ContactData, type FaqCategory, type PageData, type SettingsData, type Slide } from '../cms/model'
import { bannerOf } from '../cms/seeds'
import { mediaInfo, propertyDocs } from '../cms/store'
import { isForeign, isOfficial } from '../data/media'
import { LANG_NAMES, LANGS } from '../i18n'
import type { Lang } from '../types'
import { tx } from './i18n'
import { newId } from './core'
import { TextField, type Editor } from './editor'
import { FAQ_NAMES, propertyName, type Group } from './fields'
import { PhotoField, PhotoPicker, Thumb } from './photos'
import { Btn, Chips, Choice, IconBtn, Input, Switch, Tick, useUi } from './ui'

const LINKS = [['/accommodation', 'All accommodation'], ['/accommodation?kind=apartment', 'Serviced apartments'], ['/accommodation?kind=hotel', 'Hotels and suites'], ['/who-we-serve', 'Who we serve'], ['/our-services', 'Our services'], ['/extended-stays', 'Extended stays'], ['/about-us', 'About us'], ['/contact', 'Request a quote']] as const
const swap = <T,>(list: T[], i: number, by: number) => { const n = [...list]; [n[i], n[i + by]] = [n[i + by], n[i]]; return n }
function Order({ i, n, name, onMove, onRemove }: { i: number; n: number; name: string; onMove: (by: number) => void; onRemove?: () => void }) {
  return <span className="ms-auto flex"><IconBtn label={tx('Move {name} up', { name })} disabled={!i} onClick={() => onMove(-1)}><ArrowUp className="size-4" /></IconBtn><IconBtn label={tx('Move {name} down', { name })} disabled={i === n - 1} onClick={() => onMove(1)}><ArrowDown className="size-4" /></IconBtn><IconBtn label={tx('Delete {name}', { name })} className="text-error" disabled={!onRemove} onClick={onRemove}><Trash2 className="size-4" strokeWidth={1.75} /></IconBtn></span>
}

/** The moving pictures at the top of the homepage. */
function BannerFields({ slides, seconds, links, onChange }: { slides: Slide[]; seconds: number; links: readonly (readonly [string, string])[]; onChange: (x: Partial<PageData>) => void }) {
  const [picking, setPicking] = useState<number | 'new'>()
  const set = (banner: Slide[]) => onChange({ banner })
  const full = slides.length >= BANNER_MAX
  return (
    <div className="space-y-4 border-b border-line pb-6">
      <h3 className="text-lg">{tx('Banner pictures')}</h3>
      <ol className="space-y-3">{slides.map((s, i) => {
        const name = mediaInfo(s.image)?.name ?? s.image
        const slug = s.link.split('/accommodation/')[1]
        return (
          <li key={s.id} className="flex flex-wrap items-center gap-4 rounded-lg border border-line p-3">
            <Thumb id={s.image} className="aspect-[4/3] w-32 shrink-0 rounded-md max-sm:w-full" />
            <div className="min-w-0 flex-1 basis-56">
              <p className="mb-2 leading-snug"><span className="text-sm text-muted">{tx('Picture {a}', { a: i + 1 })}</span><span dir="auto" className="block truncate font-semibold text-navy rtl:text-right">{name}</span></p>
              <Choice label="A click opens" value={links.some(([v]) => v === s.link) ? s.link : ''} options={[['', 'Nothing'], ...links]} onValue={(link) => set(slides.map((x) => (x === s ? { ...x, link } : x)))} />
              {slug && (isForeign(s.image, slug) || !isOfficial(s.image)) && <p className="mt-1.5 text-sm text-muted">{tx('This picture does not show that property. The website labels it as a representative photo.')}</p>}
            </div>
            <div className="flex items-center max-sm:w-full">
              <Btn aria-label={tx('Replace {name}', { name })} onClick={() => setPicking(i)}>{tx('Replace')}</Btn>
              <Order i={i} n={slides.length} name={name} onMove={(by) => set(swap(slides, i, by))} onRemove={slides.length > 1 ? () => set(slides.filter((x) => x !== s)) : undefined} />
            </div>
          </li>
        )
      })}</ol>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <Btn disabled={full} onClick={() => setPicking('new')}><Plus className="size-4" aria-hidden />{tx('Add pictures')}</Btn>
        {slides.length > 1 && <div className="w-full sm:w-56"><Choice label="Time per picture" value={String(seconds)} options={BANNER_SECONDS.map((x) => [String(x), tx('{n} seconds', { n: x })] as const)} onValue={(v) => onChange({ bannerSeconds: Number(v) })} /></div>}
      </div>
      <p className="text-sm text-muted">{tx('Up to {n} pictures. Wide pictures work best. Publish to show the changes on the website.', { n: BANNER_MAX })}</p>
      {picking !== undefined && <PhotoPicker multiple={picking === 'new'} onClose={() => setPicking(undefined)} onPick={(ids) => {
        set(picking === 'new' ? [...slides, ...ids.map((image) => ({ id: newId(), image, link: '' }))].slice(0, BANNER_MAX) : slides.map((x, i) => (i === picking ? { ...x, image: ids[0] } : x)))
        setPicking(undefined)
      }} />}
    </div>
  )
}

/** The parts of a page that are more than text: lists that the BHS team can grow and reorder. */
export function Blocks({ kind, editor, lang }: { kind: NonNullable<Group['custom']>; editor: Editor; lang: Lang }) {
  const { ask } = useUi()
  const [faq, setFaq] = useState<FaqCategory | 'all'>('all')
  const { value, problems } = editor
  const d = value.data as PageData
  const patch = (x: Partial<PageData> | Partial<ContactData> | Partial<SettingsData>) => editor.set((v) => ({ ...v, data: { ...(v.data as object), ...x } }))
  /** Removes an entry together with its texts in every language. */
  const drop = async (what: string, x: Partial<PageData>, keys: string[]) => {
    if (!(await ask({ title: tx('Delete {what}?', { what }), text: 'It is removed in all languages. The website changes when you publish.', confirm: 'Delete', danger: true }))) return
    editor.set((v) => ({ ...v, texts: Object.fromEntries(Object.entries(v.texts).map(([l, t]) => [l, Object.fromEntries(Object.entries(t).filter(([k]) => !keys.includes(k)))])), data: { ...(v.data as object), ...x } }))
  }
  const field = (key: string, label: string, long?: boolean, error?: string) => <TextField key={key} field={{ key, label, long }} value={value} lang={lang} onText={editor.text} error={error} />

  const links = [...LINKS, ...propertyDocs().map((x) => [`/accommodation/${x.value.data.slug}`, propertyName(x.value.data)] as const)]
  if (kind === 'banner') return <BannerFields slides={bannerOf(d)} seconds={d.bannerSeconds ?? 6} links={links} onChange={patch} />
  if (kind === 'featured') {
    const list = d.featured ?? []
    const docs = propertyDocs()
    const free = docs.filter((p) => p.value.data.active && !list.includes(p.value.data.slug))
    return (
      <div>
        <ul>{list.map((slug, i) => {
          const p = docs.find((x) => x.value.data.slug === slug)
          const name = p ? propertyName(p.value.data) : slug
          return <li key={slug} className="flex items-center gap-4 border-b border-line py-2"><Thumb id={p?.value.data.hero || p?.value.data.photos[0]?.id || ''} className="h-12 w-16 shrink-0 rounded-md" /><span className="font-semibold text-navy">{name}{(!p?.published || !p.value.data.active) && <span className="block text-sm font-normal text-muted">{tx('Not visible: inactive or not published')}</span>}</span><Order i={i} n={list.length} name={name} onMove={(by) => patch({ featured: swap(list, i, by) })} onRemove={() => patch({ featured: list.filter((x) => x !== slug) })} /></li>
        })}</ul>
        {!list.length && <p className="text-[0.95rem]">{tx('No featured property: the section is hidden.')}</p>}
        <div className="mt-4 sm:max-w-sm"><Choice label="Add a property" value="" onValue={(v) => v && patch({ featured: [...list, v] })} options={[['', 'Choose'], ...free.map((p) => [p.value.data.slug, propertyName(p.value.data)] as const)]} /></div>
      </div>
    )
  }
  if (kind === 'promos') {
    const list = d.promos ?? []
    return (
      <div className="space-y-5">
        {list.map((p, i) => (
          <article key={p.id} className="rounded-lg border border-line p-4">
            <div className="mb-3 flex items-center gap-4"><h3 className="text-lg">{tx('Block {a}', { a: i + 1 })}</h3><Switch text label={p.on ? 'Visible' : 'Hidden'} checked={p.on} onChange={(on) => patch({ promos: list.map((x) => (x === p ? { ...x, on } : x)) })} /><Order i={i} n={list.length} name={tx('block {a}', { a: i + 1 })} onMove={(by) => patch({ promos: swap(list, i, by) })} onRemove={() => drop(tx('block {a}', { a: i + 1 }), { promos: list.filter((x) => x !== p) }, ['title', 'text', 'cta'].map((k) => `promo.${p.id}.${k}`))} /></div>
            <div className="space-y-4">
              <PhotoField label="Image" value={p.image} onChange={(image) => patch({ promos: list.map((x) => (x === p ? { ...x, image: image || 'living-kitchen' } : x)) })} />
              {field(`promo.${p.id}.title`, 'Title', false, problems[`promo.${p.id}`])}{field(`promo.${p.id}.text`, 'Text', true)}{field(`promo.${p.id}.cta`, 'Button text')}
              <Choice label="The button opens" value={p.link} onValue={(link) => patch({ promos: list.map((x) => (x === p ? { ...x, link } : x)) })} options={links} />
            </div>
          </article>
        ))}
        {!list.length && <p className="text-[0.95rem]">{tx('No promotional block yet. Do not promise prices or availability that BHS has not confirmed.')}</p>}
        <Btn onClick={() => patch({ promos: [...list, { id: newId(), on: true, image: 'living-kitchen', link: '/accommodation' }] })}><Plus className="size-4" aria-hidden />{tx('Add a block')}</Btn>
      </div>
    )
  }
  if (kind === 'stats') {
    const list = d.stats ?? []
    return (
      <div className="space-y-4">
        {list.map((s, i) => (
          <div key={s.id} className="flex flex-wrap items-start gap-4 border-b border-line pb-4">
            <div className="w-32"><Input label="Figure" value={s.value} onValue={(v) => patch({ stats: list.map((x) => (x === s ? { ...x, value: v } : x)) })} /></div>
            <div className="min-w-0 flex-1 basis-60">{field(`stat.${s.id}`, 'What it counts')}</div>
            <div className="pt-7"><Order i={i} n={list.length} name={tx('figure {a}', { a: s.value })} onMove={(by) => patch({ stats: swap(list, i, by) })} onRemove={() => drop(tx('the figure {value}', { value: s.value }), { stats: list.filter((x) => x !== s) }, [`stat.${s.id}`])} /></div>
          </div>
        ))}
        <Btn onClick={() => patch({ stats: [...list, { id: newId(), value: '' }] })}><Plus className="size-4" aria-hidden />{tx('Add a figure')}</Btn>
      </div>
    )
  }
  if (kind === 'faq') {
    const list = d.items ?? []
    const shown = list.filter((q) => faq === 'all' || q.category === faq)
    return (
      <div className="space-y-4">
        <Chips label="Category" value={faq} onChange={setFaq} options={[['all', 'All', list.length], ...FAQ_CATEGORIES.map((c) => [c, tx(FAQ_NAMES[c]), list.filter((q) => q.category === c).length] as const)]} />
        {shown.map((q) => {
          const i = list.indexOf(q)
          return (
            <article key={q.id} className="space-y-4 rounded-lg border border-line p-4">
              <div className="flex flex-wrap items-center gap-3"><h3 className="text-lg">{tx('Question {a}', { a: i + 1 })}</h3><select aria-label={tx('Category of question {a}', { a: i + 1 })} className="field h-10 w-auto text-sm" value={q.category} onChange={(e) => patch({ items: list.map((x) => (x === q ? { ...x, category: e.target.value as FaqCategory } : x)) })}>{FAQ_CATEGORIES.map((c) => <option key={c} value={c}>{tx(FAQ_NAMES[c])}</option>)}</select><Order i={i} n={list.length} name={tx('question {a}', { a: i + 1 })} onMove={(by) => patch({ items: swap(list, i, by) })} onRemove={() => drop(tx('question {a}', { a: i + 1 }), { items: list.filter((x) => x !== q) }, [`q.${q.id}`, `a.${q.id}`])} /></div>
              {field(`q.${q.id}`, 'Question', false, problems[`faq.${q.id}`])}{field(`a.${q.id}`, 'Answer', true)}
            </article>
          )
        })}
        {!shown.length && <p className="text-[0.95rem]">{tx('No question in this category.')}</p>}
        <Btn onClick={() => patch({ items: [...list, { id: newId(), category: faq === 'all' ? 'booking' : faq }] })}><Plus className="size-4" aria-hidden />{tx('Add a question')}</Btn>
      </div>
    )
  }
  if (kind === 'contact') {
    const c = value.data as ContactData
    return (
      <div className="grid gap-5 sm:grid-cols-2">
        <Input label="Email" type="email" value={c.email} onValue={(email) => patch({ email })} error={problems.email} />
        <Input label="Office phone" type="tel" value={c.officePhone} onValue={(officePhone) => patch({ officePhone })} error={problems.officePhone} />
        <Input label="WhatsApp and mobile" type="tel" value={c.mobilePhone} onValue={(mobilePhone) => patch({ mobilePhone })} error={problems.mobilePhone} />
        <Input label="Office address" value={c.address} onValue={(address) => patch({ address })} hint="Hidden while it is empty. BHS has not confirmed an address yet." />
      </div>
    )
  }
  const s = value.data as SettingsData
  if (kind === 'general') {
    return (
      <>
        <Input label="Name of the website" value={s.siteName} onValue={(siteName) => patch({ siteName })} error={problems.siteName} hint="Shown in the footer. Page titles are under Search engines." />
        <PhotoField contain label="Logo" value={s.logo} onChange={(logo) => patch({ logo })} note="Without a choice here, the website uses the official BHS logo." />
        <div><p className="label">{tx('Brand colours')}</p><ul className="flex flex-wrap gap-5">{[['Navy', '#112e46'], ['Gold', '#946627'], ['Champagne', '#d3b27a'], ['Ivory', '#faf6ee']].map(([n, hex]) => <li key={hex} className="flex items-center gap-2.5 text-sm"><span className="size-9 rounded-md border border-line" style={{ background: hex }} aria-hidden /><span><span className="block font-semibold text-navy">{tx(n)}</span>{hex}</span></li>)}</ul><p className="mt-2 text-sm text-muted">{tx('Part of the website design, shown for reference. Navy and gold come from the BHS documents.')}</p></div>
      </>
    )
  }
  if (kind === 'languages') {
    return (
      <>
        <div>{LANGS.map((l) => <Tick key={l} label={LANG_NAMES[l]} disabled={l === s.defaultLang} checked={s.languages.includes(l)} onChange={(on) => patch({ languages: LANGS.filter((x) => (x === l ? on : s.languages.includes(x))) })} />)}<p className="text-sm text-muted">{tx('Visitors can choose the ticked languages. The main language is always on.')}</p></div>
        <div className="sm:max-w-sm"><Choice label="Main language" value={s.defaultLang} onValue={(v) => patch({ defaultLang: v as Lang })} options={LANGS.filter((l) => s.languages.includes(l)).map((l) => [l, LANG_NAMES[l]] as const)} hint="Opened for visitors who have not chosen a language." /></div>
      </>
    )
  }
  return (
    <div className="grid gap-5">
      {['LinkedIn', 'Instagram', 'Facebook'].map((name) => <Input key={name} label={name} type="url" placeholder="https://" value={s.social[name] ?? ''} error={problems[`social.${name}`]} onValue={(v) => patch({ social: { ...s.social, [name]: v.trim() } })} />)}
      <p className="text-sm text-muted">{tx('The footer shows only the links filled in here. BHS has not given any address yet.')}</p>
    </div>
  )
}
