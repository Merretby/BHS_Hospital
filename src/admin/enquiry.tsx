import { CalendarCheck, CircleX, FileCheck2, FileClock, Handshake, Mail, Send, type LucideIcon } from 'lucide-react'
import type { RequestStatus } from '../utils/requests'
import { STATUS_NAMES } from './roles'
import { tx } from './i18n'

export { STATUS_NAMES }
export const STATUS_ICONS: Record<RequestStatus, LucideIcon> = { new: Mail, review: FileClock, prepared: FileCheck2, quote: Send, accepted: Handshake, confirmed: CalendarCheck, cancelled: CircleX }
const TONE: Record<RequestStatus, string> = { new: 'bg-[#dfe9f2] text-navy', review: 'bg-[#f6ecd7] text-[#6b4715]', prepared: 'border border-[#d3b27a] bg-white text-[#6b4715]', quote: 'bg-[#ecd9b4] text-[#5a3b10]', accepted: 'border border-[#1d5636] bg-white text-[#1d5636]', confirmed: 'bg-[#dcefe3] text-[#1d5636]', cancelled: 'bg-[#eceeef] text-muted' }
export const RequestStatusDot = ({ status }: { status: RequestStatus }) => <span className={`inline-flex w-fit items-center whitespace-nowrap rounded-md px-2 py-0.5 text-sm font-semibold ${TONE[status]}`}>{tx(STATUS_NAMES[status])}</span>
