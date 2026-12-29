import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Trash2 } from 'lucide-react'
import { contentChanged } from '../cms/signal'
import { Rows, useSummary } from '../components/EnquirySummary'
import { canBecome, deleteRequest, editRequest, loadRequests, STATUSES, type GuestRequest, type Quote, type RequestStatus } from '../utils/requests'
import { tx } from './i18n'
import { addLog, currentUser, newId, useCms } from './core'
import { categoryOf, propertyOf } from './Enquiries'
import { RequestStatusDot, STATUS_NAMES } from './enquiry'
import { PartnerRequests } from './partners/Requests'
import { Area, Btn, Choice, IconBtn, Input, Page, Panel, time, useUi } from './ui'

const crumbs: [string, string][] = [['Enquiries', '/admin/enquiries']]
export default function EnquiryDetail() {
  useCms()
  const { reference } = useParams()
  const r = loadRequests().find((x) => x.reference === reference)
  return r ? <Detail key={r.reference} r={r} /> : <Page title="Enquiry not found" crumbs={crumbs}><Panel><p>{tx('It is not stored in this browser, or it was deleted.')}</p></Panel></Page>
}
const PER = [['total', 'for the whole stay'], ['night', 'per night'], ['week', 'per week'], ['month', 'per month']] as const

function Detail({ r }: { r: GuestRequest }) {
  const navigate = useNavigate()
  const { ask, toast } = useUi()
  const { stay, reach } = useSummary(r.data)
  const name = r.data.fullName || r.reference
  const [note, setNote] = useState('')
  const empty = { amount: '', per: 'total' as Quote['per'], validUntil: '', included: '', conditions: '' }
  const [quote, setQuote] = useState({ ...empty, ...r.quote })
  const [error, setError] = useState('')
  const edit = (change: Parameters<typeof editRequest>[1], action: string, target: string) => {
    editRequest(r, change)
    if (!addLog(action, 'Enquiries', target)) contentChanged()
  }
  const setStatus = async (status: RequestStatus) => {
    if (status === r.status) return
    if (status === 'confirmed' && !(await ask({ title: 'Record this booking as confirmed?', text: 'The client has accepted the quote. Only do this after BHS has sent its written confirmation. Nothing is sent to the guest from here.', confirm: 'Mark as confirmed' }))) return
    edit({ status, history: [...r.history, { status, at: new Date().toISOString(), user: currentUser()?.name }] }, 'Enquiry status changed', `${name}: ${STATUS_NAMES[status]}`)
    toast(tx('Status changed to {status}.', { status: tx(STATUS_NAMES[status]) }))
  }
  const addNote = () => {
    if (!note.trim()) return
    edit({ notes: [{ id: newId(), text: note.trim(), user: currentUser()!.name, at: new Date().toISOString() }, ...r.notes] }, 'Internal note added', name)
    setNote('')
    toast('Note added.')
  }
  const saveQuote = () => {
    if (!/^\d+([.,]\d{1,2})?$/.test(quote.amount.replace(/\s/g, ''))) return setError('Enter the amount in euros, such as 1250 or 1250,50.')
    setError('')
    const at = new Date().toISOString()
    const first = r.status === 'new' || r.status === 'review'
    edit({ quote: { ...quote, savedAt: at, savedBy: currentUser()!.name }, ...(first && { status: 'prepared' as const, history: [...r.history, { status: 'prepared' as const, at, user: currentUser()?.name }] }) }, 'Quote recorded', name)
    toast('Quote recorded. Nothing was sent to the guest.')
  }
  const remove = async () => {
    if (!(await ask({ title: 'Delete this enquiry?', text: 'The request, its notes and its quote are deleted from this browser. This cannot be undone.', confirm: 'Delete enquiry', danger: true }))) return
    deleteRequest(r.reference)
    addLog('Enquiry deleted', 'Enquiries', r.reference)
    navigate('/admin/enquiries')
  }
  return (
    <Page title={name} crumbs={crumbs} lead={`${tx('{reference}, received {date}', { reference: r.reference, date: time(r.receivedAt) })}${r.sample ? `. ${tx('Invented sample')}` : ''}`} actions={!r.sample && <Btn tone="danger" onClick={remove}><Trash2 className="size-4" strokeWidth={1.75} aria-hidden />{tx('Delete')}</Btn>}>
      <div className="grid items-start gap-5 xl:grid-cols-[1.5fr_1fr]">
        <div className="grid min-w-0 gap-5">
          <Panel title="Requested accommodation" note={[propertyOf(r), categoryOf(r)].filter(Boolean).join(', ')}><div className="grid gap-x-10 md:grid-cols-2"><Rows rows={stay} /><Rows rows={reach} /></div></Panel>
          <Panel title="Quote" note="A record for the demonstration. It is not calculated, sent or charged.">
            <div className="grid gap-5 sm:grid-cols-2">
              <Input label="Amount in euros" inputMode="decimal" value={quote.amount} error={error} onValue={(amount) => setQuote({ ...quote, amount })} />
              <Choice label="Period" value={quote.per} options={PER} onValue={(v) => setQuote({ ...quote, per: v as Quote['per'] })} />
              <Input label="Valid until" type="date" value={quote.validUntil} onValue={(validUntil) => setQuote({ ...quote, validUntil })} />
              <div className="sm:col-span-2"><Area label="Included" value={quote.included} onValue={(included) => setQuote({ ...quote, included })} hint="For example taxes and final cleaning." /></div>
              <div className="sm:col-span-2"><Area label="Extras and cancellation terms" value={quote.conditions} onValue={(conditions) => setQuote({ ...quote, conditions })} /></div>
            </div>
            <div className="mt-5 flex flex-wrap items-center gap-3"><Btn tone="primary" onClick={saveQuote}>{tx('Record quote')}</Btn>{r.status === 'prepared' && <Btn onClick={() => setStatus('quote')}>{tx('Set status to Quote sent')}</Btn>}{r.quote && <span className="text-sm text-muted">{tx('Recorded by {name}, {date}', { name: r.quote.savedBy, date: time(r.quote.savedAt) })}</span>}</div>
          </Panel>
        </div>
        <div className="grid min-w-0 gap-5">
          <Panel title="Status">
            <Choice label="Current status" value={r.status} hint="In this order: enquiry, quote prepared, quote sent, accepted by the client, confirmed by BHS." options={STATUSES.filter((s) => canBecome(r, s)).map((s) => [s, tx(STATUS_NAMES[s])] as const)} onValue={(s) => void setStatus(s as RequestStatus)} />
            <ol className="mt-4">{[...r.history].reverse().map((h, i) => <li key={i} className="flex flex-wrap justify-between gap-x-4 border-t border-line py-2"><RequestStatusDot status={h.status} /><span className="text-sm text-muted">{h.user && `${h.user}, `}{time(h.at)}</span></li>)}</ol>
          </Panel>
          <PartnerRequests stay={{ checkIn: r.data.checkIn, checkOut: r.data.checkOut, guests: r.data.adults + r.data.children, units: r.data.group ? r.data.rooms : 1, source: { kind: 'enquiry', id: r.reference } }} />
          <Panel title="Internal notes" note="Only the BHS team sees these. They never appear on the website.">
            <Area label="New note" value={note} onValue={setNote} />
            <Btn className="mt-3" disabled={!note.trim()} onClick={addNote}>{tx('Add note')}</Btn>
            <ul className="mt-4">{r.notes.map((n) => <li key={n.id} className="flex gap-3 border-t border-line py-3"><div className="min-w-0 flex-1"><p className="whitespace-pre-line break-words text-[0.95rem] text-navy" dir="auto">{n.text}</p><p className="text-sm text-muted">{n.user}, {time(n.at)}</p></div><IconBtn label="Delete note" className="text-error" onClick={() => edit({ notes: r.notes.filter((x) => x.id !== n.id) }, 'Internal note deleted', name)}><Trash2 className="size-4" strokeWidth={1.75} /></IconBtn></li>)}</ul>
          </Panel>
        </div>
      </div>
    </Page>
  )
}
