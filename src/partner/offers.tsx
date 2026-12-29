import { useState } from 'react'
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Plus, Send, Trash2 } from 'lucide-react'
import { tx } from '../admin/i18n'
import { Area, Btn, Choice, Empty, IconBtn, Input, Modal, Panel, useUi } from '../admin/ui'
import { DataTable, Sub, type Column } from '../clients/parts'
import { day, today } from '../clients/schema'
import type { Price, Range, Submission } from '../partners/model'
import { SUB_KIND_NAMES } from '../partners/model'
import { Availability, Compare, freeText, Hint, PriceLine, PriceView, Steps, SubTag } from '../partners/parts'
import { cancelSub, dropSub, sendPrice, sendRanges, type PartnerView, type SendResult } from '../partners/portal'
import { activePrice, cleanAmount, comingPrice, EMPTY_PRICE, isAmount } from '../partners/rules'
import { propertyTitle, unitOf } from '../partners/store'
import { Discuss, Go, P, REFUSED, Title, useDone, type Screen } from './kit'
import { recordsOf, usable } from './properties'

const WAITING = 'An update of this category is already waiting for BHS. Cancel it first, or wait for the decision.'
const placeOf = (v: PartnerView, s: Submission) => { const p = v.properties.find((x) => x.id === s.propertyId); return { p, name: propertyTitle(p), unit: unitOf(p, s.unitId)?.name ?? '' } }
const NoProperty = () => <Panel><p>{tx('BHS has to approve a property before you can propose prices and availability for it.')}</p><div className="mt-4"><Go to="proprietes" tone="primary">{tx('See my properties')}</Go></div></Panel>
const canRevise = (s: Submission) => ['draft', 'changes', 'rejected', 'cancelled'].includes(s.status)

function useSent() {
  const { toast } = useUi()
  return (r: SendResult, sent: boolean) => { toast(r === 'ok' ? (sent ? 'Sent to BHS. What is approved stays in force until BHS decides.' : 'Draft saved.') : r === 'waiting' ? WAITING : REFUSED, r !== 'ok'); return r === 'ok' }
}
const subColumns = (v: PartnerView, what: Column<Submission>): Column<Submission>[] => [
  { label: 'Property', wrap: true, sort: (s) => placeOf(v, s).name, cell: (s) => <Link to={`${P}/envois/${s.id}`} className="font-semibold text-navy hover:underline"><bdi>{placeOf(v, s).name}</bdi><Sub><bdi>{placeOf(v, s).unit}</bdi></Sub></Link> },
  what,
  { label: 'Sent', sort: (s) => s.submittedAt ?? '', cell: (s) => (s.submittedAt ? day(s.submittedAt) : tx('Not sent')) },
  { label: 'Status', sort: (s) => s.status, cell: (s) => <SubTag status={s.status} /> },
  { label: 'Answer from BHS', wrap: true, cell: (s) => { const x = s.steps.findLast((y) => y.bhs); return x?.text ? <span dir="auto" className="text-sm">{x.text}</span> : <span className="text-muted">–</span> } },
]

/* ---------- prices ---------- */
export function Prices({ v }: Screen) {
  const [params, setParams] = useSearchParams()
  const [form, setForm] = useState<{ propertyId: string; unitId: string; sub?: Submission } | undefined>(() => { const s = v.subs.find((x) => x.id === params.get('envoi') && x.kind === 'price' && canRevise(x)); return s && { propertyId: s.propertyId!, unitId: s.unitId!, sub: s } })
  const close = () => { setForm(undefined); setParams({}, { replace: true }) }
  const subs = v.subs.filter((s) => s.kind === 'price')
  const list = usable(v)
  return (
    <>
      <Title title="Pricing" lead="You propose prices for each category. A price becomes active only when BHS has approved it. Clients do not see it: BHS prepares the quotations." />
      {!list.length ? <NoProperty /> : (
        <div className="grid gap-5">
          {list.map((p) => <Panel key={p.id} title={propertyTitle(p)}>
            <ul className="-my-2 divide-y divide-line">{p.live!.units.map((u) => {
              const now = activePrice(v.prices, u.id, today())
              const next = comingPrice(v.prices, u.id, today())
              const last = subs.find((s) => s.unitId === u.id && s.status !== 'approved' && s.status !== 'cancelled')
              return (
                <li key={u.id} className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3 py-4">
                  <div className="min-w-0 flex-1 basis-72"><p className="font-semibold text-navy"><bdi>{u.name}</bdi></p><p className="text-[0.95rem]"><span className="text-sm text-muted">{tx('Approved price')}{tx(': ')}</span><PriceLine p={now} /></p>{next && <p className="text-[0.95rem]"><span className="text-sm text-muted">{tx('Approved, from {date}', { date: day(next.from) })}: </span><bdi className="font-semibold text-navy">€ {next.price.nightly}</bdi></p>}
                    {last && <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.95rem]"><span className="text-sm text-muted">{tx('Proposed price')}:</span><Link to={`${P}/envois/${last.id}`} className="font-semibold text-navy underline"><bdi>€ {last.proposed.price!.nightly}</bdi></Link><SubTag status={last.status} /></p>}</div>
                  <Btn disabled={last?.status === 'pending'} title={last?.status === 'pending' ? tx(WAITING) : undefined} onClick={() => setForm({ propertyId: p.id, unitId: u.id, sub: last })}>{tx(last && last.status !== 'pending' ? 'Correct the proposal' : 'Propose a price')}</Btn>
                </li>
              )
            })}</ul>
          </Panel>)}
          <Panel title="Your price proposals" flush><DataTable<Submission> size={8} rows={subs} empty="No price proposal yet." columns={subColumns(v, { label: 'Price per night', cell: (s) => <><bdi className="tabular-nums">€ {s.proposed.price!.nightly}</bdi><Sub>{tx('from {date}', { date: day(s.proposed.from) })}</Sub></> })} /></Panel>
        </div>
      )}
      {form && <PriceForm key={form.sub?.id ?? form.unitId} v={v} {...form} onClose={close} />}
    </>
  )
}
const AMOUNTS: [keyof Price, string, string?][] = [['nightly', 'Price per night'], ['weekly', 'Price per week'], ['monthly', 'Price per month'], ['longStay', 'Long-stay price per month'], ['longFrom', 'Long stay, from how many nights'], ['cleaning', 'Cleaning fee']]
function PriceForm({ v, propertyId, unitId, sub, onClose }: { v: PartnerView; propertyId: string; unitId: string; sub?: Submission; onClose: () => void }) {
  const sent = useSent()
  const now = activePrice(v.prices, unitId, today())
  const [p, setP] = useState<Price>(sub?.proposed.price ?? now?.price ?? EMPTY_PRICE)
  const [from, setFrom] = useState(sub?.proposed.from ?? today())
  const [note, setNote] = useState(sub?.note ?? '')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const set = (k: keyof Price, value: string) => setP({ ...p, [k]: value })
  const season = (i: number, change: Partial<Price['seasons'][number]>) => setP({ ...p, seasons: p.seasons.map((s, n) => (n === i ? { ...s, ...change } : s)) })
  const save = (now: boolean) => {
    const e: Record<string, string> = {}
    for (const [k] of AMOUNTS) { const x = p[k] as string; if (x && (k === 'longFrom' ? !/^\d{1,3}$/.test(x) : !isAmount(x))) e[k] = k === 'longFrom' ? 'Enter a number of nights.' : 'Enter an amount in euros, such as 95 or 95,50.' }
    if (!p.nightly) e.nightly = 'Enter the price per night.'
    if (p.longStay && !p.longFrom) e.longFrom = 'Say from how many nights this price applies.'
    if (!from) e.from = 'Choose a date.'
    else if (now && from < today()) e.from = 'Choose today or a later date.'
    p.seasons.forEach((s, i) => { if (!s.name.trim() || !s.from || !s.to || s.to < s.from || !isAmount(s.nightly)) e[`s${i}`] = 'Give a name, a start, a later end and a price.' })
    setErrors(e)
    if (Object.keys(e).length) return requestAnimationFrame(() => document.querySelector<HTMLElement>('dialog [aria-invalid="true"]')?.focus())
    const clean: Price = { ...p, seasons: p.seasons.map((s) => ({ ...s, name: s.name.trim(), nightly: cleanAmount(s.nightly) })) }
    for (const k of ['nightly', 'weekly', 'monthly', 'longStay', 'cleaning'] as const) clean[k] = cleanAmount(p[k])
    if (sent(sendPrice({ id: sub?.id, propertyId, unitId, note: note.trim(), price: clean, from }, now), now)) onClose()
  }
  const place = v.properties.find((x) => x.id === propertyId)
  return (
    <Modal wide title={[propertyTitle(place), unitOf(place, unitId)?.name].filter(Boolean).join(', ')} onClose={onClose} footer={<><Btn onClick={onClose}>{tx('Cancel')}</Btn><Btn onClick={() => save(false)}>{tx('Save as draft')}</Btn><Btn tone="primary" onClick={() => save(true)}><Send className="size-4 rtl:-scale-x-100" strokeWidth={1.75} aria-hidden />{tx('Send to BHS')}</Btn></>}>
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <div className="space-y-6">
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{AMOUNTS.map(([k, label]) => <Input key={k} label={label} inputMode={k === 'longFrom' ? 'numeric' : 'decimal'} value={p[k] as string} maxLength={10} error={errors[k]} onValue={(x) => set(k, x)} hint={k === 'longFrom' ? undefined : 'In euros'} />)}</div>
          <section><h3 className="text-[1.05rem]">{tx('Seasonal prices')}</h3>
            {p.seasons.map((s, i) => <div key={i} className="mt-3 rounded-lg border border-line p-3"><div className="grid items-end gap-3 sm:grid-cols-[1.2fr_1fr_1fr_0.8fr_auto]"><Input label="Season" value={s.name} maxLength={40} onValue={(x) => season(i, { name: x })} /><Input label="From" type="date" value={s.from} onValue={(x) => season(i, { from: x })} /><Input label="To" type="date" value={s.to} min={s.from} onValue={(x) => season(i, { to: x })} /><Input label="Per night" inputMode="decimal" value={s.nightly} onValue={(x) => season(i, { nightly: x })} /><IconBtn label="Remove this season" className="text-error" onClick={() => setP({ ...p, seasons: p.seasons.filter((_, n) => n !== i) })}><Trash2 className="size-4" strokeWidth={1.75} /></IconBtn></div>{errors[`s${i}`] && <p role="alert" className="mt-2 text-sm text-error">{tx(errors[`s${i}`])}</p>}</div>)}
            <Btn className="mt-3" onClick={() => setP({ ...p, seasons: [...p.seasons, { name: '', from: '', to: '', nightly: '' }] })}><Plus className="size-4" strokeWidth={1.75} aria-hidden />{tx('Add a season')}</Btn>
          </section>
          <div className="grid gap-5 sm:grid-cols-2"><Area label="Additional charges" value={p.extras} maxLength={400} onValue={(x) => set('extras', x)} /><Area label="Applicable taxes" value={p.taxes} maxLength={400} onValue={(x) => set('taxes', x)} /><Area label="Cancellation conditions" value={p.cancellation} maxLength={400} onValue={(x) => set('cancellation', x)} /><Area label="Message for BHS (optional)" value={note} maxLength={800} onValue={setNote} /></div>
          <div className="sm:max-w-xs"><Input label="Effective date" type="date" min={today()} value={from} error={errors.from} onValue={setFrom} hint="If BHS approves later, the price starts on the day of the approval." /></div>
        </div>
        <aside className="rounded-lg bg-ivory p-4"><h3 className="mb-3 text-[1.05rem]">{tx('Approved now')}</h3>{now ? <><PriceView price={now.price} /><p className="mt-3 text-sm">{tx('Since {date}', { date: day(now.from) })}</p></> : <p className="text-[0.95rem]">{tx('No approved price')}</p>}<p className="mt-4 border-t border-line pt-3 text-sm">{tx('Commission, markup and payment terms are not part of this form. They are defined with BHS in your agreement.')}</p></aside>
      </div>
    </Modal>
  )
}

/* ---------- availability ---------- */
export function Calendar({ v }: Screen) {
  const [params, setParams] = useSearchParams()
  const list = usable(v)
  const revised = v.subs.find((s) => s.id === params.get('envoi') && s.kind === 'availability' && canRevise(s))
  const units = list.flatMap((p) => p.live!.units.map((u) => ({ p, u })))
  const [unitId, setUnitId] = useState(revised?.unitId ?? params.get('unite') ?? units[0]?.u.id ?? '')
  const place = units.find((x) => x.u.id === unitId) ?? units[0]
  if (!place) return <><Title title="Availability calendar" /><NoProperty /></>
  const { p, u } = place
  const mine = v.subs.filter((s) => s.kind === 'availability')
  return (
    <>
      <Title title="Availability calendar" lead="Only BHS can change the official calendar. You propose dates, BHS approves them, and the calendar then changes." />
      <Panel className="mb-5"><div className="grid gap-5 sm:grid-cols-2"><Choice label="Property" value={p.id} options={list.map((x) => [x.id, propertyTitle(x)] as const)} onValue={(id) => { setUnitId(list.find((x) => x.id === id)!.live!.units[0]?.id ?? ''); setParams({}, { replace: true }) }} /><Choice label="Room or apartment category" value={u.id} options={p.live!.units.map((x) => [x.id, x.name] as const)} onValue={(id) => { setUnitId(id); setParams({}, { replace: true }) }} /></div></Panel>
      <Editor key={`${u.id}-${revised?.id ?? ''}`} v={v} propertyId={p.id} unit={u} sub={revised?.unitId === u.id ? revised : undefined} onDone={() => setParams({}, { replace: true })} />
      <Panel title="Your availability updates" flush className="mt-5"><DataTable<Submission> size={8} rows={mine} empty="No availability update yet." columns={subColumns(v, { label: 'Dates', wrap: true, cell: (s) => { const r = s.proposed.ranges!; return <>{tx('{from} to {to}', { from: day(r.map((x) => x.from).sort()[0]), to: day(r.map((x) => x.to).sort().at(-1)) })}</> } })} /></Panel>
    </>
  )
}
function Editor({ v, propertyId, unit, sub, onDone }: { v: PartnerView; propertyId: string; unit: { id: string; name: string; count: string }; sub?: Submission; onDone: () => void }) {
  const { ask } = useUi()
  const sent = useSent()
  const done = useDone()
  const pending = v.subs.find((s) => s.kind === 'availability' && s.unitId === unit.id && s.status === 'pending')
  const draft = v.subs.find((s) => s.kind === 'availability' && s.unitId === unit.id && s.status === 'draft')
  const [work, setWork] = useState<Submission | undefined>(sub ?? draft)
  const [ranges, setRanges] = useState<Range[]>(work?.proposed.ranges ?? [])
  const [note, setNote] = useState(work?.note ?? '')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const many = Number(unit.count) > 1
  const [free, setFree] = useState(unit.count)
  const pick = (iso: string) => { if (!from || to || iso < from) { setFrom(iso); setTo('') } else setTo(iso) }
  const add = (n: number) => { setRanges([...ranges, { from, to: to || from, free: n }]); setFrom(''); setTo('') }
  const save = (now: boolean) => { if (sent(sendRanges({ id: work?.id, propertyId, unitId: unit.id, note: note.trim(), ranges }, now), now) && now) { setRanges([]); setNote(''); setWork(undefined); onDone() } else if (!now) onDone() }
  const cancel = async () => { if (await ask({ title: 'Cancel this update?', text: 'BHS stops the review. The approved availability does not change.', confirm: 'Cancel the update' })) done(cancelSub(pending!.id), 'Update cancelled.') }
  const drop = () => { if (work?.status === 'draft' && !done(dropSub(work.id), 'Draft deleted.')) return; setRanges([]); setNote(''); setWork(undefined); onDone() }
  const stays = v.requests.filter((r) => r.unitId === unit.id && r.booking?.status === 'confirmed')
  const clash = ranges.some((r) => r.free === 0 && stays.some((s) => r.from < s.checkOut && r.to >= s.checkIn))
  const badTotal = many && (!/^\d+$/.test(free) || Number(free) > Number(unit.count))
  return (
    <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_23rem]">
      <Panel><Availability calendar={v.calendar} unitId={unit.id} total={unit.count} ranges={pending ? pending.proposed.ranges : ranges} stays={stays} from={from} to={to} onPick={pending ? undefined : pick} /></Panel>
      {pending ? (
        <Panel title="Update waiting for BHS" action={<SubTag status="pending" />}>
          <Hint tone="wait">The approved availability remains the official version until BHS decides.</Hint>
          <ul className="mt-4 space-y-1.5 text-[0.95rem]">{pending.proposed.ranges!.map((r, i) => <li key={i} className="flex justify-between gap-3"><span>{r.from === r.to ? day(r.from) : tx('{from} to {to}', { from: day(r.from), to: day(r.to) })}</span><span className="font-semibold text-navy">{freeText(r.free, unit.count)}</span></li>)}</ul>
          <div className="mt-5 flex flex-wrap gap-2"><Go to={`envois/${pending.id}`} tone="primary">{tx('Compare and follow')}</Go><Btn onClick={cancel}>{tx('Cancel the update')}</Btn></div>
        </Panel>
      ) : (
        <Panel title={work && work.status !== 'draft' ? 'Correct your update' : 'Propose a change'}>
          {work && work.status !== 'draft' && work.steps.findLast((s) => s.bhs)?.text && <div className="mb-4"><Hint tone="wait" title="Answer from BHS"><p dir="auto">{work.steps.findLast((s) => s.bhs)!.text}</p></Hint></div>}
          <p className="text-[0.95rem]">{tx('1. Choose the first and the last day in the calendar.')}</p>
          <div className="mt-3 grid gap-4 min-[420px]:grid-cols-2"><Input label="First day" type="date" min={today()} value={from} onValue={(x) => { setFrom(x); if (to && to < x) setTo('') }} /><Input label="Last day" type="date" min={from || today()} value={to} onValue={setTo} /></div>
          <p className="mt-5 text-[0.95rem]">{tx('2. Say what is true for these days.')}</p>
          {many && <div className="mt-3"><Input label={tx('Units available, out of {n}', { n: unit.count })} inputMode="numeric" value={free} onValue={setFree} error={badTotal ? 'Enter a number up to the total.' : undefined} /></div>}
          <div className="mt-3 flex flex-wrap gap-2"><Btn disabled={!from || (many && (badTotal || !Number(free)))} onClick={() => add(many ? Number(free) : 1)}>{tx('Mark as available')}</Btn><Btn disabled={!from} onClick={() => add(0)}>{tx('Mark as unavailable')}</Btn></div>
          <h3 className="mt-6 text-[1.05rem]">{tx('Your proposal')}</h3>
          {ranges.length ? <ul className="mt-2 divide-y divide-line">{ranges.map((r, i) => <li key={i} className="flex items-center justify-between gap-2 py-1.5 text-[0.95rem]"><span>{r.from === r.to ? day(r.from) : tx('{from} to {to}', { from: day(r.from), to: day(r.to) })}<Sub>{freeText(r.free, unit.count)}</Sub></span><IconBtn label="Remove these dates" className="text-error" onClick={() => setRanges(ranges.filter((_, n) => n !== i))}><Trash2 className="size-4" strokeWidth={1.75} /></IconBtn></li>)}</ul> : <p className="mt-1 text-[0.95rem] text-muted">{tx('No dates yet.')}</p>}
          {clash && <div className="mt-3"><Hint tone="bad">BHS has confirmed a stay on some of these dates. Write to BHS first: the booking stays confirmed.</Hint></div>}
          {ranges.length > 0 && <div className="mt-4"><Area label="Message for BHS (optional)" value={note} maxLength={800} onValue={setNote} /></div>}
          <div className="mt-4 flex flex-wrap gap-2"><Btn tone="primary" disabled={!ranges.length} onClick={() => save(true)}><Send className="size-4 rtl:-scale-x-100" strokeWidth={1.75} aria-hidden />{tx('Send to BHS')}</Btn><Btn disabled={!ranges.length || (!!work && work.status !== 'draft')} onClick={() => save(false)}>{tx('Save as draft')}</Btn>{(ranges.length > 0 || work) && <Btn tone="quiet" onClick={drop}>{tx('Start over')}</Btn>}</div>
        </Panel>
      )}
    </div>
  )
}

/* ---------- one submission, its comparison and its history ---------- */
export function SubmissionPage({ v }: Screen) {
  const { id } = useParams()
  const navigate = useNavigate()
  const { ask } = useUi()
  const done = useDone()
  const s = v.subs.find((x) => x.id === id)
  if (!s) return <Navigate to={P} replace />
  if (s.kind === 'property' || s.kind === 'change') return <Navigate to={`${P}/proprietes/${s.propertyId}`} replace />
  const offer = s.kind === 'price' || s.kind === 'availability'
  const { name, unit } = placeOf(v, s)
  const title = offer ? [name, unit].filter(Boolean).join(', ') : s.kind === 'document' ? (v.docs.find((d) => d.id === s.proposed.docId)?.file.name ?? '') : 'Your registration'
  const back: [string, string] = s.kind === 'price' ? ['tarifs', 'Pricing'] : s.kind === 'availability' ? ['disponibilites', 'Availability calendar'] : s.kind === 'document' ? ['documents', 'Documents & agreements'] : ['', 'Dashboard']
  const last = s.steps.findLast((x) => x.bhs)
  const cancel = async () => { if (await ask({ title: 'Cancel this submission?', text: 'BHS stops the review. What is approved does not change.', confirm: 'Cancel the submission' })) done(cancelSub(s.id), 'Submission cancelled.') }
  return (
    <>
      <Title title={title} back={back} lead={<span className="flex flex-wrap items-center gap-3"><SubTag status={s.status} /><span>{tx(SUB_KIND_NAMES[s.kind])}{tx(', ')}{s.id}</span></span>} action={<>
        {offer && canRevise(s) && <Btn tone="primary" onClick={() => navigate(`${P}/${s.kind === 'price' ? 'tarifs' : 'disponibilites'}?envoi=${s.id}`)}>{tx(s.status === 'draft' ? 'Continue' : 'Correct and send again')}</Btn>}
        {offer && s.status === 'pending' && <Btn onClick={cancel}>{tx('Cancel the update')}</Btn>}
        <Discuss v={v} context={{ topic: s.kind === 'price' ? 'price' : s.kind === 'availability' ? 'availability' : s.kind === 'document' ? 'documents' : 'registration', title: tx(title), propertyId: s.propertyId, subId: s.id }} />
      </>} />
      <div className="mb-5 grid gap-3">
        {s.status === 'pending' && offer && <Hint tone="wait" title="Waiting for BHS.">{s.kind === 'price' ? 'The approved price stays in force until BHS decides.' : 'The approved availability remains the official version until BHS decides.'}</Hint>}
        {(s.status === 'changes' || s.status === 'rejected') && last?.text && <Hint tone={s.status === 'changes' ? 'wait' : 'bad'} title={s.status === 'changes' ? 'BHS asks for changes' : 'Rejected by BHS'}><p dir="auto">{last.text}</p></Hint>}
        {s.kind === 'price' && s.status === 'approved' && <Hint tone="good">{tx('Approved. Effective from {date}.', { date: day(v.prices.find((x) => x.subId === s.id)?.from ?? s.proposed.from) })}</Hint>}
      </div>
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <Panel title={offer ? 'Approved and proposed' : 'What you sent'} flush><Compare sub={s} d={recordsOf(v)} />{s.note && <p className="border-t border-line px-5 py-3 text-[0.95rem]"><span className="text-muted">{tx('Your message')}{tx(': ')}</span><span dir="auto">{s.note}</span></p>}</Panel>
        <Panel title="Review history" flush>{s.steps.length ? <Steps steps={s.steps} /> : <Empty>Not sent yet.</Empty>}</Panel>
      </div>
    </>
  )
}
