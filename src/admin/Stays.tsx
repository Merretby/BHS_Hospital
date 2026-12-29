import type { GuestRequest, RequestStatus } from '../utils/requests'
import { photoOf } from './Charts'
import { propertyOf } from './Enquiries'
import { RequestStatusDot, STATUS_ICONS, STATUS_NAMES } from './enquiry'
import { Thumb } from './photos'
import { Timeline, type Look } from './Timeline'
import { Avatar } from './ui'

/** Same colours as the status badges. Only a confirmed stay is a solid bar. */
const LOOKS: Record<Exclude<RequestStatus, 'cancelled'>, Look> = {
  new: { bar: 'border-[#a9c3da] bg-[#dfe9f2] text-navy', badge: 'bg-[#2f5d86] text-white', icon: STATUS_ICONS.new, name: STATUS_NAMES.new },
  review: { bar: 'border-[#e3cd9f] bg-[#f6ecd7] text-[#5a3b10]', badge: 'bg-[#a06d1c] text-white', icon: STATUS_ICONS.review, name: STATUS_NAMES.review },
  prepared: { bar: 'border-[#c9a566] bg-white text-[#5a3b10]', badge: 'bg-[#a06d1c] text-white', icon: STATUS_ICONS.prepared, name: STATUS_NAMES.prepared },
  quote: { bar: 'border-[#d3b27a] bg-[#ecd9b4] text-[#5a3b10]', badge: 'bg-[#6b4715] text-white', icon: STATUS_ICONS.quote, name: STATUS_NAMES.quote },
  accepted: { bar: 'border-[#1d5636] bg-white text-[#1d5636]', badge: 'bg-[#1d5636] text-white', icon: STATUS_ICONS.accepted, name: STATUS_NAMES.accepted },
  confirmed: { bar: 'border-[#1d5636] bg-[#1d5636] text-white', badge: 'bg-white text-[#1d5636]', icon: STATUS_ICONS.confirmed, name: STATUS_NAMES.confirmed, legend: 'bg-[#1d5636]! text-white!' },
}
/** Requested stays. A bar is a request, never a reservation, until BHS confirms it. */
export const Stays = ({ requests }: { requests: GuestRequest[] }) => (
  <Timeline title="Requested stays" note="The next nine weeks. A request is not a reservation until BHS confirms it in writing." empty="No stay is requested for the next nine weeks." looks={LOOKS} more={{ to: '/admin/enquiries', text: '{n} more in Enquiries' }}
    stays={requests.filter((r) => r.status !== 'cancelled').map((r) => ({
      id: r.reference, to: `/admin/enquiries/${r.reference}`, name: r.data.fullName || r.reference, place: propertyOf(r), checkIn: r.data.checkIn, checkOut: r.data.checkOut, state: r.status, tag: <RequestStatusDot status={r.status} />,
      photo: (size) => (photoOf(r) ? <Thumb id={photoOf(r)} className={`${size} shrink-0 rounded-lg`} /> : <Avatar name={r.data.fullName} className={`${size}! rounded-lg!`} />),
    }))} />
)
