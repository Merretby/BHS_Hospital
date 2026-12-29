import { useEffect, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom'
import { Pencil, Plus, Send, Star, Trash2 } from 'lucide-react'
import { tx } from '../admin/i18n'
import { Area, Btn, Chips, Choice, Empty, IconBtn, Input, Modal, Panel, SearchBox, Tabs, useUi } from '../admin/ui'
import { DataTable, FieldInput, Sub, useForm } from '../clients/parts'
import { check } from '../clients/schema'
import type { Tier } from '../cms/model'
import { src } from '../partners/files'
import { PROPERTY_STATUS_NAMES, type Content, type Property, type PropertyStatus, type Unit } from '../partners/model'
import { Compare, ContentView, FileButton, Hint, kindLabel, PropertyTag, Steps, SubTag, UnitList } from '../partners/parts'
import { cancelSub, dropDraft, isLocked, saveDraft, submitProperty, type PartnerView } from '../partners/portal'
import { ALL_PROPERTY_FIELDS, PROPERTY_FIELDS, UNIT_FIELDS } from '../partners/schema'
import { contentOf, isUsable, propertyTitle, uid } from '../partners/store'
import { Discuss, Go, P, REFUSED, Title, useDone, type Screen } from './kit'

export const recordsOf = (v: PartnerView) => ({ ...v, partners: [v.me] })
const EMPTY: Content = { fields: { country: 'BE', city: '' }, units: [], photos: [], cover: '' }
/** What still has to be filled in before BHS can review it. */
export function missing(c: Content): string[] {
  const errors = check(ALL_PROPERTY_FIELDS, c.fields)
  return [...ALL_PROPERTY_FIELDS.filter((f) => errors[f.key]).map((f) => f.label), ...(c.units.length ? [] : ['At least one room or apartment category']), ...(c.photos.length ? [] : ['At least one photo'])]
}
const lastSub = (v: PartnerView, id: string) => v.subs.find((s) => s.propertyId === id && (s.kind === 'property' || s.kind === 'change'))

export function Properties({ v }: Screen) {
  const [q, setQ] = useState('')
  const [status, setStatus] = useState<PropertyStatus | ''>('')
  const words = q.trim().toLowerCase()
  const shown = v.properties.filter((p) => (!status || p.status === status) && `${propertyTitle(p)} ${contentOf(p)!.fields.address} ${contentOf(p)!.fields.city}`.toLowerCase().includes(words))
  const used = [...new Set(v.properties.map((p) => p.status))]
  return (
    <>
      <Title title="My properties" lead="BHS reviews every property separately and decides when it is published." action={<Go to="proprietes/nouvelle" tone="primary"><Plus className="size-4" strokeWidth={1.75} aria-hidden />{tx('Add a property')}</Go>} />
      <Panel flush>
        {v.properties.length > 0 && <div className="flex flex-wrap items-center gap-3 px-5 pb-3 pt-1"><SearchBox label="Search a property" value={q} onValue={setQ} />{used.length > 1 && <Chips label="Status" value={status} onChange={setStatus} options={[['', 'All', v.properties.length], ...used.map((s) => [s, PROPERTY_STATUS_NAMES[s], v.properties.filter((p) => p.status === s).length] as const)]} />}</div>}
        {!v.properties.length ? <div className="px-5 py-10 text-center"><p className="text-lg text-navy">{tx('You have no property yet.')}</p><p className="mx-auto mt-1 max-w-md">{tx('Describe your first property, add photos and send it to BHS. You can save a draft and finish it later.')}</p></div> : (
          <DataTable<Property> rows={shown} empty="No property matches." columns={[
            { label: 'Property', wrap: true, sort: (p) => propertyTitle(p), cell: (p) => <Link to={`${P}/proprietes/${p.id}`} className="group flex items-center gap-3"><img src={src(contentOf(p)!.cover || contentOf(p)!.photos[0]?.id || 'living-kitchen')} alt="" className={`h-12 w-16 shrink-0 rounded-md object-cover ${contentOf(p)!.photos.length ? '' : 'opacity-0'}`} /><span className="min-w-0"><span className="block font-semibold text-navy group-hover:underline"><bdi>{propertyTitle(p)}</bdi></span><Sub>{kindLabel(contentOf(p))}</Sub></span></Link> },
            { label: 'Address', wrap: true, cell: (p) => <bdi>{[contentOf(p)!.fields.address, contentOf(p)!.fields.city].filter(Boolean).join(', ')}</bdi> },
            { label: 'Categories', sort: (p) => contentOf(p)!.units.length, cell: (p) => contentOf(p)!.units.length },
            { label: 'Status', sort: (p) => p.status, cell: (p) => <><PropertyTag status={p.status} />{p.live && lastSub(v, p.id)?.kind === 'change' && lastSub(v, p.id)!.status !== 'approved' && <Sub>{tx('Modification')}{tx(': ')}{tx(lastSub(v, p.id)!.status === 'pending' ? 'waiting for BHS' : 'to correct')}</Sub>}</> },
          ]} />
        )}
      </Panel>
    </>
  )
}

/** Where a property stands, and what the partner can do next. */
export function PropertyDetail({ v }: Screen) {
  const { id } = useParams()
  const navigate = useNavigate()
  const { ask } = useUi()
  const done = useDone()
  const p = v.properties.find((x) => x.id === id)
  const [view, setView] = useState<'live' | 'draft' | 'review'>()
  const [note, setNote] = useState<string>()
  if (!p) return <Navigate to={`${P}/proprietes`} replace />
  const sub = lastSub(v, p.id)
  const locked = isLocked(p, v.subs)
  const draft = p.draft
  const holes = draft ? missing(draft) : []
  const withdraw = async () => { if (await ask({ title: 'Withdraw this submission?', text: 'BHS stops the review. You can edit it and send it again.', confirm: 'Withdraw' })) done(cancelSub(sub!.id), 'Submission withdrawn.') }
  const drop = async () => {
    if (!(await ask({ title: p.live ? 'Discard the modification?' : 'Delete this draft?', text: p.live ? 'The approved version stays as it is.' : 'The property and its photos are removed from your account.', confirm: p.live ? 'Discard' : 'Delete', danger: true }))) return
    if (done(dropDraft(p.id), p.live ? 'Modification discarded.' : 'Draft deleted.') && !p.live) navigate(`${P}/proprietes`)
  }
  const send = () => { if (done(submitProperty(p.id, note!.trim()), 'Sent to BHS. You are told as soon as it is reviewed.')) setNote(undefined) }
  const tabs = [...(p.live ? [['live', 'Approved version'] as const] : []), ...(draft ? [['draft', p.live ? 'Your modification' : 'Your draft'] as const] : []), ...(sub ? [['review', 'Review'] as const] : [])]
  const tab = view && tabs.some(([t]) => t === view) ? view : (tabs[0]?.[0] ?? 'live')
  return (
    <>
      <Title title={propertyTitle(p)} back={['proprietes', 'My properties']} lead={<span className="flex flex-wrap items-center gap-3"><PropertyTag status={p.status} /><span>{kindLabel(contentOf(p))}</span></span>}
        action={<>
          {!locked && <Go to={`proprietes/${p.id}/modifier`}><Pencil className="size-4" strokeWidth={1.75} aria-hidden />{tx(p.live ? 'Propose a modification' : 'Edit')}</Go>}
          {draft && !locked && <Btn tone="primary" disabled={!!holes.length} onClick={() => setNote('')}><Send className="size-4 rtl:-scale-x-100" strokeWidth={1.75} aria-hidden />{tx(sub && (sub.status === 'changes' || sub.status === 'rejected') && sub.kind === (p.live ? 'change' : 'property') ? 'Send again' : 'Send to BHS')}</Btn>}
          {sub?.status === 'pending' && <Btn onClick={withdraw}>{tx('Withdraw')}</Btn>}
          {draft && !locked && <Btn tone="danger" onClick={drop}>{tx(p.live ? 'Discard the modification' : 'Delete')}</Btn>}
          <Discuss v={v} context={{ topic: 'property', title: propertyTitle(p), propertyId: p.id }} />
        </>} />
      <div className="mb-5 grid gap-3">
        {p.status === 'pending' && <Hint tone="wait" title="BHS is reviewing this property.">It is not visible to clients. You cannot edit it during the review.</Hint>}
        {(p.status === 'changes' || p.status === 'rejected') && p.reason && <Hint tone={p.status === 'changes' ? 'wait' : 'bad'} title={p.status === 'changes' ? 'BHS asks for changes' : 'BHS rejected this property'}><p dir="auto">{p.reason}</p></Hint>}
        {p.live && sub?.kind === 'change' && sub.status === 'pending' && <Hint tone="wait" title="Your modification is waiting for BHS.">The approved version stays active until BHS decides.</Hint>}
        {p.live && sub?.kind === 'change' && (sub.status === 'changes' || sub.status === 'rejected') && <Hint tone="wait" title={sub.status === 'changes' ? 'BHS asks for changes' : 'BHS rejected the modification'}><p dir="auto">{sub.steps.at(-1)?.text}</p></Hint>}
        {p.status === 'suspended' && <Hint tone="bad" title="BHS suspended this property"><p dir="auto">{p.reason}</p></Hint>}
        {p.status === 'approved' && <Hint title="Approved by BHS">BHS decides when it is published. You can already propose prices and availability.</Hint>}
        {draft && !locked && holes.length > 0 && <Hint tone="wait" title="Complete this before you send it to BHS"><p>{holes.map((h) => tx(h)).join(tx(', '))}</p></Hint>}
      </div>
      {tabs.length > 1 && <div className="mb-5"><Tabs label="Versions" value={tab} tabs={tabs} onChange={setView} /></div>}
      {tab === 'review' && sub ? <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_22rem]"><Panel title={sub.kind === 'change' ? 'What changes' : 'What you sent'} flush><Compare sub={sub} d={recordsOf(v)} /></Panel><Panel title="Review history" flush action={<SubTag status={sub.status} />}><Steps steps={sub.steps} /></Panel></div>
        : <Panel><ContentView c={(tab === 'draft' ? draft : p.live) ?? contentOf(p)!} /></Panel>}
      {note !== undefined && <Modal title="Send to BHS for review" onClose={() => setNote(undefined)} footer={<><Btn onClick={() => setNote(undefined)}>{tx('Cancel')}</Btn><Btn tone="primary" onClick={send}>{tx('Send to BHS')}</Btn></>}><div className="space-y-4"><p>{tx(p.live ? 'The approved version stays active until BHS approves your modification.' : 'BHS reviews the information, the photos and the location. You cannot edit the property during the review.')}</p><Area label="Message for BHS (optional)" value={note} maxLength={800} onValue={setNote} /></div></Modal>}
    </>
  )
}

/* ---------- editor ---------- */
export function UnitForm({ unit, onSave, onClose }: { unit?: Unit; onSave: (u: Unit) => void; onClose: () => void }) {
  const form = useForm(UNIT_FIELDS, unit ? { ...unit } as unknown as Record<string, string> : { count: '1' })
  const save = () => { const x = form.validate(form.values.count && !Number(form.values.count) ? { count: 'Enter at least 1.' } : {}); if (x) onSave({ ...(x as unknown as Unit), tier: x.tier as Tier, id: unit?.id ?? uid('U') }) }
  return <Modal title={unit ? 'Edit the category' : 'Add a category'} onClose={onClose} footer={<><Btn onClick={onClose}>{tx('Cancel')}</Btn><Btn tone="primary" onClick={save}>{tx('Save')}</Btn></>}><p className="mb-5 text-[0.95rem]">{tx('A category groups identical rooms or apartments. Prices and availability are given for each category.')}</p><div className="grid gap-5 sm:grid-cols-2">{form.inputs}</div></Modal>
}
export function UnitsEditor({ c, onChange, locked }: { c: Content; onChange: (units: Unit[]) => void; locked?: boolean }) {
  const [form, setForm] = useState<{ unit?: Unit }>()
  const { ask } = useUi()
  const remove = async (u: Unit) => { if (await ask({ title: 'Remove this category?', text: 'Its photos move to the building.', confirm: 'Remove', danger: true })) onChange(c.units.filter((x) => x.id !== u.id)) }
  return (
    <div className="space-y-4">
      <UnitList c={c} action={locked ? undefined : (id) => { const u = c.units.find((x) => x.id === id)!; return <span className="flex"><IconBtn label={tx('Edit {name}', { name: u.name })} onClick={() => setForm({ unit: u })}><Pencil className="size-4" strokeWidth={1.75} /></IconBtn><IconBtn label={tx('Remove {name}', { name: u.name })} className="text-error" onClick={() => void remove(u)}><Trash2 className="size-4" strokeWidth={1.75} /></IconBtn></span> }} />
      {!locked && <Btn onClick={() => setForm({})}><Plus className="size-4" strokeWidth={1.75} aria-hidden />{tx('Add a category')}</Btn>}
      {form && <UnitForm unit={form.unit} onClose={() => setForm(undefined)} onSave={(u) => { onChange(form.unit ? c.units.map((x) => (x.id === u.id ? u : x)) : [...c.units, u]); setForm(undefined) }} />}
    </div>
  )
}
const withUnits = (c: Content, units: Unit[]): Content => ({ ...c, units, photos: c.photos.map((x) => (x.place && !units.some((u) => u.id === x.place) ? { ...x, place: '' } : x)) })

const STEPS = [['info', 'Information'], ['units', 'Rooms & units'], ['photos', 'Photos'], ['preview', 'Preview']] as const
export function PropertyEdit({ v }: Screen) {
  const { id } = useParams()
  const navigate = useNavigate()
  const { toast } = useUi()
  const p = v.properties.find((x) => x.id === id)
  const start = p ? (p.draft ?? p.live)! : EMPTY
  const [c, setC] = useState<Content>(start)
  const [saved, setSaved] = useState(start)
  const [step, setStep] = useState<(typeof STEPS)[number][0]>((useLocation().state as { step?: (typeof STEPS)[number][0] } | null)?.step ?? 'info')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const dirty = c !== saved
  useEffect(() => {
    if (!dirty) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])
  if (id && !p) return <Navigate to={`${P}/proprietes`} replace />
  if (p && isLocked(p, v.subs)) return <Navigate to={`${P}/proprietes/${p.id}`} replace />
  const field = (key: string, value: string) => setC((old) => ({ ...old, fields: { ...old.fields, [key]: value, ...(key === 'kind' && { isOther: value === 'other' ? '1' : '' }) } }))
  /** A draft only needs a name. Everything else is checked before it goes to BHS. */
  const save = (leave: boolean) => {
    if (!c.fields.name?.trim()) { setErrors({ name: 'Enter the name of the property.' }); setStep('info'); return }
    const made = saveDraft(p?.id, c)
    if (!made) return toast(REFUSED, true)
    setSaved(c)
    toast('Draft saved. BHS sees it once you send it.')
    if (leave) navigate(`${P}/proprietes/${made}`)
    else if (!p) navigate(`${P}/proprietes/${made}/modifier`, { replace: true })
  }
  const at = STEPS.findIndex(([s]) => s === step)
  const next = () => {
    if (step === 'info') { const e = check(ALL_PROPERTY_FIELDS, c.fields); setErrors(e); if (Object.keys(e).length) { toast('Some answers are missing. You can still save a draft.', true); return requestAnimationFrame(() => document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()) } }
    const to = STEPS[at + 1][0]
    window.scrollTo({ top: 0 })
    // Each step is kept, so nothing is lost when the partner opens another page
    const made = dirty ? saveDraft(p?.id, c) : p?.id
    if (!made) return toast(REFUSED, true)
    setSaved(c)
    if (p) setStep(to)
    else navigate(`${P}/proprietes/${made}/modifier`, { replace: true, state: { step: to } })
  }
  const photo = (pid: string, change: Partial<Content['photos'][number]>) => setC({ ...c, photos: c.photos.map((x) => (x.id === pid ? { ...x, ...change } : x)) })
  const holes = missing(c)
  return (
    <>
      <Title title={p ? propertyTitle(p) : 'Add a property'} back={p ? [`proprietes/${p.id}`, 'Back to the property'] : ['proprietes', 'My properties']} lead={p?.live ? 'You are preparing a modification. The approved version stays active until BHS approves it.' : 'Each step is saved as a draft. BHS sees it only when you send it.'} action={<Btn onClick={() => save(false)} disabled={!dirty}>{tx('Save the draft')}</Btn>} />
      <div className="mb-5"><Tabs label="Steps" value={step} onChange={setStep} tabs={STEPS.map(([s, l], i) => [s, <span key={s}>{i + 1}. {tx(l)}</span>] as const)} /></div>
      {step === 'info' && <div className="grid gap-5">{PROPERTY_FIELDS.map((s) => <Panel key={s.title} title={s.title} note={s.note}><div className="grid gap-5 sm:grid-cols-2">{s.fields.filter((f) => !f.when || c.fields[f.when]).map((f) => <FieldInput key={f.key} f={f} value={c.fields[f.key] ?? ''} error={errors[f.key]} onValue={(x) => field(f.key, x)} />)}</div></Panel>)}</div>}
      {step === 'units' && <Panel title="Rooms & units" note="The property is the building. Its categories are listed here, for example Studio, Twin Room or Suite."><UnitsEditor c={c} onChange={(units) => setC(withUnits(c, units))} /></Panel>}
      {step === 'photos' && <Panel title="Photos" note="Use your own photos of this property. Choose the room or category that each one shows." action={<FileButton images many tone="primary" label="Add photos" onDone={(f) => setC((old) => ({ ...old, photos: [...old.photos, ...f.map((x) => ({ id: x.id, place: '', text: '' }))], cover: old.cover || f[0].id }))} />}>
        {c.photos.length ? <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{c.photos.map((x) => (
          <li key={x.id} className="overflow-hidden rounded-lg border border-line">
            <div className="relative"><img src={src(x.id)} alt={x.text} className="aspect-[3/2] w-full object-cover" />{c.cover === x.id && <span className="absolute start-2 top-2 rounded bg-champagne px-2 py-0.5 text-sm font-semibold text-navy">{tx('Main photo')}</span>}</div>
            <div className="space-y-3 p-3">
              <Choice label="Room or category" value={x.place} options={[['', 'Building'], ...c.units.map((u) => [u.id, u.name] as const)]} onValue={(place) => photo(x.id, { place })} />
              <Input label="Description" value={x.text} maxLength={140} onValue={(text) => photo(x.id, { text })} />
              <div className="flex items-center justify-between">{c.cover === x.id ? <span /> : <Btn tone="quiet" onClick={() => setC({ ...c, cover: x.id })}><Star className="size-4" strokeWidth={1.75} aria-hidden />{tx('Set as main photo')}</Btn>}<IconBtn label="Remove this photo" className="text-error" onClick={() => { const photos = c.photos.filter((y) => y.id !== x.id); setC({ ...c, photos, cover: c.cover === x.id ? (photos[0]?.id ?? '') : c.cover }) }}><Trash2 className="size-4" strokeWidth={1.75} /></IconBtn></div>
            </div>
          </li>
        ))}</ul> : <Empty>No photo yet. JPG, PNG, WebP or AVIF, up to 20 MB each. They are reduced in size.</Empty>}
      </Panel>}
      {step === 'preview' && <div className="grid gap-5">{holes.length ? <Hint tone="wait" title="Complete this before you send it to BHS"><p>{holes.map((h) => tx(h)).join(tx(', '))}</p></Hint> : <Hint tone="good" title="Everything needed is there.">Save it, then send it to BHS from the page of the property.</Hint>}<Panel title={c.fields.name || 'Preview'}><ContentView c={c} /></Panel></div>}
      <div className="mt-6 flex flex-wrap justify-between gap-3">{at ? <Btn onClick={() => setStep(STEPS[at - 1][0])}>{tx('Back')}</Btn> : <span />}{step === 'preview' ? <Btn tone="primary" onClick={() => save(true)}>{tx('Save and continue')}</Btn> : <Btn tone="primary" onClick={next}>{tx('Next')}</Btn>}</div>
    </>
  )
}

export function Units({ v }: Screen) {
  const done = useDone()
  return (
    <>
      <Title title="Rooms & units" lead="A property can hold several categories of rooms or apartments. A change goes to BHS before it becomes active." />
      {!v.properties.length && <Panel><p>{tx('Add a property first. Its rooms and apartments then appear here.')}</p><div className="mt-4"><Go to="proprietes/nouvelle" tone="primary">{tx('Add a property')}</Go></div></Panel>}
      <div className="grid gap-5">{v.properties.map((p) => {
        const c = (p.draft ?? p.live)!
        const locked = isLocked(p, v.subs)
        const changed = !!p.live && !!p.draft
        return (
          <Panel key={p.id} title={propertyTitle(p)} action={<PropertyTag status={p.status} />} note={locked ? (p.status === 'suspended' ? 'Suspended by BHS.' : 'Being reviewed by BHS. You can edit it after the decision.') : undefined}>
            <UnitsEditor c={c} locked={locked} onChange={(units) => done(!!saveDraft(p.id, withUnits(c, units)), 'Draft saved. BHS sees it once you send it.')} />
            {!locked && (changed || !p.live) && <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4"><p className="text-[0.95rem]">{tx(changed ? 'Your changes are not active yet. Send them to BHS.' : 'This property has not been approved yet.')}</p><Go to={`proprietes/${p.id}`} tone="primary">{tx('Review and send')}</Go></div>}
          </Panel>
        )
      })}</div>
    </>
  )
}
export const usable = (v: PartnerView) => v.properties.filter(isUsable)
