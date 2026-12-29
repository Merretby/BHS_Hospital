import { useState, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { MessageSquare } from 'lucide-react'
import { tx } from '../i18n'
import { currentUser } from '../core'
import { abtn, Area, Btn, Choice, Input, Modal, Page, Panel, Tick, useUi } from '../ui'
import { may, staffDb, startTalk } from '../../partners/access'
import { FULL } from '../../partners/files'
import { TOPIC_NAMES, TOPICS, type FileRef, type Right, type Topic } from '../../partners/model'
import { FileButton, FileLink } from '../../partners/parts'
import { partnerName, propertyTitle, unitOf } from '../../partners/store'

export const A = '/admin/partners'
export const HOME: [string, string] = ['Accommodation partners', A]
export type Records = ReturnType<typeof staffDb>
/** The page itself refuses, whatever the menu shows. Actions check the right once more. */
export function NeedRight({ right, children }: { right: Right; children: ReactNode }) {
  if (may(right)) return children
  return <Page title="No access"><Panel><p>{tx('Your role does not include this section. A Super Admin can change your permissions.')}</p><Link to="/admin" className={abtn('primary', 'mt-4')}>{tx('Back to the dashboard')}</Link></Panel></Page>
}
export const REFUSED = 'This was not saved. Your role does not allow it, the status has changed, or the browser’s storage is full.'
export function useDone() {
  const { toast } = useUi()
  return (ok: boolean, text: string) => { toast(ok ? text : REFUSED, !ok); return ok }
}
export const nameOf = (d: Records, id: string) => partnerName(d.partners.find((p) => p.id === id)) || id
export const placeOf = (d: Records, propertyId?: string, unitId?: string) => { const p = d.properties.find((x) => x.id === propertyId); return [propertyTitle(p), unitOf(p, unitId)?.name].filter(Boolean).join(', ') }
export const To = ({ to, children }: { to: string; children: ReactNode }) => <Link to={`${A}/${to}`} className="font-semibold text-navy hover:underline"><bdi>{children}</bdi></Link>

export interface Context { partnerId: string; topic: Topic; title: string; propertyId?: string; subId?: string; requestId?: string }
export function StartTalk({ context, onClose }: { context?: Partial<Context>; onClose: () => void }) {
  const d = staffDb()
  const navigate = useNavigate()
  const { toast } = useUi()
  // A Reservations Manager writes about bookings only
  const topics = may('talks') ? TOPICS : (['booking'] as const)
  const [partnerId, setPartner] = useState(context?.partnerId ?? '')
  const [topic, setTopic] = useState<Topic>(context?.topic && (topics as readonly Topic[]).includes(context.topic) ? context.topic : topics[0])
  const [propertyId, setProperty] = useState(context?.propertyId ?? '')
  const [title, setTitle] = useState(context?.title ?? '')
  const [text, setText] = useState('')
  const [files, setFiles] = useState<FileRef[]>([])
  const [ask, setAsk] = useState(false)
  const [tried, setTried] = useState(false)
  const own = d.properties.filter((p) => p.partnerId === partnerId)
  const send = () => {
    setTried(true)
    if (!partnerId || !title.trim() || !text.trim()) return
    const id = startTalk({ partnerId, topic, title, text, files, ask, propertyId: propertyId || undefined, subId: context?.subId, requestId: context?.requestId })
    if (!id) return toast(FULL, true)
    onClose()
    navigate(`${A}/messages/${id}`)
  }
  return (
    <Modal title="Write to a partner" onClose={onClose} footer={<><Btn onClick={onClose}>{tx('Cancel')}</Btn><Btn tone="primary" onClick={send}>{tx('Send')}</Btn></>}>
      <div className="space-y-5">
        {!context?.partnerId && <Choice label="Partner" value={partnerId} error={tried && !partnerId ? 'Choose a partner.' : undefined} options={[['', 'Choose'], ...d.partners.filter((p) => p.status !== 'suspended').map((p) => [p.id, partnerName(p)] as const)]} onValue={(x) => { setPartner(x); setProperty('') }} />}
        {!context?.topic && <div className="grid gap-5 sm:grid-cols-2"><Choice label="Topic" value={topic} options={topics.map((t) => [t, TOPIC_NAMES[t]] as const)} onValue={(t) => setTopic(t as Topic)} /><Choice label="Related property" value={propertyId} options={[['', 'None'], ...own.map((p) => [p.id, propertyTitle(p)] as const)]} onValue={setProperty} /></div>}
        <Input label="Subject" value={title} maxLength={120} onValue={setTitle} error={tried && !title.trim() ? 'Enter a subject.' : undefined} />
        <Area label="Your message" value={text} maxLength={2000} onValue={setText} error={tried && !text.trim() ? 'Write your message.' : undefined} hint="Do not give the name or the contact details of a client." />
        <Tick label="Ask for a clarification" checked={ask} onChange={setAsk} />
        <div className="flex flex-wrap items-center gap-2">{files.map((f) => <FileLink key={f.id} f={f} />)}<FileButton many label="Attach a file" onDone={(f) => setFiles([...files, ...f])} /></div>
      </div>
    </Modal>
  )
}
export function Discuss({ context }: { context: Context }) {
  const [open, setOpen] = useState(false)
  const d = staffDb()
  const talk = d.talks.find((t) => t.partnerId === context.partnerId && (context.subId ? t.subId === context.subId : context.requestId ? t.requestId === context.requestId : t.propertyId === context.propertyId && !t.subId && !t.requestId))
  const icon = <MessageSquare className="size-4" strokeWidth={1.75} aria-hidden />
  if (!may('talks') && context.topic !== 'booking') return null
  if (talk) return <Link to={`${A}/messages/${talk.id}`} className={abtn()}>{icon}{tx('Open the conversation')}</Link>
  // Someone who is suspended cannot read messages
  if (d.partners.find((p) => p.id === context.partnerId)?.status === 'suspended') return null
  return <><Btn onClick={() => setOpen(true)}>{icon}{tx('Write to the partner')}</Btn>{open && <StartTalk context={context} onClose={() => setOpen(false)} />}</>
}
/** A decision that needs a reason. */
export function Reason({ title, text, confirm, danger, extra, onDone, onClose }: { title: string; text: string; confirm: string; danger?: boolean; extra?: ReactNode; onDone: (reason: string) => boolean; onClose: () => void }) {
  const [reason, setReason] = useState('')
  const [tried, setTried] = useState(false)
  return <Modal title={title} onClose={onClose} footer={<><Btn onClick={onClose}>{tx('Cancel')}</Btn><Btn tone={danger ? 'danger' : 'primary'} onClick={() => { setTried(true); if (reason.trim() && onDone(reason)) onClose() }}>{tx(confirm)}</Btn></>}><div className="space-y-4"><p>{tx(text)}</p><Area label="Reason, shown to the partner" value={reason} maxLength={800} onValue={setReason} error={tried && !reason.trim() ? 'Give a reason. The partner reads it.' : undefined} />{extra}</div></Modal>
}
export const me = () => currentUser()!
