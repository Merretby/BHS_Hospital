import type { ReactNode } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import '../../partners/texts'
import type { Right } from '../../partners/model'
import Approvals, { ApprovalDetail } from './Approvals'
import Directory from './Directory'
import { A, NeedRight } from './kit'
import Messages, { Notices } from './Messages'
import Overview from './Overview'
import PartnerDetail from './PartnerDetail'
import Properties, { PropertyDetail } from './Properties'
import Requests, { RequestDetail } from './Requests'

const PAGES: [string | undefined, Right, ReactNode][] = [
  [undefined, 'approved', <Overview />], ['directory', 'partners', <Directory />], ['directory/:id/:tab?', 'partners', <PartnerDetail />], ['approvals', 'review', <Approvals />], ['approvals/:id', 'review', <ApprovalDetail />],
  ['properties', 'approved', <Properties />], ['properties/:id', 'approved', <PropertyDetail />], ['requests', 'requests', <Requests />], ['requests/:id', 'requests', <RequestDetail />], ['messages/:id?', 'bookingTalks', <Messages />], ['notifications', 'bookingTalks', <Notices />],
]
/** Each address checks the right of the person, not only the menu. */
export default function Partners() {
  return <Routes>{PAGES.map(([path, right, page]) => <Route key={path ?? '-'} index={!path as false} path={path} element={<NeedRight right={right}>{page}</NeedRight>} />)}<Route path="*" element={<Navigate to={A} replace />} /></Routes>
}
