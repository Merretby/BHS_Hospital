import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowDown, ArrowUp } from 'lucide-react'
import type { CategoryData } from '../cms/model'
import { getDoc } from '../cms/store'
import { fullNumber } from '../data/countries'
import { useI18n } from '../i18n'
import { loadRequests, STATUSES, type GuestRequest } from '../utils/requests'
import { tx } from './i18n'
import { categoryName } from './Categories'
import { useCms } from './core'
import { RequestStatusDot, STATUS_NAMES } from './enquiry'
import { docTitle } from './fields'
import { Avatar, Chips, Empty, Page, Panel, SearchBox, Table, td, th, time, tr, Toolbar } from './ui'

export const propertyOf = (r: GuestRequest) => (r.data.property ? (getDoc(`property:${r.data.property}`) ? docTitle(`property:${r.data.property}`) : tx('{name} (deleted)', { name: r.data.property })) : tx('No property chosen'))
export const categoryOf = (r: GuestRequest) => { const c = r.data.category && getDoc<CategoryData>(`category:${r.data.category}`); return c ? categoryName(c) : '' }
const SORTS = { received: (r: GuestRequest) => r.receivedAt, name: (r: GuestRequest) => r.data.fullName.toLowerCase(), arrival: (r: GuestRequest) => r.data.checkIn, guests: (r: GuestRequest) => r.data.adults + r.data.children, status: (r: GuestRequest) => STATUSES.indexOf(r.status), property: propertyOf }
type Sort = keyof typeof SORTS

export default function Enquiries() {
  useCms()
  const { date } = useI18n()
  const [params, setParams] = useSearchParams()
  const status = params.get('status') ?? 'all'
  const [q, setQ] = useState('')
  const [property, setProperty] = useState('')
  const [sort, setSort] = useState<{ by: Sort; down: boolean }>({ by: 'received', down: true })
  const all = loadRequests()
  const is = (r: GuestRequest, s: string) => s === 'all' || r.status === s || (s === 'pending' && (r.status === 'review' || r.status === 'quote'))
  const words = q.trim().toLowerCase()
  const key = SORTS[sort.by]
  const shown = all.filter((r) => is(r, status) && (!property || r.data.property === property) && (!words || `${r.reference} ${r.data.fullName} ${r.data.email} ${fullNumber(r.data.phoneCountry, r.data.phone)} ${r.data.organisation} ${propertyOf(r)}`.toLowerCase().includes(words)))
    .sort((a, b) => { const [x, y] = [key(a), key(b)]; return (x < y ? -1 : x > y ? 1 : 0) * (sort.down ? -1 : 1) })
  const head = (by: Sort, label: string) => (
    <th key={by} className={th} aria-sort={sort.by === by ? (sort.down ? 'descending' : 'ascending') : 'none'}><button type="button" className="inline-flex min-h-8 items-center gap-1.5 whitespace-nowrap font-semibold hover:underline" onClick={() => setSort({ by, down: sort.by === by ? !sort.down : by === 'received' })}>{tx(label)}{sort.by === by && (sort.down ? <ArrowDown className="size-3.5" aria-hidden /> : <ArrowUp className="size-3.5" aria-hidden />)}</button></th>
  )
  return (
    <Page title="Enquiries" lead="Requests sent from this browser, with six invented samples.">
      <Panel flush>
        <Toolbar>
          <SearchBox label="Name, reference or email" value={q} onValue={setQ} />
          <select aria-label={tx('Property')} className="field h-10 text-[0.95rem] sm:w-64" value={property} onChange={(e) => setProperty(e.target.value)}><option value="">{tx('All properties')}</option>{[...new Set(all.map((r) => r.data.property).filter(Boolean))].map((p) => <option key={p} value={p}>{propertyOf(all.find((r) => r.data.property === p)!)}</option>)}</select>
          <select aria-label={tx('Sort')} className="field h-10 text-[0.95rem] md:hidden" value={sort.by} onChange={(e) => setSort({ by: e.target.value as Sort, down: e.target.value === 'received' })}><option value="received">{tx('Newest first')}</option><option value="arrival">{tx('Check-in date')}</option><option value="name">{tx('Client name')}</option><option value="status">{tx('Status')}</option></select>
          <Chips label="Status" value={status} onChange={(s) => setParams(s === 'all' ? {} : { status: s }, { replace: true })} options={[['all', 'All', all.length] as const, ...STATUSES.map((s) => [s as string, tx(STATUS_NAMES[s]), all.filter((r) => r.status === s).length] as const), ...(status === 'pending' ? [['pending', 'Pending', all.filter((r) => is(r, 'pending')).length] as const] : [])]} />
        </Toolbar>
        <Table head={<>{head('name', 'Client')}<th className={th}>{tx('Contact')}</th>{head('property', 'Accommodation')}{head('arrival', 'Dates')}{head('guests', 'Guests')}{head('received', 'Received')}{head('status', 'Status')}</>}>
          {shown.map((r) => (
            <tr key={r.reference} className={tr}>
              <td className={td}><Link to={`/admin/enquiries/${r.reference}`} className="group flex items-center gap-3"><Avatar name={r.data.fullName} /><span><span className="block font-semibold text-navy group-hover:underline"><bdi>{r.data.fullName || tx('No name')}</bdi></span><span className="text-sm text-muted">{r.reference}</span></span></Link></td>
              <td className={`${td} text-sm`}><span className="block break-all">{r.data.email}</span>{r.data.phone && <bdi dir="ltr" className="whitespace-nowrap">{fullNumber(r.data.phoneCountry, r.data.phone)}</bdi>}</td>
              <td className={td}>{propertyOf(r)}{categoryOf(r) && <span className="block text-sm text-muted">{categoryOf(r)}</span>}</td>
              <td className={`${td} text-sm md:whitespace-nowrap`}>{date(r.data.checkIn)}<span className="md:block"> {r.data.checkOut ? tx('to {date}', { date: date(r.data.checkOut) }) : tx('open departure')}</span></td>
              <td className={`${td} tabular-nums`}><span className="md:hidden">{tx('Guests:')} </span>{r.data.adults + r.data.children}</td>
              <td className={`${td} text-sm`}>{time(r.receivedAt)}</td>
              <td className={td}><RequestStatusDot status={r.status} /></td>
            </tr>
          ))}
        </Table>
        {!shown.length && <Empty>{tx('No enquiry matches. Change the search or the filters.')}</Empty>}
      </Panel>
    </Page>
  )
}
