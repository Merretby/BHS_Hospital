import { useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { Pencil, Plus } from 'lucide-react'
import { DataTable, Email, Facts, Sub } from '../../clients/parts'
import { day, today } from '../../clients/schema'
import { tx } from '../i18n'
import { Area, Btn, Choice, Input, Modal, Page, Panel, Tabs, Tick, time, useUi } from '../ui'
import { may, saveAgreement, setPartner, staffDb, unreadIn } from '../../partners/access'
import { AGREEMENT_NAMES, DOC_KIND_NAMES, TERM_NAMES, TERMS, TOPIC_NAMES, TYPE_NAMES, type Agreement, type Doc, type OfficialPrice, type Partner, type StayRequest, type Submission, type Talk } from '../../partners/model'
import { Availability, FileButton, FileLink, Hint, History, PartnerTag, PriceLine, SubTag, Tag } from '../../partners/parts'
import { activePrice } from '../../partners/rules'
import { fieldsOf, rawValue } from '../../partners/schema'
import { partnerName, propertyTitle } from '../../partners/store'
import { subTable } from './Approvals'
import { A, Discuss, HOME, NeedRight, nameOf, Reason, StartTalk, To, useDone, type Records } from './kit'
import { NotesPanel } from './Notes'
import { propertyColumns } from './Properties'
import { requestColumns } from './Requests'

const TABS: [string, string, Parameters<typeof may>[0]][] = [
  ['overview', 'Overview', 'partners'], ['information', 'Information', 'partners'], ['documents', 'Verification documents', 'review'], ['properties', 'Properties', 'partners'], ['pricing', 'Prices', 'partners'], ['availability', 'Availability', 'partners'],
  ['requests', 'Enquiries & bookings', 'requests'], ['messages', 'Messages', 'bookingTalks'], ['agreements', 'Agreements', 'agreements'], ['history', 'Activity history', 'history'], ['notes', 'Internal notes', 'notes'],
]
export default function PartnerDetail() {
  const { id, tab = 'overview' } = useParams()
  const navigate = useNavigate()
  const d = staffDb()
  const done = useDone()
  const { ask } = useUi()
  const [suspend, setSuspend] = useState(false)
  const [offline, setOffline] = useState(true)
  const p = d.partners.find((x) => x.id === id)
  const crumbs: [string, string][] = [HOME, ['Partner directory', `${A}/directory`]]
  if (!p) return <Page title="Partner not found" crumbs={crumbs}><Panel><p>{tx('This partner does not exist, or your role cannot open the profile.')}</p></Panel></Page>
  const tabs = TABS.filter(([, , right]) => may(right))
  const current = TABS.find(([k]) => k === tab)
  if (!current) return <Navigate to={`${A}/directory/${p.id}`} replace />
  const registration = d.subs.find((s) => s.partnerId === p.id && s.kind === 'registration')
  const online = d.properties.filter((x) => x.partnerId === p.id && x.status === 'published').length
  const back = async () => { if (await ask({ title: 'Reactivate this partner?', text: 'They can use the portal again. Properties taken off the website stay off until you publish them.', confirm: 'Reactivate' })) done(setPartner(p.id, 'approved', ''), 'Partner reactivated.') }
  const View = VIEWS[tab]
  return (
    <Page title={partnerName(p)} crumbs={crumbs} lead={<span className="flex flex-wrap items-center gap-3"><PartnerTag status={p.status} /><span>{tx(TYPE_NAMES[p.type])}{tx(', ')}{p.id}</span></span>} actions={<>
      <Discuss context={{ partnerId: p.id, topic: may('talks') ? 'general' : 'booking', title: partnerName(p) }} />
      {registration?.status === 'pending' && <Btn tone="primary" onClick={() => navigate(`${A}/approvals/${registration.id}`)}>{tx('Review the registration')}</Btn>}
      {p.status === 'rejected' && may('review') && <Btn onClick={() => done(setPartner(p.id, 'pending', ''), 'Application reopened.')}>{tx('Reopen the application')}</Btn>}
      {p.status === 'approved' && may('suspend') && <Btn tone="danger" onClick={() => setSuspend(true)}>{tx('Suspend')}</Btn>}
      {p.status === 'suspended' && may('suspend') && <Btn tone="primary" onClick={() => void back()}>{tx('Reactivate')}</Btn>}
    </>}>
      <div className="mb-5"><Tabs label="Partner file" value={tab} tabs={tabs.map(([k, l]) => [k, tx(l)] as const)} onChange={(k) => navigate(`${A}/directory/${p.id}${k === 'overview' ? '' : `/${k}`}`, { replace: true })} /></div>
      <NeedRight right={current[2]}><View p={p} d={d} /></NeedRight>
      {suspend && <Reason danger title="Suspend this partner?" text="The partner can no longer open properties, prices, calendar or messages. Confirmed bookings stay confirmed." confirm="Suspend" onDone={(r) => done(setPartner(p.id, 'suspended', r, offline), 'Partner suspended.')} onClose={() => setSuspend(false)} extra={online > 0 && <Tick label={tx('Also take their published properties off the website ({n})', { n: online })} checked={offline} onChange={setOffline} />} />}
    </Page>
  )
}
type V = { p: Partner; d: Records }
const VIEWS: Record<string, (v: V) => React.ReactNode> = { overview: Overview, information: Information, documents: Documents, properties: Properties, pricing: Pricing, availability: Dates, requests: (v) => <Requests {...v} />, messages: Messages, agreements: Agreements, history: (v) => <Events {...v} />, notes: ({ p }) => <NotesPanel partnerId={p.id} /> }
const empty = <span className="text-muted">–</span>

function Overview({ p, d }: V) {
  const props = d.properties.filter((x) => x.partnerId === p.id)
  const waiting = d.subs.filter((s) => s.partnerId === p.id && s.status === 'pending')
  const stays = d.requests.filter((r) => r.partnerId === p.id)
  const figures: [string, number][] = [['Properties', props.length], ['Published', props.filter((x) => x.status === 'published').length], ...(may('review') ? [['Waiting for a decision', waiting.length] as [string, number]] : []), ['Stay requests to follow', stays.filter((r) => r.status === 'asked' || r.status === 'answered').length], ['Upcoming confirmed bookings', stays.filter((r) => r.booking?.status === 'confirmed' && r.checkOut >= today()).length]]
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-5">
      {p.reason && <Hint tone={p.status === 'info' ? 'wait' : 'bad'} title="Reason given to the partner"><p dir="auto">{p.reason}</p></Hint>}
      <dl className="grid grid-cols-2 gap-px overflow-clip rounded-xl border border-line bg-line sm:grid-flow-col sm:auto-cols-fr sm:grid-cols-none">{figures.map(([l, n], i) => <div key={l} className={`flex flex-col-reverse justify-end bg-white px-5 py-4 ${figures.length % 2 && i === figures.length - 1 ? 'max-sm:col-span-2' : ''}`}><dt className="mt-2 text-sm leading-snug">{tx(l)}</dt><dd className="font-serif text-[1.9rem] leading-none tabular-nums text-navy">{n}</dd></div>)}</dl>
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-5 xl:grid-cols-2">
        <Panel title="Contact"><Facts rows={[['Name', p.fields.fullName], ['E-mail', <Email value={p.fields.email} />], ['Phone', <bdi dir="ltr">{p.fields.phone}</bdi>], ['Registered', day(p.createdAt)]]} /></Panel>
        {may('review') && <Panel title="Waiting for a decision" flush><DataTable<Submission> rows={waiting} size={5} empty="Nothing waits for a decision." columns={subTable(d, false).slice(0, 3)} /></Panel>}
        {may('history') && <Panel title="Recent activity" flush className="xl:col-span-2"><History rows={d.audit.filter((a) => a.partnerId === p.id).slice(0, 8)} about={(a) => propertyTitle(d.properties.find((x) => x.id === a.propertyId))} /></Panel>}
      </div>
    </div>
  )
}
function Information({ p }: V) {
  const rows = fieldsOf(p.type).filter((f) => p.fields[f.key] !== undefined).map((f) => { const x = rawValue(f, p.fields[f.key]); return [f.label, x.length ? <bdi>{Array.isArray(x) ? x.map((y) => tx(y)).join(', ') : x}</bdi> : empty] as [string, React.ReactNode] })
  return <Panel title={p.type === 'company' ? 'Company information' : 'Personal information'} note={may('review') ? undefined : 'Your role sees the contact details only.'}><Facts rows={rows} /></Panel>
}
function Documents({ p, d }: V) {
  return <Panel title="Verification documents" note="Which documents are needed depends on the country and the type of partner. BHS decides." flush action={<Discuss context={{ partnerId: p.id, topic: 'documents', title: tx('Verification documents') }} />}><DataTable<Doc> rows={d.docs.filter((x) => x.partnerId === p.id)} size={10} empty="No document yet." columns={[
    { label: 'File', wrap: true, cell: (x) => <FileLink f={x.file} /> }, { label: 'Type', wrap: true, sort: (x) => x.kind, cell: (x) => tx(DOC_KIND_NAMES[x.kind]) }, { label: 'Added', sort: (x) => x.at, cell: (x) => day(x.at) },
    { label: 'Status', cell: (x) => { const s = d.subs.find((y) => y.id === x.subId); return s && <SubTag status={s.status} /> } }, { label: 'Review', cell: (x) => <To to={`approvals/${x.subId}`}>{tx('Review')}</To> },
  ]} /></Panel>
}
function Properties({ p, d }: V) {
  return <Panel title="Properties" flush><DataTable rows={d.properties.filter((x) => x.partnerId === p.id && x.status !== 'draft')} size={10} empty="No property submitted yet." columns={propertyColumns().filter(Boolean) as never} /></Panel>
}
const units = (d: Records, p: Partner) => d.properties.filter((x) => x.partnerId === p.id && x.live).flatMap((x) => x.live!.units.map((u) => ({ id: `${x.id}/${u.id}`, x, u })))
function Pricing({ p, d }: V) {
  const past = d.prices.filter((x) => d.properties.find((y) => y.id === x.propertyId)?.partnerId === p.id).map((x) => ({ ...x, id: x.subId })).reverse()
  const place = (x: OfficialPrice) => { const y = units(d, p).find((z) => z.u.id === x.unitId && z.x.id === x.propertyId); return [propertyTitle(y?.x), y?.u.name].filter(Boolean).join(', ') }
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-5">
      <Panel title="Approved prices" note="Amounts given by the partner. BHS adds its own conditions in the quotation." flush><DataTable rows={units(d, p)} size={10} empty="No approved property yet." columns={[
        { label: 'Property', wrap: true, sort: (r) => propertyTitle(r.x), cell: (r) => <To to={`properties/${r.x.id}`}>{propertyTitle(r.x)}</To> }, { label: 'Category', wrap: true, cell: (r) => <bdi>{r.u.name}</bdi> }, { label: 'Price', cell: (r) => <PriceLine p={activePrice(d.prices, r.u.id, today())} /> },
      ]} /></Panel>
      {may('review') ? <Panel title="Price submissions" flush><DataTable<Submission> rows={d.subs.filter((s) => s.partnerId === p.id && s.kind === 'price')} size={10} empty="No price submission yet." columns={subTable(d, false)} /></Panel>
        : <Panel title="Approved over time" flush><DataTable rows={past} size={10} empty="No approved price yet." columns={[{ label: 'Accommodation', wrap: true, cell: (x) => <bdi>{place(x)}</bdi> }, { label: 'Price per night', cell: (x) => <bdi>€ {x.price.nightly}</bdi> }, { label: 'From', sort: (x) => x.from, cell: (x) => day(x.from) }]} /></Panel>}
    </div>
  )
}
function Dates({ p, d }: V) {
  const list = units(d, p)
  const [pick, setPick] = useState(list[0]?.id ?? '')
  const now = list.find((x) => x.id === pick)
  const pending = now && d.subs.find((s) => s.kind === 'availability' && s.status === 'pending' && s.unitId === now.u.id)
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-5">
      <Panel title="Official calendar" note="Changes only when BHS approves an update.">{now ? <><div className="mb-5 max-w-xl"><Choice label="Room or apartment category" value={pick} options={list.map((x) => [x.id, `${propertyTitle(x.x)}${tx(', ')}${x.u.name}`] as const)} onValue={setPick} /></div><Availability key={pick} calendar={d.calendar} unitId={now.u.id} total={now.u.count} ranges={pending?.proposed.ranges} stays={d.requests.filter((r) => r.unitId === now.u.id && r.booking?.status === 'confirmed')} /></> : <p>{tx('No approved property yet.')}</p>}</Panel>
      {may('review') && <Panel title="Availability updates" flush><DataTable<Submission> rows={d.subs.filter((s) => s.partnerId === p.id && s.kind === 'availability')} size={10} empty="No availability update yet." columns={subTable(d, false)} /></Panel>}
    </div>
  )
}
const Requests = ({ p, d }: V) => <Panel title="Enquiries & bookings" flush><DataTable<StayRequest> rows={d.requests.filter((r) => r.partnerId === p.id)} size={10} empty="No stay request yet." columns={requestColumns(d, false)} /></Panel>
function Messages({ p, d }: V) {
  const [fresh, setFresh] = useState(false)
  return <Panel title="Messages" flush action={p.status !== 'suspended' && <Btn onClick={() => setFresh(true)}><Plus className="size-4" strokeWidth={1.75} aria-hidden />{tx('New conversation')}</Btn>}><DataTable<Talk> rows={d.talks.filter((t) => t.partnerId === p.id)} size={10} initial={{ by: 'Last message', down: true }} empty="No conversation yet." columns={[
    { label: 'Subject', wrap: true, sort: (t) => t.title, cell: (t) => <Link to={`${A}/messages/${t.id}`} className="font-semibold text-navy hover:underline"><bdi>{t.title}</bdi><Sub>{tx(TOPIC_NAMES[t.topic])}</Sub></Link> }, { label: 'Last message', sort: (t) => t.messages.at(-1)!.at, cell: (t) => time(t.messages.at(-1)!.at) }, { label: 'Unread', sort: unreadIn, cell: unreadIn },
    { label: 'Status', sort: (t) => t.status, cell: (t) => <Tag tone={t.status === 'open' ? 'info' : 'off'}>{t.status === 'open' ? 'Open' : 'Resolved'}</Tag> },
  ]} />{fresh && <StartTalk context={{ partnerId: p.id }} onClose={() => setFresh(false)} />}</Panel>
}
const Events = ({ p, d }: V) => <Panel title="Activity history" note="Nobody can change or delete it here." flush><History rows={d.audit.filter((a) => a.partnerId === p.id)} about={(a) => propertyTitle(d.properties.find((x) => x.id === a.propertyId))} /></Panel>

function Agreements({ p, d }: V) {
  const [form, setForm] = useState<Agreement | 'new'>()
  const edit = may('editAgreements')
  const list = d.agreements.filter((a) => a.partnerId === p.id)
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-5">
      <Panel title="Agreements" note="No commission, markup or payment rule is set in this tool. Write what BHS and the partner have agreed." action={edit && <Btn tone="primary" onClick={() => setForm('new')}><Plus className="size-4" strokeWidth={1.75} aria-hidden />{tx('Add an agreement')}</Btn>}>{!list.length && <p className="text-[0.95rem]">{tx('No agreement yet.')}</p>}
        {list.map((a) => <section key={a.id} className="border-t border-line py-5 first:border-0 first:pt-0"><div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="text-lg"><bdi>{a.title}</bdi></h3><p className="text-sm text-muted">{a.id}{tx(', ')}{tx(AGREEMENT_NAMES[a.status])}{a.from && `, ${tx('from {date}', { date: day(a.from) })}`}{a.to && `, ${tx('to {date}', { date: day(a.to) })}`}</p></div>{edit && <Btn onClick={() => setForm(a)}><Pencil className="size-4" strokeWidth={1.75} aria-hidden />{tx('Edit')}</Btn>}</div><div className="mt-3"><Facts rows={TERMS.map((t) => [TERM_NAMES[t], a.terms[t] ? <span dir="auto" className="whitespace-pre-line">{a.terms[t]}</span> : <span className="text-muted">{tx('To be defined by BHS')}</span>])} /></div>{a.file && <div className="mt-3"><FileLink f={a.file} /></div>}</section>)}
      </Panel>
      {form && <AgreementForm partnerId={p.id} name={nameOf(d, p.id)} a={form === 'new' ? undefined : form} onClose={() => setForm(undefined)} />}
    </div>
  )
}
function AgreementForm({ partnerId, name, a, onClose }: { partnerId: string; name: string; a?: Agreement; onClose: () => void }) {
  const done = useDone()
  const [v, setV] = useState({ title: a?.title ?? tx('Partnership agreement, {name}', { name }), status: a?.status ?? ('preparing' as Agreement['status']), from: a?.from ?? '', to: a?.to ?? '', terms: a?.terms ?? {}, file: a?.file })
  const [tried, setTried] = useState(false)
  const wrong = !!v.from && !!v.to && v.to < v.from
  const save = () => { setTried(true); if (!v.title.trim() || wrong) return; if (done(saveAgreement({ ...v, id: a?.id, partnerId, title: v.title.trim() }), 'Agreement saved.')) onClose() }
  return (
    <Modal wide title={a ? 'Edit the agreement' : 'Add an agreement'} onClose={onClose} footer={<><Btn onClick={onClose}>{tx('Cancel')}</Btn><Btn tone="primary" onClick={save}>{tx('Save')}</Btn></>}>
      <div className="space-y-5">
        <div className="grid gap-5 sm:grid-cols-2"><Input label="Title" value={v.title} maxLength={120} error={tried && !v.title.trim() ? 'Enter a title.' : undefined} onValue={(title) => setV({ ...v, title })} /><Choice label="Status" value={v.status} options={Object.entries(AGREEMENT_NAMES)} onValue={(s) => setV({ ...v, status: s as Agreement['status'] })} hint="The partner sees it as soon as it is shared." /><Input label="Start" type="date" value={v.from} onValue={(from) => setV({ ...v, from })} /><Input label="End" type="date" min={v.from} value={v.to} error={tried && wrong ? 'Choose a date after the start.' : undefined} onValue={(to) => setV({ ...v, to })} />
          {TERMS.map((t) => <Area key={t} label={TERM_NAMES[t]} value={v.terms[t] ?? ''} maxLength={1500} placeholder={tx('To be defined by BHS')} onValue={(x) => setV({ ...v, terms: { ...v.terms, [t]: x } })} />)}</div>
        <div className="flex flex-wrap items-center gap-3">{v.file && <><FileLink f={v.file} /><Btn tone="quiet" onClick={() => setV({ ...v, file: undefined })}>{tx('Remove the file')}</Btn></>}<FileButton label={v.file ? 'Replace the file' : 'Attach a file'} onDone={(f) => setV((x) => ({ ...x, file: f[0] ?? x.file }))} /></div>
      </div>
    </Modal>
  )
}
