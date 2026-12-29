import { Link } from 'react-router-dom'
import { subDays } from 'date-fns'
import type { PropertyData } from '../cms/model'
import { getDoc } from '../cms/store'
import { toISO } from '../utils/dates'
import { STATUSES, type GuestRequest } from '../utils/requests'
import { propertyOf } from './Enquiries'
import { RequestStatusDot, STATUS_ICONS, STATUS_NAMES } from './enquiry'
import { ArrivalCard, ArrivalsPanel, CountPanel, DonutPanel, LinePanel, More, WeeksPanel } from './graphs'
import { count, tx } from './i18n'
import { Thumb } from './photos'
import { abtn, Avatar } from './ui'

/** Everything here is counted from the requests of this browser. Nothing is estimated. */
type Props = { requests: GuestRequest[] }
export const photoOf = (r: GuestRequest) => { const d = getDoc<PropertyData>(`property:${r.data.property}`)?.value.data; return d?.hero || d?.photos[0]?.id || '' }
const name = (r: GuestRequest) => r.data.fullName || r.reference
const pageOf = (r: GuestRequest) => `/admin/enquiries/${r.reference}`

const DAYS = 14
export function Received({ requests }: Props) {
  const rows = Array.from({ length: DAYS }, (_, i) => { const d = toISO(subDays(new Date(), DAYS - 1 - i)); return { d, n: requests.filter((r) => toISO(new Date(r.receivedAt)) === d).length } })
  return <LinePanel title="Enquiries received" note="The last 14 days" value={rows.reduce((n, r) => n + r.n, 0)} rows={rows} mark={DAYS - 1} />
}

export const ByStatus = ({ requests }: Props) => <CountPanel title="Enquiries by status" action={<Link to="/admin/enquiries" className="text-sm font-semibold text-navy hover:underline">{tx('{n} in total', { n: requests.length })}</Link>} rows={STATUSES.map((s) => ({ key: s, to: `/admin/enquiries?status=${s}`, icon: STATUS_ICONS[s], label: STATUS_NAMES[s], n: requests.filter((r) => r.status === s).length }))} />

const coming = (requests: GuestRequest[]) => requests.filter((r) => r.status !== 'cancelled' && r.data.checkIn >= toISO(new Date())).sort((a, b) => a.data.checkIn.localeCompare(b.data.checkIn))

/** Until BHS confirms it, it is a request: the status says so. */
export function NextArrival({ requests }: Props) {
  const r = coming(requests)[0]
  if (!r) return null
  return <ArrivalCard to={pageOf(r)} photo={<Thumb id={photoOf(r) || 'brussels-cinquantenaire'} className="h-36 w-full sm:h-full sm:max-h-52" />} name={name(r)} place={propertyOf(r)} tag={<RequestStatusDot status={r.status} />} checkIn={r.data.checkIn} checkOut={r.data.checkOut} />
}

export function Answered({ requests }: Props) {
  const waiting = requests.filter((r) => r.status === 'new').length
  return <DonutPanel title="Enquiries handled" done={requests.length - waiting} all={requests.length} text={waiting ? count('newEnquiry', waiting) : 'Nothing is waiting for you.'} action={waiting > 0 && <Link to="/admin/enquiries?status=new" className={abtn('primary', 'mt-3')}>{tx('Answer them')}</Link>} />
}

export const GuestsByWeek = ({ requests }: Props) => <WeeksPanel title="Guests by week" note="Guests in the requested stays, without the cancelled ones." total={(from, to) => requests.filter((r) => r.status !== 'cancelled' && r.data.checkIn && r.data.checkIn < to && (!r.data.checkOut || r.data.checkOut > from)).reduce((n, r) => n + r.data.adults + r.data.children, 0)} />

export const Arrivals = ({ requests }: Props) => <ArrivalsPanel empty="No arrival is requested." more={<More to="/admin/enquiries" label="All enquiries" />} list={coming(requests).map((r) => ({ id: r.reference, to: pageOf(r), date: r.data.checkIn, name: name(r), photo: photoOf(r) ? <Thumb id={photoOf(r)} className="size-14 shrink-0 rounded-lg" /> : <Avatar name={r.data.fullName} className="size-14! rounded-lg!" />, tag: <RequestStatusDot status={r.status} /> }))} />
