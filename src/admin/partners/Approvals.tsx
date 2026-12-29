import { useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Check, CornerUpLeft, MapPin, X } from 'lucide-react'
import { tx } from '../i18n'
import { abtn, Area, Btn, Chips, Empty, Page, Panel, SearchBox, time, useUi } from '../ui'
import { DataTable, Facts, Sub } from '../../clients/parts'
import { day } from '../../clients/schema'
import { decide, staffDb, subTitle } from '../../partners/access'
import { DOC_KIND_NAMES, SUB_KIND_NAMES, SUB_STATUS_NAMES, type Decision, type SubKind, type Submission, type SubStatus } from '../../partners/model'
import { Availability, Compare, FileLink, Hint, PartnerTag, Steps, SubTag } from '../../partners/parts'
import { segmentsOf } from '../../partners/rules'
import { propertyTitle } from '../../partners/store'
import { A, Discuss, HOME, nameOf, To, useDone, type Records } from './kit'
import { NotesPanel } from './Notes'

const KINDS: [SubKind | '', string][] = [['', 'All'], ['registration', 'New partners'], ['property', 'New properties'], ['change', 'Property modifications'], ['price', 'Prices'], ['availability', 'Availability'], ['document', 'Documents']]
const STATES: SubStatus[] = ['pending', 'changes', 'approved', 'rejected', 'cancelled']
export const subTable = (d: Records, partner = true) => [
  { label: 'Request', wrap: true, sort: (s: Submission) => SUB_KIND_NAMES[s.kind], cell: (s: Submission) => <Link to={`${A}/approvals/${s.id}`} className="font-semibold text-navy hover:underline"><bdi>{subTitle(d, s)}</bdi><Sub>{tx(SUB_KIND_NAMES[s.kind])}{tx(', ')}{s.id}</Sub></Link> },
  partner && { label: 'Submitted by', wrap: true, sort: (s: Submission) => nameOf(d, s.partnerId), cell: (s: Submission) => <bdi>{nameOf(d, s.partnerId)}</bdi> },
  { label: 'Date', sort: (s: Submission) => s.submittedAt ?? '', cell: (s: Submission) => time(s.submittedAt) },
  { label: 'Status', sort: (s: Submission) => s.status, cell: (s: Submission) => <SubTag status={s.status} /> },
]
export default function Approvals() {
  const d = staffDb()
  const [params, setParams] = useSearchParams()
  const kind = (KINDS.find(([k]) => k === params.get('kind'))?.[0] ?? '') as SubKind | ''
  const [status, setStatus] = useState<SubStatus | ''>('pending')
  const [q, setQ] = useState('')
  const words = q.trim().toLowerCase()
  const inState = d.subs.filter((s) => !status || s.status === status)
  const shown = inState.filter((s) => (!kind || s.kind === kind) && (!words || `${s.id} ${subTitle(d, s)} ${nameOf(d, s.partnerId)}`.toLowerCase().includes(words)))
  return (
    <Page title="Approval centre" crumbs={[HOME]} lead="Nothing that a partner submits is active before BHS approves it here.">
      <Panel flush>
        <div className="grid gap-3 px-5 pb-3 pt-1"><Chips label="Type of request" value={kind} onChange={(k) => setParams(k ? { kind: k } : {}, { replace: true })} options={KINDS.map(([k, l]) => [k, l, inState.filter((s) => !k || s.kind === k).length] as const)} /><div className="flex flex-wrap items-center gap-3"><SearchBox label="Search a request" value={q} onValue={setQ} /><Chips label="Status" value={status} onChange={setStatus} options={[...STATES.map((s) => [s, SUB_STATUS_NAMES[s]] as const), ['', 'All']]} /></div></div>
        <DataTable<Submission> rows={shown} size={12} empty={status === 'pending' ? 'Nothing waits for a decision.' : 'No request matches.'} columns={subTable(d)} />
      </Panel>
    </Page>
  )
}

const EFFECT: Record<SubKind, string> = {
  registration: 'Approving opens the partner portal: the partner can then submit properties. Each property still needs its own approval.',
  property: 'Approving does not publish it. You publish it afterwards from the page of the property.',
  change: 'Approving replaces the approved information, on the website too if the property is published.',
  price: 'Approving makes this price official from its effective date. The website never shows it.',
  availability: 'Approving changes the official calendar. Until then the approved availability stays official.',
  document: 'Approving marks the document as verified.',
}
export function ApprovalDetail() {
  const d = staffDb()
  const { id } = useParams()
  const navigate = useNavigate()
  const { ask } = useUi()
  const done = useDone()
  const [text, setText] = useState('')
  const [error, setError] = useState('')
  const s = d.subs.find((x) => x.id === id)
  const crumbs: [string, string][] = [HOME, ['Approval centre', `${A}/approvals`]]
  if (!s) return <Page title="Request not found" crumbs={crumbs}><Panel><p>{tx('It was withdrawn, or it does not exist.')}</p></Panel></Page>
  const partner = d.partners.find((p) => p.id === s.partnerId)!
  const property = d.properties.find((p) => p.id === s.propertyId)
  const unit = property?.live?.units.find((u) => u.id === s.unitId)
  const doc = d.docs.find((x) => x.id === s.proposed.docId)
  const files = s.kind === 'registration' ? d.docs.filter((x) => x.partnerId === s.partnerId) : doc ? [doc] : []
  const blocked = s.kind !== 'registration' && s.kind !== 'document' && partner.status !== 'approved'
  const act = async (what: Decision) => {
    if (what !== 'approved' && !text.trim()) return setError(what === 'rejected' ? 'Give a reason. The partner reads it.' : 'Say what has to change. The partner reads it.')
    setError('')
    if (what === 'rejected' && !(await ask({ title: 'Reject this request?', text: tx('The partner reads your reason: “{text}”', { text: text.trim() }), confirm: 'Reject', danger: true }))) return
    if (done(decide(s.id, what, text), what === 'approved' ? 'Approved. The partner is informed.' : what === 'rejected' ? 'Rejected. The partner is informed.' : 'Changes requested. The partner is informed.')) setText('')
  }
  const address = s.proposed.content && [s.proposed.content.fields.address, s.proposed.content.fields.city].filter(Boolean).join(', ')
  // The calendar shows the official state. Once decided, only the frozen comparison is shown.
  const live = s.kind === 'availability' && s.status === 'pending' && unit
  const booked = d.requests.filter((r) => r.unitId === s.unitId && r.booking?.status === 'confirmed')
  const clash = live && booked.some((r) => segmentsOf(d.calendar, s).some((x) => x.after === 0 && x.from < r.checkOut && x.to >= r.checkIn))
  return (
    <Page title={subTitle(d, s)} crumbs={crumbs} lead={<span className="flex flex-wrap items-center gap-3"><SubTag status={s.status} /><span>{tx(SUB_KIND_NAMES[s.kind])}{tx(', ')}{s.id}</span></span> as never} actions={<Discuss context={{ partnerId: s.partnerId, topic: s.kind === 'registration' ? 'registration' : s.kind === 'document' ? 'documents' : s.kind === 'price' ? 'price' : s.kind === 'availability' ? 'availability' : 'property', title: subTitle(d, s), propertyId: s.propertyId, subId: s.id }} />}>
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-5 xl:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="grid min-w-0 gap-5">
          <Panel title="Submission"><Facts rows={[
            ['Submitted by', <To to={`directory/${partner.id}`}>{nameOf(d, partner.id)}</To>], ['Partner status', <PartnerTag status={partner.status} />], ['Submitted on', time(s.submittedAt)],
            ...(property ? [['Property', <To to={`properties/${property.id}`}>{propertyTitle(property)}</To>] as [string, React.ReactNode]] : []), ...(unit ? [['Category', unit.name] as [string, string]] : []), ...(doc ? [['Type of document', tx(DOC_KIND_NAMES[doc.kind])] as [string, string]] : []),
            ...(s.note ? [['Message from the partner', <span dir="auto">{s.note}</span>] as [string, React.ReactNode]] : []),
          ]} />
            {address && <a href={`https://www.openstreetmap.org/search?query=${encodeURIComponent(address)}`} target="_blank" rel="noopener noreferrer" className={abtn('outline', 'mt-4')}><MapPin className="size-4" strokeWidth={1.75} aria-hidden />{tx('Check the address on a map')}</a>}
          </Panel>
          <Panel title={s.kind === 'registration' ? 'Information given' : s.kind === 'document' ? 'Document' : 'Approved and proposed'} flush><Compare sub={s} d={d} /></Panel>
          {live && <Panel title="On the calendar" note="Large figures are the official ones. A dashed frame is a proposal."><Availability calendar={d.calendar} unitId={unit.id} total={unit.count} ranges={s.proposed.ranges} stays={booked} /></Panel>}
          {s.kind === 'registration' && <Panel title="Attachments" note="Which documents are needed depends on the country and the type of partner. BHS decides.">{files.length ? <ul className="space-y-2">{files.map((f) => <li key={f.id} className="flex flex-wrap items-center gap-3"><FileLink f={f.file} /><span className="text-sm">{tx(DOC_KIND_NAMES[f.kind])}</span><Link to={`${A}/approvals/${f.subId}`} className="link text-sm">{tx('Review')}</Link></li>)}</ul> : <p className="text-[0.95rem]">{tx('No document was sent. You can request it below.')}</p>}</Panel>}
        </div>
        <div className="grid min-w-0 gap-5">
          {s.status === 'pending' ? (
            <Panel title="Your decision">
              <p className="mb-4 text-[0.95rem]">{tx(EFFECT[s.kind])}</p>
              {blocked && <div className="mb-4"><Hint tone="bad">This partner is not approved, so nothing of theirs can be approved.</Hint></div>}
              {clash && <div className="mb-4"><Hint tone="bad">A stay is confirmed on some of these dates. The booking stays confirmed.</Hint></div>}
              <Area label="Comment for the partner" value={text} maxLength={1000} error={error} onValue={setText} hint="Needed to reject or to request changes." />
              <div className="mt-4 grid gap-2"><Btn tone="primary" disabled={blocked} onClick={() => void act('approved')}><Check className="size-4" strokeWidth={2} aria-hidden />{tx('Approve')}</Btn><Btn onClick={() => void act('changes')}><CornerUpLeft className="size-4 rtl:-scale-x-100" strokeWidth={1.75} aria-hidden />{tx(s.kind === 'registration' ? 'Request more information' : 'Request changes')}</Btn><Btn tone="danger" onClick={() => void act('rejected')}><X className="size-4" strokeWidth={2} aria-hidden />{tx('Reject')}</Btn></div>
            </Panel>
          ) : <Panel title="Decision"><p className="text-[0.95rem]">{tx({ approved: 'Approved.', rejected: 'Rejected.', changes: 'BHS asked for changes. The partner can correct it and send it again.', cancelled: 'The partner cancelled this request.', draft: '', pending: '' }[s.status])}</p>{s.kind === 'price' && s.status === 'approved' && <p className="mt-2 text-[0.95rem]">{tx('Effective from {date}', { date: day(d.prices.find((x) => x.subId === s.id)?.from ?? s.proposed.from) })}</p>}{s.status === 'approved' && s.kind === 'property' && property && <Btn tone="primary" className="mt-4" onClick={() => navigate(`${A}/properties/${property.id}`)}>{tx('Go to the property')}</Btn>}</Panel>}
          <Panel title="Review history" flush>{s.steps.length ? <Steps steps={s.steps} /> : <Empty>No activity yet.</Empty>}</Panel>
          <NotesPanel partnerId={s.partnerId} propertyId={s.propertyId} />
        </div>
      </div>
    </Page>
  )
}
