import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ExternalLink, Pencil } from 'lucide-react'
import { getDoc } from '../../cms/store'
import { LANG_NAMES } from '../../i18n'
import { LIVE } from '../../i18n/dicts'
import type { AreaId, Lang } from '../../types'
import { DataTable, Facts, Sub } from '../../clients/parts'
import { day, today } from '../../clients/schema'
import { can } from '../core'
import { adminLang, count, tx } from '../i18n'
import { abtn, Btn, Chips, Choice, Empty, Modal, Page, Panel, SearchBox, Tick } from '../ui'
import { approvedProperties, may, move, publishProperty, staffDb } from '../../partners/access'
import { src } from '../../partners/files'
import { PROPERTY_STATUS_NAMES, PROPERTY_STATUSES, type Property, type PropertyStatus, type Submission } from '../../partners/model'
import { Availability, ContentView, Hint, History, kindLabel, PriceLine, PriceView, PropertyTag, UnitList } from '../../partners/parts'
import { activePrice, comingPrice } from '../../partners/rules'
import { contentOf, propertyTitle } from '../../partners/store'
import { AREAS } from '../../utils/criteria'
import { slugFor } from '../../partners/site'
import { subTable } from './Approvals'
import { A, Discuss, HOME, NeedRight, nameOf, Reason, To, useDone, type Records } from './kit'
import { NotesPanel } from './Notes'

const Shot = ({ id }: { id?: string }) => { const s = id ? src(id) : ''; return s ? <img src={s} alt="" className="h-12 w-16 shrink-0 rounded-md object-cover" loading="lazy" /> : <span className="h-12 w-16 shrink-0 rounded-md bg-champagne-soft" aria-hidden /> }
type Row = Pick<Property, 'id' | 'status' | 'live' | 'draft'> & { partnerId?: string }
export const propertyColumns = (d?: Records) => [
  { label: 'Property', wrap: true, sort: (p: Row) => propertyTitle(p as Property), cell: (p: Row) => <Link to={`${A}/properties/${p.id}`} className="flex items-center gap-3 font-semibold text-navy hover:underline"><Shot id={contentOf(p as Property)?.cover || contentOf(p as Property)?.photos[0]?.id} /><span className="min-w-0"><bdi>{propertyTitle(p as Property)}</bdi><Sub>{p.id}</Sub></span></Link> },
  { label: 'Type', wrap: true, sort: (p: Row) => kindLabel(contentOf(p as Property)), cell: (p: Row) => kindLabel(contentOf(p as Property)) },
  d && { label: 'Partner', wrap: true, sort: (p: Row) => nameOf(d, p.partnerId!), cell: (p: Row) => <To to={`directory/${p.partnerId}`}>{nameOf(d, p.partnerId!)}</To> },
  { label: 'City', sort: (p: Row) => contentOf(p as Property)?.fields.city ?? '', cell: (p: Row) => <bdi>{contentOf(p as Property)?.fields.city}</bdi> },
  { label: 'Categories', sort: (p: Row) => contentOf(p as Property)?.units.length ?? 0, cell: (p: Row) => contentOf(p as Property)?.units.length ?? 0 },
  { label: 'Status', sort: (p: Row) => PROPERTY_STATUSES.indexOf(p.status), cell: (p: Row) => <PropertyTag status={p.status} /> },
]
export default function Properties() {
  const [status, setStatus] = useState<PropertyStatus | ''>('')
  const [q, setQ] = useState('')
  const full = may('partners')
  const d = staffDb()
  // A draft belongs to the partner until it is sent
  const all: Row[] = full ? d.properties.filter((p) => p.status !== 'draft') : approvedProperties()
  const words = q.trim().toLowerCase()
  const shown = all.filter((p) => (!status || p.status === status) && (!words || `${p.id} ${propertyTitle(p as Property)} ${contentOf(p as Property)?.fields.city} ${full ? nameOf(d, p.partnerId!) : ''}`.toLowerCase().includes(words)))
  return (
    <Page title="Partner properties" crumbs={[HOME]} lead={full ? 'Properties submitted by partners. Only BHS puts them on the website.' : 'Approved texts and photos of partner properties, to read only.'}>
      <Panel flush>
        <div className="flex flex-wrap items-center gap-3 px-5 pb-3 pt-1"><SearchBox label="Search a property" value={q} onValue={setQ} /><Chips label="Status" value={status} onChange={setStatus} options={[['', 'All', all.length], ...PROPERTY_STATUSES.filter((s) => all.some((p) => p.status === s)).map((s) => [s, PROPERTY_STATUS_NAMES[s], all.filter((p) => p.status === s).length] as const)]} /></div>
        <DataTable<Row> rows={shown} size={10} empty={all.length ? 'No property matches.' : 'No partner property yet.'} columns={propertyColumns(full ? d : undefined)} />
      </Panel>
    </Page>
  )
}

function Publish({ p, onClose }: { p: Property; onClose: () => void }) {
  const done = useDone()
  const [area, setArea] = useState<AreaId | ''>('')
  const [lang, setLang] = useState<Lang>('fr')
  const [genuine, setGenuine] = useState(false)
  const [tried, setTried] = useState(false)
  const again = !!p.slug
  const c = LIVE[adminLang()].c
  const save = () => { setTried(true); if (!area || (p.live!.photos.length > 0 && !genuine)) return; if (done(publishProperty(p.id, { area, lang, genuine }), 'Published on the website.')) onClose() }
  return (
    <Modal title="Publish on the website" onClose={onClose} footer={<><Btn onClick={onClose}>{tx('Cancel')}</Btn><Btn tone="primary" onClick={save}>{tx('Publish')}</Btn></>}>
      <div className="space-y-5">
        <p>{tx(again ? 'The property comes back on the website with its approved information.' : 'The property gets its own page and appears in the search. Prices, availability and the partner’s contact details are never shown.')}</p>
        <Choice label="Neighbourhood on the website" value={area} options={[['', 'Choose'], ...AREAS.map((a) => [a, c.areas[a].name] as const)]} onValue={(a) => setArea(a as AreaId)} error={tried && !area ? 'Choose the neighbourhood.' : undefined} />
        <Choice label="Language of the partner’s texts" value={lang} options={(['fr', 'en', 'ar'] as Lang[]).map((l) => [l, LANG_NAMES[l]] as const)} onValue={(l) => setLang(l as Lang)} hint="Add the other languages in Translations. Until then, visitors see this one." />
        {p.live!.photos.length > 0 && <div><Tick label="BHS has checked that the photos show this property and may be used" checked={genuine} onChange={setGenuine} />{tried && !genuine && <p role="alert" className="mt-1 text-sm text-error">{tx('Confirm the photos before you publish.')}</p>}</div>}
      </div>
    </Modal>
  )
}

export function PropertyDetail() {
  const { id } = useParams()
  const d = staffDb()
  const [dialog, setDialog] = useState<'publish' | 'off' | 'suspend'>()
  const done = useDone()
  const full = may('partners')
  const p = full ? d.properties.find((x) => x.id === id && x.status !== 'draft') : (approvedProperties().find((x) => x.id === id) as Property | undefined)
  const crumbs: [string, string][] = [HOME, ['Partner properties', `${A}/properties`]]
  if (!p) return <NeedRight right="approved"><Page title="Property not found" crumbs={crumbs}><Panel><p>{tx('It does not exist, or your role cannot open it.')}</p></Panel></Page></NeedRight>
  const c = contentOf(p)!
  const review = may('review')
  const partner = d.partners.find((x) => x.id === p.partnerId)
  const subs = d.subs.filter((s) => s.propertyId === p.id)
  const waiting = subs.filter((s) => s.status === 'pending')
  const site = p.slug && getDoc(`property:${p.slug}`) ? p.slug : undefined
  const canPublish = review && !!p.live && (p.status === 'approved' || p.status === 'unpublished')
  return (
    <Page title={propertyTitle(p)} crumbs={crumbs} lead={<span className="flex flex-wrap items-center gap-3"><PropertyTag status={p.status} /><span>{kindLabel(c)}{tx(', ')}{p.id}</span></span>} actions={<>
      {p.status === 'published' && site && <a href={`/fr/accommodation/${site}`} target="_blank" rel="noopener" className={abtn()}><ExternalLink className="size-4" strokeWidth={1.75} aria-hidden />{tx('View on the website')}</a>}
      {site && can('properties') && <Link to={`/admin/properties/${site}`} className={abtn()}><Pencil className="size-4" strokeWidth={1.75} aria-hidden />{tx('Edit the web page')}</Link>}
      {full && partner && <Discuss context={{ partnerId: p.partnerId, topic: may('talks') ? 'property' : 'booking', title: propertyTitle(p), propertyId: p.id }} />}
      {canPublish && <Btn tone="primary" disabled={partner?.status !== 'approved'} title={partner?.status !== 'approved' ? tx('The partner has to be approved first.') : undefined} onClick={() => setDialog('publish')}>{tx('Publish')}</Btn>}
      {review && p.status === 'published' && <Btn onClick={() => setDialog('off')}>{tx('Unpublish')}</Btn>}
      {review && p.live && p.status !== 'suspended' && <Btn tone="danger" onClick={() => setDialog('suspend')}>{tx('Suspend')}</Btn>}
      {review && p.status === 'suspended' && <Btn tone="primary" onClick={() => done(move(p.id, 'approved', ''), 'Suspension lifted. The property is not on the website: publish it when it is ready.')}>{tx('Lift the suspension')}</Btn>}
    </>}>
      <div className="mb-5 grid gap-3 empty:hidden">
        {p.reason && <Hint tone="bad" title="Reason given to the partner"><p dir="auto">{p.reason}</p></Hint>}
        {waiting.map((s) => <Hint key={s.id} tone="wait"><p className="flex flex-wrap items-center justify-between gap-3"><span>{tx('Something waits for a decision about this property.')}</span><Link to={`${A}/approvals/${s.id}`} className="font-semibold underline">{tx('Review {id}', { id: s.id })}</Link></p></Hint>)}
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-5 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="grid min-w-0 gap-5">
          <ContentView c={c} open={full} />
          {full && p.live ? <Offers p={p} d={d} /> : <Panel title="Rooms & units" flush><UnitList c={c} /></Panel>}
          {review && <Panel title="Submissions" flush><DataTable<Submission> rows={subs} size={8} empty="No submission yet." columns={subTable(d, false)} /></Panel>}
        </div>
        <div className="grid min-w-0 gap-5">
          {full && <Panel title="Partner"><Facts one rows={[['Name', <To to={`directory/${p.partnerId}`}>{nameOf(d, p.partnerId)}</To>], ['Submitted on', day(p.createdAt)], ['Web page', site && p.status === 'published' ? <bdi dir="ltr" className="break-all">{`/accommodation/${slugFor(p)}`}</bdi> : tx('Not on the website')]]} /></Panel>}
          {may('history') && <Panel title="Activity history" flush><History rows={d.audit.filter((a) => a.propertyId === p.id)} /></Panel>}
          {full && <NotesPanel partnerId={p.partnerId} propertyId={p.id} />}
        </div>
      </div>
      {dialog === 'publish' && <Publish p={p} onClose={() => setDialog(undefined)} />}
      {dialog === 'off' && <Reason title="Take it off the website?" text="Visitors no longer see the property. Its approved information, prices and calendar are kept." confirm="Unpublish" onDone={(r) => done(move(p.id, 'unpublished', r), 'Unpublished.')} onClose={() => setDialog(undefined)} />}
      {dialog === 'suspend' && <Reason danger title="Suspend this property?" text="It leaves the website, and the partner cannot propose prices, dates or changes for it. Confirmed bookings stay confirmed." confirm="Suspend" onDone={(r) => done(move(p.id, 'suspended', r), 'Property suspended.')} onClose={() => setDialog(undefined)} />}
    </Page>
  )
}
/** Official prices and calendar of each category. Read only: they change through the approval centre. */
function Offers({ p, d }: { p: Property; d: Records }) {
  const units = p.live!.units
  const [unitId, setUnit] = useState(units[0]?.id ?? '')
  const u = units.find((x) => x.id === unitId)
  if (!u) return <Panel title="Rooms & units"><Empty>No category yet.</Empty></Panel>
  const now = activePrice(d.prices, u.id, today())
  const next = comingPrice(d.prices, u.id, today())
  const pending = d.subs.find((s) => s.unitId === u.id && s.kind === 'availability' && s.status === 'pending')
  return (
    <Panel title="Rooms & units" note="Prices and dates approved by BHS. They are never shown on the website.">
      <Chips label="Category" value={u.id} onChange={setUnit} options={units.map((x) => [x.id, <bdi>{x.name}</bdi>] as const)} />
      <Facts rows={[['Number of units', count('unit', Number(u.count) || 0)], ['Maximum guests', u.guests], ['Beds', u.beds], ['Approved price', <PriceLine p={now} />], ...(next ? [['Approved, not yet in force', <><bdi>€ {next.price.nightly}</bdi> {tx('from {date}', { date: day(next.from) })}</>] as [string, React.ReactNode]] : [])]} />
      {now && <details className="mt-4 border-t border-line pt-3"><summary className="cursor-pointer text-[0.95rem] font-semibold text-navy">{tx('All price details')}</summary><div className="mt-3 max-w-lg"><PriceView price={now.price} /></div></details>}
      <div className="mt-5 border-t border-line pt-5"><Availability key={u.id} calendar={d.calendar} unitId={u.id} total={u.count} ranges={pending?.proposed.ranges} stays={d.requests.filter((r) => r.unitId === u.id && r.booking?.status === 'confirmed')} /></div>
    </Panel>
  )
}
