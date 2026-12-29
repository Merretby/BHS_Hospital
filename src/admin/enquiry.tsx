import type { RequestStatus } from '../utils/requests'
import { STATUS_NAMES } from './roles'
import { tx } from './i18n'

export { STATUS_NAMES }
const TONE: Record<RequestStatus, string> = { new: 'bg-[#dfe9f2] text-navy', review: 'bg-champagne-soft text-[#6b4715]', prepared: 'border border-champagne bg-white text-[#6b4715]', quote: 'bg-[#ecd9b4] text-[#5a3b10]', accepted: 'border border-[#1d5636] bg-white text-[#1d5636]', confirmed: 'bg-[#dcefe3] text-[#1d5636]', cancelled: 'bg-[#eceeef] text-muted' }
export const RequestStatusDot = ({ status }: { status: RequestStatus }) => <span className={`inline-flex w-fit items-center whitespace-nowrap rounded-md px-2 py-0.5 text-sm font-semibold ${TONE[status]}`}>{tx(STATUS_NAMES[status])}</span>
