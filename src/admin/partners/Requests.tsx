import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { DataTable, Facts, Sub } from '../../clients/parts'
import { day, today } from '../../clients/schema'
import { canSeeClients } from '../../clients/access'
import { can } from '../core'
import { count, tx } from '../i18n'
import { Area, Btn, Chips, Choice, Input, Modal, Page, Panel, SearchBox, Tick, time, useUi } from '../ui'
import { askPartner, canConfirm, cancelBooking, clientConfirmed, closeRequest, confirmBooking, may, staffDb, takeAlternative } from '../../partners/access'
import { ANSWER_NAMES, ASK_NAMES, ASKS, type AskFor, type StayRequest } from '../../partners/model'
import { Hint, PriceLine, RequestTag } from '../../partners/parts'
import { activePrice, nextDay, officialFree } from '../../partners/rules'
import { isUsable, propertyTitle, unitOf } from '../../partners/store'
import { A, Discuss, HOME, nameOf, placeOf, REFUSED, To, useDone, type Records } from './kit'

export const requestColumns = (d: Records, partner = true) => [
  { label: 'Reference', sort: (r: StayRequest) => r.id, cell: (r: StayRequest) => <Link to={`${A}/requests/${r.id}`} className="font-semibold tabular-nums text-navy hover:underline">{r.id}{r.booking && <Sub>{r.booking.id}</Sub>}</Link> },
  { label: 'Accommodation', wrap: true, sort: (r: StayRequest) => placeOf(d, r.propertyId, r.unitId), cell: (r: StayRequest) => <><bdi className="text-navy">{placeOf(d, r.propertyId, r.unitId)}</bdi>{partner && <Sub><bdi>{nameOf(d, r.partnerId)}</bdi></Sub>}</> },
  { label: 'Dates', sort: (r: StayRequest) => r.checkIn, cell: (r: StayRequest) => <>{day(r.checkIn)}<Sub>{tx('to {date}', { date: day(r.checkOut) })}</Sub></> },
  { label: 'Answer', wrap: true, cell: (r: StayRequest) => { const a = r.answers.at(-1); return a ? tx(ANSWER_NAMES[a.kind]) : <span className="text-muted">–</span> } },
  { label: 'Status', sort: (r: StayRequest) => r.status, cell: (r: StayRequest) => <RequestTag r={r} /> },
]
export default function Requests() {
  const d = staffDb()
  const [status, setStatus] = useState<StayRequest['status'] | ''>('')
  const [q, setQ] = useState('')
  const [fresh, setFresh] = useState(false)
  const words = q.trim().toLowerCase()
  const n = (s: string) => d.requests.filter((r) => r.status === s).length
  const shown = d.requests.filter((r) => (!status || r.status === status) && (!words || `${r.id} ${r.booking?.id ?? ''} ${placeOf(d, r.propertyId, r.unitId)} ${nameOf(d, r.partnerId)}`.toLowerCase().includes(words)))
  return (
    <Page title="Partner stay requests" crumbs={[HOME]} lead="BHS asks a partner whether a stay is possible, without naming the client. A stay is confirmed only once BHS has confirmed it in writing." actions={may('coordinate') && <Btn tone="primary" onClick={() => setFresh(true)}><Plus className="size-4" strokeWidth={1.75} aria-hidden />{tx('Ask a partner')}</Btn>}>
      <Panel flush>
        <div className="flex flex-wrap items-center gap-3 px-5 pb-3 pt-1"><SearchBox label="Search a request" value={q} onValue={setQ} /><Chips label="Status" value={status} onChange={setStatus} options={[['', 'All', d.requests.length], ['asked', 'Waiting', n('asked')], ['answered', 'Answered', n('answered')], ['booked', 'Confirmed', n('booked')], ['closed', 'Closed', n('closed')]]} /></div>
        <DataTable<StayRequest> rows={shown} size={10} empty={d.requests.length ? 'No request matches.' : 'No stay request yet.'} columns={requestColumns(d)} />
      </Panel>
      {fresh && <AskPartner onClose={() => setFresh(false)} />}
    </Page>
  )
}

export interface StayInfo { checkIn?: string; checkOut?: string; guests?: number; units?: number; source?: StayRequest['source'] }
/** Lowest number of approved free units over the nights of the stay. */
function officialFor(d: Records, unitId: string, a: string, b: string): number | undefined {
  let low: number | undefined = Infinity
  for (let x = a, i = 0; x < b && i < 400; x = nextDay(x), i++) { const f = officialFree(d.calendar, unitId, x); if (f === undefined) return undefined; low = Math.min(low, f) }
  return low
}
/** Nothing about the client is copied here: only dates, occupancy, category and needs. */
export function AskPartner({ stay = {}, onClose }: { stay?: StayInfo; onClose: () => void }) {
  const d = staffDb()
  const { toast } = useUi()
  const navigate = useNavigate()
  const open = d.properties.filter((p) => isUsable(p) && d.partners.find((x) => x.id === p.partnerId)?.status === 'approved')
  const [propertyId, setProperty] = useState(open[0]?.id ?? '')
  const units = open.find((p) => p.id === propertyId)?.live?.units ?? []
  const [unitId, setUnit] = useState(units[0]?.id ?? '')
  const [a, setA] = useState({ checkIn: stay.checkIn ?? '', checkOut: stay.checkOut ?? '', guests: String(stay.guests || 1), units: String(stay.units || 1), needs: '', text: '' })
  const [asks, setAsks] = useState<AskFor[]>(['availability', 'price'])
  const [errors, setErrors] = useState<Record<string, string>>({})
  const send = () => {
    const e: Record<string, string> = {}
    if (!unitId) e.unit = 'Choose a category.'
    if (!a.checkIn || a.checkIn < today()) e.checkIn = 'Choose today or a later date.'
    if (!a.checkOut || a.checkOut <= a.checkIn) e.checkOut = 'Choose a date after the arrival.'
    if (!/^[1-9]\d{0,2}$/.test(a.guests)) e.guests = 'Enter a number.'
    if (!/^[1-9]\d{0,2}$/.test(a.units)) e.units = 'Enter a number.'
    if (!asks.length) e.asks = 'Choose what the partner has to confirm.'
    setErrors(e)
    if (Object.keys(e).length) return
    const id = askPartner({ propertyId, unitId, checkIn: a.checkIn, checkOut: a.checkOut, guests: Number(a.guests), units: Number(a.units), needs: a.needs.trim(), text: a.text.trim(), asks, source: stay.source })
    if (!id) return toast(REFUSED, true)
    toast('Request sent to the partner.')
    onClose()
    navigate(`${A}/requests/${id}`)
  }
  const free = unitId && a.checkIn && a.checkOut > a.checkIn ? officialFor(d, unitId, a.checkIn, a.checkOut) : undefined
  return (
    <Modal wide title="Ask a partner about a stay" onClose={onClose} footer={open.length > 0 && <><Btn onClick={onClose}>{tx('Cancel')}</Btn><Btn tone="primary" onClick={send}>{tx('Send to the partner')}</Btn></>}>
      {!open.length ? <p>{tx('No approved property can receive a request yet.')}</p> : <div className="space-y-5">
        <Hint>The partner sees dates, occupancy, category and arrival needs only. Do not write the name, contact details or health information of a client.</Hint>
        <div className="grid gap-5 sm:grid-cols-2">
          <Choice label="Property" value={propertyId} options={open.map((p) => [p.id, `${propertyTitle(p)}${tx(', ')}${nameOf(d, p.partnerId)}`] as const)} onValue={(x) => { setProperty(x); setUnit(open.find((p) => p.id === x)?.live?.units[0]?.id ?? '') }} />
          <Choice label="Room or apartment category" value={unitId} error={errors.unit} options={units.map((u) => [u.id, u.name] as const)} onValue={setUnit} />
          <Input label="Arrival" type="date" min={today()} value={a.checkIn} error={errors.checkIn} onValue={(checkIn) => setA({ ...a, checkIn })} />
          <Input label="Departure" type="date" min={a.checkIn || today()} value={a.checkOut} error={errors.checkOut} onValue={(checkOut) => setA({ ...a, checkOut })} />
          <Input label="Number of guests" inputMode="numeric" value={a.guests} error={errors.guests} onValue={(guests) => setA({ ...a, guests })} />
          <Input label="Number of units" inputMode="numeric" value={a.units} error={errors.units} onValue={(n) => setA({ ...a, units: n })} />
        </div>
        {unitId && <div className="rounded-lg bg-ivory px-4 py-3 text-[0.95rem]"><p>{tx('Approved price')}{tx(': ')}<PriceLine p={activePrice(d.prices, unitId, a.checkIn || today())} /></p>{a.checkIn && a.checkOut > a.checkIn && <p>{tx('Official calendar for these nights')}{tx(': ')}<strong className="font-semibold text-navy">{free === undefined ? tx('not defined for every night') : free === 0 ? tx('unavailable') : count('unit', free)}</strong></p>}</div>}
        <fieldset><legend className="label">{tx('The partner has to confirm')}</legend><div className="grid gap-x-5 sm:grid-cols-2">{ASKS.map((x) => <Tick key={x} label={tx(ASK_NAMES[x])} checked={asks.includes(x)} onChange={(on) => setAsks(ASKS.filter((y) => (y === x ? on : asks.includes(y))))} />)}</div>{errors.asks && <p role="alert" className="text-sm text-error">{tx(errors.asks)}</p>}</fieldset>
        <div className="grid gap-5 sm:grid-cols-2"><Area label="Arrival requirements (optional)" value={a.needs} maxLength={500} onValue={(needs) => setA({ ...a, needs })} hint="For example the arrival time or a step-free access." /><Area label="Message (optional)" value={a.text} maxLength={800} onValue={(text) => setA({ ...a, text })} /></div>
      </div>}
    </Modal>
  )
}

/** Requests already sent for one enquiry, on the page of that enquiry. */
export function PartnerRequests({ stay }: { stay: StayInfo & { source: NonNullable<StayRequest['source']> } }) {
  const [open, setOpen] = useState(false)
  if (!may('requests')) return null
  const d = staffDb()
  const list = d.requests.filter((r) => r.source?.kind === stay.source.kind && r.source.id === stay.source.id)
  return (
    <Panel title="Accommodation partners" note="Ask a partner whether the stay is possible. The client is never named." action={may('coordinate') && <Btn onClick={() => setOpen(true)}>{tx('Ask a partner')}</Btn>}>
      {list.length ? <ul>{list.map((r) => <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 border-t border-line py-2.5"><To to={`requests/${r.id}`}>{r.id}, {placeOf(d, r.propertyId, r.unitId)}</To><RequestTag r={r} /></li>)}</ul> : <p className="text-[0.95rem]">{tx('No partner was asked about this stay yet.')}</p>}
      {open && <AskPartner stay={stay} onClose={() => setOpen(false)} />}
    </Panel>
  )
}

export function RequestDetail() {
  const { id } = useParams()
  const d = staffDb()
  const { ask } = useUi()
  const done = useDone()
  const [arrival, setArrival] = useState('')
  const r = d.requests.find((x) => x.id === id)
  const crumbs: [string, string][] = [HOME, ['Partner stay requests', `${A}/requests`]]
  if (!r) return <Page title="Request not found" crumbs={crumbs}><Panel><p>{tx('It does not exist, or your role cannot open it.')}</p></Panel></Page>
  const edit = may('coordinate')
  const last = r.answers.at(-1)
  const swap = r.status === 'answered' && last?.kind === 'alternative' && last.unitId !== r.unitId
  const free = officialFor(d, r.unitId, r.checkIn, r.checkOut)
  const source = r.source && (r.source.kind === 'enquiry' ? can('enquiries') && { to: `/admin/enquiries/${r.source.id}`, text: r.source.id } : canSeeClients() && { to: `/admin/clients/${r.source.clientId}/demandes?ref=${r.source.id}`, text: r.source.id })
  const confirm = async () => { if (await ask({ title: 'Record the booking?', text: 'Only do this after BHS has sent its written confirmation to the client. The partner then sees a confirmed booking.', confirm: 'Confirm the booking' })) done(confirmBooking(r.id, arrival), 'Booking confirmed. The partner is informed.') }
  return (
    <Page title={r.id} crumbs={crumbs} lead={<span className="flex flex-wrap items-center gap-3"><RequestTag r={r} /><bdi>{placeOf(d, r.propertyId, r.unitId)}</bdi></span>} actions={<>
      <Discuss context={{ partnerId: r.partnerId, topic: 'booking', title: `${r.id}${tx(', ')}${placeOf(d, r.propertyId, r.unitId)}`, propertyId: r.propertyId, requestId: r.id }} />
      {edit && (r.status === 'asked' || r.status === 'answered') && <Btn onClick={async () => { if (await ask({ title: 'Close this request?', text: 'The partner sees that no answer is needed any more.', confirm: 'Close the request' })) done(closeRequest(r.id), 'Request closed.') }}>{tx('Close the request')}</Btn>}
      {edit && r.booking?.status === 'confirmed' && <Btn tone="danger" onClick={async () => { if (await ask({ title: 'Cancel this booking?', text: 'The partner is informed. Write to the client separately.', confirm: 'Cancel the booking', danger: true })) done(cancelBooking(r.id), 'Booking cancelled. The partner is informed.') }}>{tx('Cancel the booking')}</Btn>}
    </>}>
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-5 xl:grid-cols-[minmax(0,1fr)_25rem]">
        <div className="grid min-w-0 gap-5">
          <Panel title="Sent to the partner"><Facts rows={[
            ['Partner', <To to={`directory/${r.partnerId}`}>{nameOf(d, r.partnerId)}</To>], ['Property', <To to={`properties/${r.propertyId}`}>{placeOf(d, r.propertyId)}</To>], ['Category', <bdi>{unitOf(d.properties.find((x) => x.id === r.propertyId), r.unitId)?.name}</bdi>],
            ['Arrival', day(r.checkIn)], ['Departure', day(r.checkOut)], ['Occupancy', `${count('guest', r.guests)}${tx(', ')}${count('unit', r.units)}`],
            ['To confirm', r.asks.map((x) => tx(ASK_NAMES[x])).join(tx(', '))], ['Arrival requirements', r.needs || tx('Nothing special')], ['Message', r.text || '–'], ['Asked by', `${r.by}${tx(', ')}${time(r.at)}`],
          ]} /></Panel>
          <Panel title="Answers of the partner" flush>{r.answers.length ? <ol className="divide-y divide-line">{[...r.answers].reverse().map((a, i) => <li key={i} className="px-5 py-3 text-[0.95rem]"><p className="flex flex-wrap justify-between gap-x-4"><span className="font-semibold text-navy">{tx(ANSWER_NAMES[a.kind])}</span><span className="text-sm text-muted">{a.by}, {time(a.at)}</span></p>{a.unitId && <p><bdi>{placeOf(d, a.propertyId, a.unitId)}</bdi></p>}{a.price && <p>{tx('Price per night')}{tx(': ')}<bdi className="font-semibold text-navy">€ {a.price}</bdi></p>}{a.text && <p dir="auto">{a.text}</p>}</li>)}</ol> : <p className="px-5 py-6 text-[0.95rem] text-muted">{tx('No answer yet.')}</p>}</Panel>
        </div>
        <div className="grid min-w-0 gap-5">
          <Panel title="Request of the client" note="BHS only. The partner never sees this link.">{source ? <Link to={source.to} className="link">{tx('Open {name}', { name: source.text })}</Link> : <p className="text-[0.95rem]">{r.source ? tx('Linked to a request your role cannot open.') : tx('Not linked to an enquiry.')}</p>}</Panel>
          <Panel title="Approved by BHS"><Facts one rows={[['Price', <PriceLine p={activePrice(d.prices, r.unitId, r.checkIn)} />], ['Official calendar for these nights', free === undefined ? tx('not defined for every night') : free === 0 ? tx('unavailable') : count('unit', free)]]} /><p className="mt-3 text-sm text-muted">{tx('An answer never changes the approved price or calendar.')}</p></Panel>
          {r.booking ? <Panel title="Booking"><Facts one rows={[['Reference', r.booking.id], ['Confirmed on', day(r.booking.at)], ['Expected arrival time', r.booking.arrival || '–']]} /></Panel> : edit && r.status !== 'closed' && (
            <Panel title="Booking confirmation">
              {swap ? <><p className="text-[0.95rem]">{tx('The partner proposes another category. If the client agrees, continue with it.')}</p><Btn tone="primary" className="mt-4" onClick={() => done(takeAlternative(r.id), 'The request now concerns the proposed category.')}>{tx('Continue with this category')}</Btn></> : canConfirm(r) ? <><Input label="Expected arrival time (optional)" type="time" value={arrival} onValue={setArrival} /><Btn tone="primary" className="mt-4" onClick={() => void confirm()}>{tx('Record as confirmed by BHS')}</Btn></>
                : <ol className="space-y-2 text-[0.95rem]"><Need ok={!!last && (last.kind === 'available' || last.kind === 'alternative')}>The partner confirms the availability</Need><Need ok={!!r.source && clientConfirmed(r.source)}>The client accepts the quote and BHS confirms in writing</Need><Need>The booking is recorded here for the partner</Need></ol>}
            </Panel>
          )}
        </div>
      </div>
    </Page>
  )
}
const Need = ({ ok, children }: { ok?: boolean; children: string }) => <li className="flex items-start gap-3"><span className={`mt-0.5 grid size-5 shrink-0 place-items-center rounded-full text-xs ${ok ? 'bg-navy text-white' : 'border border-edge'}`} aria-hidden>{ok && '✓'}</span><span>{tx(children)}{ok && <span className="sr-only"> {tx('Done')}</span>}</span></li>
