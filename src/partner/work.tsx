import { useEffect, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { ArrowLeft, Pencil, Plus } from 'lucide-react'
import { count, tx } from '../admin/i18n'
import { Area, Btn, Chips, Choice, Empty, Input, Panel, SearchBox, time, useUi } from '../admin/ui'
import { changePassword } from '../partners/portal'
import { canHash } from '../clients/logins'
import { DataTable, Sub, useForm } from '../clients/parts'
import { day, today } from '../clients/schema'
import { SITE, telHref } from '../config/site'
import { AGREEMENT_NAMES, ANSWER_NAMES, ANSWERS, ASK_NAMES, DOC_KIND_NAMES, DOC_KINDS, TERM_NAMES, TERMS, TOPIC_NAMES, TYPE_NAMES, type AnswerKind, type Doc, type DocKind, type Notice, type StayRequest } from '../partners/model'
import { Chat, FileButton, FileLink, Hint, History, noticeText, PartnerTag, RequestTag, SIMULATED, Steps, SubTag } from '../partners/parts'
import { addDoc, answer, emailTaken, enter, readNotices, readTalk, reply, saveProfile, sendAgain, unreadIn, type PartnerView } from '../partners/portal'
import { cleanAmount, isAmount } from '../partners/rules'
import { contactFields, fieldsOf, IDENTITY, rawValue } from '../partners/schema'
import { propertyTitle, unitOf } from '../partners/store'
import { PasswordInput, useNewPassword } from '../portal/Entry'
import { NO_HASH } from './Entry'
import { Dashboard } from './Home'
import { Discuss, Go, NewTalk, P, REFUSED, Title, useDone, type Screen } from './kit'
import { usable } from './properties'

type Req = PartnerView['requests'][number]
const placeName = (v: PartnerView, r: Req) => propertyTitle(v.properties.find((p) => p.id === r.propertyId))
const unitName = (v: PartnerView, r: Req) => unitOf(v.properties.find((p) => p.id === r.propertyId), r.unitId)?.name ?? ''
const about = (v: PartnerView) => (a: { propertyId?: string }) => propertyTitle(v.properties.find((p) => p.id === a.propertyId))
export const upcoming = (v: PartnerView) => v.requests.filter((r) => r.booking?.status === 'confirmed' && r.checkOut >= today()).sort((a, b) => a.checkIn.localeCompare(b.checkIn))

/* ---------- dashboard ---------- */
export const Home = ({ v }: Screen) => (v.me.status === 'approved' ? <Dashboard v={v} /> : <Waiting v={v} />)
/** Before the approval: the state of the registration, and what helps it forward. */
function Waiting({ v }: Screen) {
  const s = v.subs.find((x) => x.kind === 'registration')
  const [open, setOpen] = useState(false)
  const { status, reason } = v.me
  return (
    <>
      <Title title="Your registration" lead={<span className="flex flex-wrap items-center gap-3"><bdi className="font-semibold text-navy">{v.name}</bdi><PartnerTag status={status} /></span>} />
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="grid gap-5">
          {status === 'pending' && <Hint tone="wait" title="BHS is reviewing your registration.">You can add properties once it is approved. In the meantime you can send documents and write to BHS.</Hint>}
          {status === 'info' && <Hint tone="wait" title="BHS needs more information"><p dir="auto">{reason}</p><div className="mt-3 flex flex-wrap gap-2"><Btn tone="primary" onClick={() => setOpen(true)}>{tx('Correct and send again')}</Btn><Go to="documents">{tx('Add a document')}</Go></div></Hint>}
          {status === 'rejected' && <Hint tone="bad" title="BHS rejected your registration"><p dir="auto">{reason}</p></Hint>}
          {open && status === 'info' ? <Correct v={v} onClose={() => setOpen(false)} /> : <Panel title="What you sent"><Details v={v} /></Panel>}
        </div>
        <div className="grid gap-5">
          <Panel title="What happens next"><ol className="space-y-2.5 text-[0.95rem]">{[['Registration sent', true], ['Review by BHS', status === 'rejected'], ['Access to properties, prices and calendar', false]].map(([t, ok], i) => <li key={i} className="flex items-center gap-3">{ok ? <span className="grid size-6 place-items-center rounded-full bg-navy text-xs text-ivory" aria-hidden>✓</span> : <span className="grid size-6 place-items-center rounded-full border border-champagne text-xs text-navy" aria-hidden>{i + 1}</span>}{tx(t as string)}</li>)}</ol><div className="mt-5 flex flex-wrap gap-2"><Discuss v={v} label="Write to BHS" context={{ topic: 'registration', title: tx('My registration'), subId: s?.id }} /></div></Panel>
          <Panel title="Verification documents" action={<Go to="documents" tone="quiet">{tx('Add a document')}</Go>}>{v.docs.length ? <ul className="space-y-2">{v.docs.map((d) => <li key={d.id} className="flex flex-wrap items-center gap-2"><FileLink f={d.file} /><DocState v={v} d={d} /></li>)}</ul> : <p className="text-[0.95rem]">{tx('No document yet. Documents help BHS to verify your registration.')}</p>}</Panel>
          {s && <Panel title="Review history" flush><Steps steps={s.steps} /></Panel>}
        </div>
      </div>
    </>
  )
}
function Correct({ v, onClose }: Screen & { onClose: () => void }) {
  const done = useDone()
  const form = useForm(fieldsOf(v.me.type), v.me.fields)
  const [note, setNote] = useState('')
  const save = (e: React.FormEvent) => { e.preventDefault(); const x = form.validate(emailTaken(form.values.email, v.me.id) ? { email: 'An account already uses this address. Sign in, or use another one.' } : {}); if (x && done(sendAgain(x, note.trim()), 'Sent to BHS.')) onClose() }
  return <Panel title="Correct your registration"><form noValidate onSubmit={save} className="grid gap-5"><div className="grid gap-5 sm:grid-cols-2">{form.inputs}</div><Area label="Message for BHS (optional)" value={note} maxLength={800} onValue={setNote} /><div className="flex flex-wrap gap-2"><Btn type="submit" tone="primary">{tx('Send again')}</Btn><Btn onClick={onClose}>{tx('Cancel')}</Btn></div></form></Panel>
}
function Details({ v, only }: Screen & { only?: 'identity' }) {
  return <dl className="grid gap-x-8 gap-y-3.5 text-[0.95rem] sm:grid-cols-2">{(only ? IDENTITY : { [v.me.type]: fieldsOf(v.me.type) } as typeof IDENTITY)[v.me.type].map((f) => { const x = rawValue(f, v.me.fields[f.key]); return <div key={f.key} className="min-w-0"><dt className="text-sm text-muted">{tx(f.label)}</dt><dd className="break-words text-navy">{x.length ? <bdi>{Array.isArray(x) ? x.map((y) => tx(y)).join(', ') : x}</bdi> : <span className="text-muted">{tx('Not given')}</span>}</dd></div> })}</dl>
}

/* ---------- requests and bookings ---------- */
export function Requests({ v }: Screen) {
  const [status, setStatus] = useState<StayRequest['status'] | ''>('')
  const shown = v.requests.filter((r) => !status || r.status === status)
  const n = (s: StayRequest['status']) => v.requests.filter((r) => r.status === s).length
  return (
    <>
      <Title title="Enquiries & booking requests" lead="BHS asks you whether a stay is possible. An enquiry is not a booking: only the written confirmation of BHS makes it one." />
      <Panel flush>
        {v.requests.length > 0 && <div className="px-5 pb-3 pt-1"><Chips label="Status" value={status} onChange={setStatus} options={[['', 'All', v.requests.length], ['asked', 'To answer', n('asked')], ['answered', 'Answered', n('answered')], ['booked', 'Confirmed', n('booked')], ['closed', 'Closed', n('closed')]]} /></div>}
        <DataTable<Req> rows={shown} size={10} empty={v.requests.length ? 'No request matches.' : 'No request yet. BHS writes to you here when a stay suits your accommodation.'} columns={columns(v)} />
      </Panel>
    </>
  )
}
const columns = (v: PartnerView, booked?: boolean) => [
  { label: 'Reference', sort: (r: Req) => r.id, cell: (r: Req) => <Link to={`${P}/demandes/${r.id}`} className="font-semibold tabular-nums text-navy underline decoration-champagne decoration-2 underline-offset-4 hover:decoration-navy">{booked ? r.booking!.id : r.id}</Link> },
  { label: 'Accommodation', wrap: true, sort: (r: Req) => placeName(v, r), cell: (r: Req) => <><bdi className="text-navy">{placeName(v, r)}</bdi><Sub><bdi>{unitName(v, r)}</bdi></Sub></> },
  { label: 'Dates', sort: (r: Req) => r.checkIn, cell: (r: Req) => <>{day(r.checkIn)}<Sub>{tx('to {date}', { date: day(r.checkOut) })}</Sub></> },
  { label: 'Occupancy', sort: (r: Req) => r.guests, cell: (r: Req) => <>{count('guest', r.guests)}<Sub>{count('unit', r.units)}</Sub></> },
  { label: 'Status', sort: (r: Req) => r.status, cell: (r: Req) => <RequestTag r={r} /> },
]
export function Bookings({ v }: Screen) {
  const booked = v.requests.filter((r) => r.booking)
  const [past, setPast] = useState<'next' | 'past'>('next')
  const shown = booked.filter((r) => (r.checkOut >= today()) === (past === 'next'))
  return (
    <>
      <Title title="Confirmed bookings" lead="Stays that BHS has confirmed in writing to its client. BHS stays the only contact of the client." />
      <Panel flush><div className="px-5 pb-3 pt-1"><Chips label="Period" value={past} onChange={setPast} options={[['next', 'Upcoming'], ['past', 'Past']]} /></div><DataTable<Req> rows={shown} size={10} initial={{ by: 'Dates', down: past === 'past' }} empty="No confirmed booking in this list." columns={columns(v, true)} /></Panel>
    </>
  )
}
const Fact = ({ label, children }: { label: string; children: React.ReactNode }) => <div><dt className="text-sm text-muted">{tx(label)}</dt><dd className="text-navy">{children || <span className="text-muted">{tx('Nothing special')}</span>}</dd></div>
export function RequestPage({ v }: Screen) {
  const { id } = useParams()
  const r = v.requests.find((x) => x.id === id)
  if (!r) return <Navigate to={`${P}/demandes`} replace />
  return (
    <>
      <Title title={r.booking?.id ?? r.id} back={r.booking ? ['reservations', 'Confirmed bookings'] : ['demandes', 'Enquiries & booking requests']} lead={<span className="flex flex-wrap items-center gap-3"><RequestTag r={r} /><span>{tx('Asked by BHS on {date}', { date: time(r.at) })}</span></span>} action={<Discuss v={v} context={{ topic: 'booking', title: `${r.id}${tx(', ')}${placeName(v, r)}`, propertyId: r.propertyId, requestId: r.id }} />} />
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <Panel title={r.booking ? 'The stay' : 'What BHS asks'}>
          <dl className="grid gap-x-8 gap-y-3.5 text-[0.95rem] sm:grid-cols-2">
            <Fact label="Property"><bdi>{placeName(v, r)}</bdi></Fact><Fact label="Category"><bdi>{unitName(v, r)}</bdi></Fact>
            <Fact label="Arrival">{day(r.checkIn)}</Fact><Fact label="Departure">{day(r.checkOut)}</Fact>
            <Fact label="Occupancy">{count('guest', r.guests)}</Fact><Fact label="Units">{count('unit', r.units)}</Fact>
            {r.booking && <Fact label="Expected arrival time">{r.booking.arrival}</Fact>}
            <Fact label="Arrival requirements"><span dir="auto">{r.needs}</span></Fact>
          </dl>
          {!r.booking && <p className="mt-4 border-t border-line pt-4 text-[0.95rem]">{tx('Please confirm:')} <strong className="font-semibold text-navy">{r.asks.map((a) => tx(ASK_NAMES[a])).join(tx(', '))}</strong></p>}
          {r.text && <p dir="auto" className="mt-3 text-[0.95rem]">{r.text}</p>}
          <p className="mt-4 text-sm text-muted">{tx('BHS does not share the name or the contact details of its clients.')}</p>
        </Panel>
        <div className="grid gap-5">
          {r.booking?.status === 'confirmed' && <Hint tone="good" title="Booking confirmed by BHS">{tx('BHS sent its written confirmation on {date}.', { date: day(r.booking.at) })}</Hint>}
          {r.booking?.status === 'cancelled' && <Hint tone="bad" title="Booking cancelled by BHS">Write to BHS if you have a question.</Hint>}
          {r.status === 'closed' && <Hint>BHS closed this request. No answer is needed.</Hint>}
          {(r.status === 'asked' || r.status === 'answered') && <AnswerForm key={r.answers.length} v={v} r={r} />}
          {r.answers.length > 0 && <Panel title="Your answers" flush><ol className="divide-y divide-line">{[...r.answers].reverse().map((a, i) => <li key={i} className="px-5 py-3 text-[0.95rem]"><p className="flex flex-wrap justify-between gap-x-4"><span className="font-semibold text-navy">{tx(ANSWER_NAMES[a.kind])}</span><span className="text-sm text-muted">{time(a.at)}</span></p>{a.unitId && <p><bdi>{propertyTitle(v.properties.find((p) => p.id === a.propertyId))}</bdi>{tx(', ')}<bdi>{unitOf(v.properties.find((p) => p.id === a.propertyId), a.unitId)?.name}</bdi></p>}{a.price && <p>{tx('Price per night')}{tx(': ')}<bdi>€ {a.price}</bdi></p>}{a.text && <p dir="auto">{a.text}</p>}</li>)}</ol></Panel>}
        </div>
      </div>
    </>
  )
}
const EXPLAIN: Record<AnswerKind, string> = { available: 'The stay is possible as asked.', unavailable: 'You cannot host this stay.', alternative: 'Another of your approved categories suits the stay.', info: 'BHS has to tell you something first.' }
function AnswerForm({ v, r }: Screen & { r: Req }) {
  const done = useDone()
  const [kind, setKind] = useState<AnswerKind | ''>('')
  const [price, setPrice] = useState('')
  const [text, setText] = useState('')
  const others = usable(v).flatMap((p) => p.live!.units.filter((u) => u.id !== r.unitId).map((u) => [`${p.id}/${u.id}`, `${propertyTitle(p)}${tx(', ')}${u.name}`] as const))
  const [other, setOther] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const send = () => {
    const e: Record<string, string> = {}
    if (!kind) return setErrors({ kind: 'Choose an answer.' })
    if (price && !isAmount(price)) e.price = 'Enter an amount in euros, such as 95 or 95,50.'
    if (kind === 'alternative' && !other) e.other = 'Choose the category you propose.'
    if (kind === 'info' && !text.trim()) e.text = 'Write what you need to know.'
    setErrors(e)
    if (Object.keys(e).length) return
    const [propertyId, unitId] = kind === 'alternative' ? other.split('/') : []
    done(answer(r.id, { kind, text: text.trim(), price: kind === 'available' || kind === 'alternative' ? cleanAmount(price) : '', propertyId, unitId }), 'Answer sent to BHS.')
  }
  return (
    <Panel title={r.answers.length ? 'Change your answer' : 'Your answer'}>
      <fieldset><legend className="sr-only">{tx('Your answer')}</legend><div className="grid gap-2 sm:grid-cols-2">{ANSWERS.map((k) => <label key={k} className={`flex cursor-pointer items-start gap-3 rounded-lg border px-3.5 py-2.5 transition-colors ${kind === k ? 'border-navy bg-champagne-soft/50' : 'border-edge hover:border-navy'}`}><input type="radio" name="answer" className="mt-1.5 size-4 accent-navy" checked={kind === k} onChange={() => setKind(k)} /><span className="leading-snug"><span className="block font-semibold text-navy">{tx(ANSWER_NAMES[k])}</span><span className="text-sm">{tx(EXPLAIN[k])}</span></span></label>)}</div></fieldset>
      {errors.kind && <p role="alert" className="mt-2 text-sm text-error">{tx(errors.kind)}</p>}
      {kind && <div className="mt-5 grid gap-5">
        {kind === 'alternative' && (others.length ? <Choice label="Category you propose" value={other} options={[['', 'Choose'], ...others]} error={errors.other} onValue={setOther} /> : <Hint tone="wait">You have no other approved category. Choose another answer.</Hint>)}
        {(kind === 'available' || kind === 'alternative') && <Input label="Applicable price per night in euros (optional)" inputMode="decimal" value={price} error={errors.price} onValue={setPrice} hint="It does not change your approved price." />}
        <Area label={kind === 'info' ? 'What do you need to know?' : 'Conditions or remarks (optional)'} value={text} maxLength={1000} error={errors.text} onValue={setText} />
      </div>}
      <Btn tone="primary" className="mt-5" onClick={send}>{tx('Send my answer')}</Btn>
    </Panel>
  )
}

/* ---------- messages ---------- */
export function Messages({ v }: Screen) {
  const { id } = useParams()
  const [q, setQ] = useState('')
  const [state, setState] = useState<'open' | 'resolved'>(() => v.talks.find((t) => t.id === id)?.status ?? 'open')
  const [fresh, setFresh] = useState(false)
  const words = q.trim().toLowerCase()
  const list = v.talks.filter((t) => t.status === state && (!words || `${t.title} ${t.messages.map((m) => m.text).join(' ')}`.toLowerCase().includes(words))).sort((a, b) => b.messages.at(-1)!.at.localeCompare(a.messages.at(-1)!.at))
  const t = v.talks.find((x) => x.id === id)
  const n = t ? unreadIn(t) : 0
  useEffect(() => { if (id && n) readTalk(id) }, [id, n])
  // The list follows the conversation that is open
  const now = t?.status
  useEffect(() => { if (now) setState(now) }, [id, now])
  if (id && !t) return <Navigate to={`${P}/messages`} replace />
  const link = t && (t.requestId ? [`demandes/${t.requestId}`, t.requestId] : t.subId ? [v.subs.find((s) => s.id === t.subId)?.kind === 'registration' ? '' : `envois/${t.subId}`, t.subId] : t.propertyId ? [`proprietes/${t.propertyId}`, about(v)(t)] : undefined)
  return (
    <>
      <div className={t ? 'max-lg:hidden' : ''}><Title title="Messages" lead="Your conversations with the BHS team." action={<Btn tone="primary" onClick={() => setFresh(true)}><Plus className="size-4" strokeWidth={1.75} aria-hidden />{tx('Write to BHS')}</Btn>} /></div>
      <div className="overflow-clip rounded-xl border border-line bg-white lg:grid lg:h-[min(44rem,calc(100dvh-14rem))] lg:min-h-[30rem] lg:grid-cols-[21rem_minmax(0,1fr)]">
        <div className={`flex min-h-0 flex-col border-line lg:border-e ${t ? 'max-lg:hidden' : ''}`}>
          <div className="space-y-2 border-b border-line p-3"><SearchBox label="Search messages" value={q} onValue={setQ} /><Chips label="Status" value={state} onChange={setState} options={[['open', 'Open', v.talks.filter((x) => x.status === 'open').length], ['resolved', 'Resolved', v.talks.filter((x) => x.status === 'resolved').length]]} /></div>
          {list.length ? <ul className="min-h-0 flex-1 overflow-y-auto">{list.map((x) => { const last = x.messages.at(-1)!; const u = unreadIn(x); return <li key={x.id}><Link to={`${P}/messages/${x.id}`} aria-current={x.id === id || undefined} className={`block border-b border-line px-4 py-3 focus-visible:-outline-offset-2 ${x.id === id ? 'bg-champagne-soft' : 'hover:bg-ivory'}`}><span className="flex items-center justify-between gap-3"><span className={`truncate text-navy ${u ? 'font-bold' : 'font-semibold'}`}><bdi>{x.title}</bdi></span>{u > 0 && <span className="grid min-w-5 place-items-center rounded-full bg-gold px-1.5 text-xs font-semibold leading-5 text-white"><span className="sr-only">{tx('Unread')}{tx(': ')}</span>{u}</span>}</span><span className="block truncate text-sm"><bdi>{last.text || last.files[0]?.name}</bdi></span><span className="text-sm text-muted">{tx(TOPIC_NAMES[x.topic])}, {time(last.at)}</span></Link></li> })}</ul> : <Empty>{v.talks.length ? 'No conversation matches.' : 'No conversation yet. Write to BHS about anything that concerns your partnership.'}</Empty>}
        </div>
        {t ? <div className="flex min-h-0 flex-col max-lg:h-[calc(100dvh-13.5rem)] max-lg:min-h-[24rem]"><header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-line px-4 py-3"><div className="min-w-0"><Link to={`${P}/messages`} className="-mt-1 inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-navy hover:underline lg:hidden"><ArrowLeft className="size-4 rtl:-scale-x-100" strokeWidth={1.75} aria-hidden />{tx('All conversations')}</Link><h2 className="text-[1.15rem]"><bdi>{t.title}</bdi></h2><p className="text-sm text-muted">{tx(TOPIC_NAMES[t.topic])}{tx(', ')}{tx(t.status === 'open' ? 'open' : 'resolved')}</p></div>{link && <Go to={link[0]}>{tx('Open: {name}', { name: link[1] })}</Go>}</header><Chat key={t.id} side="partner" messages={t.messages} otherRead={t.readBhs} closed={t.status === 'resolved'} onSend={(text, files) => reply(t.id, text, files)} /></div> : <div className="hidden place-items-center p-8 text-center lg:grid"><p className="text-muted">{tx('Choose a conversation.')}</p></div>}
      </div>
      <p className="mt-3 text-sm text-muted">{tx(SIMULATED)}</p>
      {fresh && <NewTalk onClose={() => setFresh(false)} />}
    </>
  )
}

/* ---------- documents, agreements ---------- */
const DocState = ({ v, d }: Screen & { d: Doc }) => { const s = v.subs.find((x) => x.id === d.subId); return s ? <SubTag status={s.status} /> : null }
export function Documents({ v }: Screen) {
  const done = useDone()
  const [kind, setKind] = useState<DocKind>('ownership')
  return (
    <>
      <Title title="Documents & agreements" lead="Only you and the authorised BHS team see these files." />
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_24rem]">
        <Panel title="Your documents" flush><DataTable<Doc> rows={v.docs} size={10} empty="No document yet." columns={[
          { label: 'File', wrap: true, cell: (d) => <FileLink f={d.file} /> }, { label: 'Type', wrap: true, sort: (d) => d.kind, cell: (d) => tx(DOC_KIND_NAMES[d.kind]) }, { label: 'Added', sort: (d) => d.at, cell: (d) => day(d.at) },
          { label: 'Status', cell: (d) => <Link to={`${P}/envois/${d.subId}`} className="inline-block"><DocState v={v} d={d} /></Link> }, { label: 'Answer from BHS', wrap: true, cell: (d) => <span dir="auto" className="text-sm">{v.subs.find((s) => s.id === d.subId)?.steps.findLast((s) => s.bhs)?.text || '–'}</span> },
        ]} /></Panel>
        <Panel title="Send a document"><div className="space-y-4"><Choice label="Type of document" value={kind} options={DOC_KINDS.map((k) => [k, DOC_KIND_NAMES[k]] as const)} onValue={(k) => setKind(k as DocKind)} /><FileButton label="Choose a file" tone="primary" onDone={(f) => done(f.every((x) => addDoc(kind, x)), 'Document sent to BHS.')} /><p className="text-sm">{tx('PDF up to 400 KB, or an image. Do not send identity documents or bank details here.')}</p></div></Panel>
        <Panel title="Agreements" className="xl:col-span-2" note="BHS defines the commercial terms with each partner.">{v.agreements.length ? <ul className="space-y-6">{v.agreements.map((a) => <li key={a.id}><p className="flex flex-wrap items-center gap-x-3 gap-y-1"><span className="font-semibold text-navy"><bdi>{a.title}</bdi></span><span className="text-sm text-muted">{tx(AGREEMENT_NAMES[a.status])}{a.from && `, ${tx('from {date}', { date: day(a.from) })}`}{a.to && `, ${tx('to {date}', { date: day(a.to) })}`}</span></p><dl className="mt-3 grid gap-x-8 gap-y-3 text-[0.95rem] sm:grid-cols-2 xl:grid-cols-3">{TERMS.map((t) => <div key={t}><dt className="text-sm text-muted">{tx(TERM_NAMES[t])}</dt><dd dir="auto" className="whitespace-pre-line text-navy">{a.terms[t] || <span className="text-muted">{tx('To be defined by BHS')}</span>}</dd></div>)}</dl>{a.file && <div className="mt-3"><FileLink f={a.file} /></div>}</li>)}</ul> : <p className="text-[0.95rem]">{tx('BHS has not shared an agreement yet.')}</p>}</Panel>
      </div>
    </>
  )
}

/* ---------- notifications ---------- */
export const noticeTo = (n: Notice) => (n.type === 'message' ? `messages/${n.ref}` : n.ref.startsWith('REQ') ? `demandes/${n.ref}` : n.ref.startsWith('AG') ? 'documents' : n.ref.startsWith('PRO') ? `proprietes/${n.ref}` : n.kind === 'registration' || n.ref.startsWith('PAR') ? '' : `envois/${n.ref}`)
export function NoticeRows({ v, list, onOpen }: Screen & { list: Notice[]; onOpen?: () => void }) {
  return <ul>{list.map((n) => { const fresh = !n.readBy.includes(v.me.id); return <li key={n.id}><Link to={`${P}/${noticeTo(n)}`} onClick={() => { readNotices([n.id]); onOpen?.() }} className="flex gap-3 border-t border-line px-5 py-3 hover:bg-champagne-soft/40 focus-visible:-outline-offset-2"><span className={`mt-2 size-2 shrink-0 rounded-full ${fresh ? 'bg-gold' : 'bg-line'}`} aria-hidden /><span className="min-w-0 leading-snug"><span className={`block text-navy ${fresh ? 'font-semibold' : ''}`}>{noticeText(n)}{fresh && <span className="sr-only">{tx(', unread')}</span>}</span><span className="block truncate text-sm"><bdi>{n.about}</bdi></span><span className="text-sm text-muted">{time(n.at)}</span></span></Link></li> })}</ul>
}
export function Notices({ v }: Screen) {
  const [only, setOnly] = useState<'all' | 'new'>('all')
  const fresh = v.notices.filter((n) => !n.readBy.includes(v.me.id))
  const list = only === 'new' ? fresh : v.notices
  return (
    <>
      <Title title="Notifications" action={<Btn disabled={!fresh.length} onClick={() => readNotices(fresh.map((n) => n.id))}>{tx('Mark all as read')}</Btn>} />
      <Panel flush><div className="px-5 pb-3 pt-1"><Chips label="Show" value={only} onChange={setOnly} options={[['all', 'All', v.notices.length], ['new', 'Unread', fresh.length]]} /></div>{list.length ? <NoticeRows v={v} list={list} /> : <Empty>{only === 'new' ? 'Everything is read.' : 'No notification yet.'}</Empty>}</Panel>
    </>
  )
}

/* ---------- profile and settings ---------- */
export function Profile({ v }: Screen) {
  const [open, setOpen] = useState(false)
  const done = useDone()
  const form = useForm(contactFields(v.me.type), v.me.fields)
  const save = (e: React.FormEvent) => { e.preventDefault(); const x = form.validate(emailTaken(form.values.email, v.me.id) ? { email: 'An account already uses this address. Sign in, or use another one.' } : {}); if (x && done(saveProfile(x), 'Profile saved.')) setOpen(false) }
  const fields = contactFields(v.me.type)
  return (
    <>
      <Title title={v.me.type === 'company' ? 'Company profile' : 'Personal profile'} lead={<span className="flex flex-wrap items-center gap-3"><bdi className="font-semibold text-navy">{v.name}</bdi><span>{tx(TYPE_NAMES[v.me.type])}, {v.me.id}</span><PartnerTag status={v.me.status} /></span>} />
      <div className="grid items-start gap-5 xl:grid-cols-2">
        <Panel title={v.me.type === 'company' ? 'Company' : 'Legal details'} note="Verified by BHS during the registration. Write to BHS to have them corrected."><Details v={v} only="identity" /><div className="mt-5"><Discuss v={v} label="Ask for a correction" context={{ topic: 'registration', title: tx('Correction of my details'), subId: v.subs.find((s) => s.kind === 'registration')?.id }} /></div></Panel>
        <Panel title="Contact details" action={!open && <Btn onClick={() => { form.setValues(v.me.fields); setOpen(true) }}><Pencil className="size-4" strokeWidth={1.75} aria-hidden />{tx('Edit')}</Btn>}>
          {open ? <form noValidate onSubmit={save}><div className="grid gap-5 sm:grid-cols-2">{form.inputs}</div><div className="mt-5 flex gap-2"><Btn type="submit" tone="primary">{tx('Save')}</Btn><Btn onClick={() => setOpen(false)}>{tx('Cancel')}</Btn></div></form>
            : <dl className="grid gap-x-8 gap-y-3.5 text-[0.95rem] sm:grid-cols-2">{fields.map((f) => { const x = rawValue(f, v.me.fields[f.key]); return <div key={f.key} className="min-w-0"><dt className="text-sm text-muted">{tx(f.label)}</dt><dd className="break-words text-navy"><bdi>{Array.isArray(x) ? x.map((y) => tx(y)).join(', ') : x || '–'}</bdi></dd></div> })}</dl>}
        </Panel>
      </div>
    </>
  )
}
export function AccountSettings({ v }: Screen) {
  const { toast } = useUi()
  const [old, setOld] = useState('')
  const [error, setError] = useState<string>()
  const [busy, setBusy] = useState(false)
  const secret = useNewPassword()
  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    secret.show()
    setError(old ? undefined : 'Enter your present password.')
    if (!old || Object.keys(secret.errors).length) return
    if (!canHash()) return toast(NO_HASH, true)
    setBusy(true)
    const r = await changePassword(old, secret.password)
    setBusy(false)
    if (r === 'wrong') return setError('This password is wrong.')
    toast(r === 'ok' ? 'Password changed.' : REFUSED, r !== 'ok')
    if (r === 'ok') { setOld(''); secret.clear() }
  }
  return (
    <>
      <Title title="Account settings" lead="The language button at the top of the page changes the language of this portal." />
      <div className="grid items-start gap-5 xl:grid-cols-2">
        <Panel title="Password">{v.me.own ? <form noValidate onSubmit={(e) => void save(e)} className="grid gap-5"><PasswordInput label="Present password" value={old} onValue={setOld} error={error} />{secret.inputs}<Btn type="submit" tone="primary" disabled={busy} className="w-fit">{tx('Change the password')}</Btn></form> : <p className="text-[0.95rem]">{tx('This sample account has no password. Create your own account to try this page.')}</p>}</Panel>
        <div className="grid gap-5">
          <Panel title="Your account"><p className="text-[0.95rem]">{tx('You sign in with')} <bdi className="font-semibold text-navy">{v.me.fields.email}</bdi></p><p className="mt-2 text-[0.95rem]">{tx('To close your account, write to BHS. Your history is kept.')} <a className="link whitespace-nowrap" href={telHref(SITE.officePhone)}><bdi dir="ltr">{SITE.officePhone}</bdi></a></p><Btn className="mt-4" onClick={() => enter(null)}>{tx('Sign out')}</Btn></Panel>
          <Panel title="Account activity" note="This history cannot be changed or deleted." flush><History rows={v.audit} about={about(v)} /></Panel>
        </div>
      </div>
    </>
  )
}
