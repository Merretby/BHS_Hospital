import { useState, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, MessageSquare } from 'lucide-react'
import { tx } from '../admin/i18n'
import { Area, abtn, Btn, Choice, Input, Modal, useUi } from '../admin/ui'
import { FULL } from '../partners/files'
import { TOPIC_NAMES, TOPICS, type FileRef, type Topic } from '../partners/model'
import { FileButton, FileLink } from '../partners/parts'
import { openTalk, type PartnerView } from '../partners/portal'

export const P = '/espace-partenaire'
export interface Screen { v: PartnerView }
export function Title({ title, lead, back, action }: { title: string; lead?: ReactNode; back?: [string, string]; action?: ReactNode }) {
  return (
    <div className="mb-6">
      {back && <Link to={`${P}/${back[0]}`} className="mb-1 inline-flex min-h-9 items-center gap-2 text-sm font-semibold text-navy hover:underline"><ArrowLeft className="size-4 rtl:-scale-x-100" strokeWidth={1.75} aria-hidden />{tx(back[1])}</Link>}
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3"><div className="min-w-0"><h1 className="text-[1.6rem] sm:text-[1.85rem]"><bdi>{tx(title)}</bdi></h1>{lead && <div className="mt-1.5 max-w-3xl text-[0.95rem]">{typeof lead === 'string' ? tx(lead) : lead}</div>}</div>{action && <div className="flex flex-wrap gap-2">{action}</div>}</div>
    </div>
  )
}
export const Go = ({ to, tone, children }: { to: string; tone?: 'primary' | 'outline' | 'quiet'; children: ReactNode }) => <Link to={`${P}/${to}`} className={abtn(tone)}>{children}</Link>
/** Messages of the store: true worked, false was refused by a rule or by a full browser storage. */
export function useDone() {
  const { toast } = useUi()
  return (ok: boolean, text: string) => { toast(ok ? text : REFUSED, !ok); return ok }
}
export const REFUSED = 'This was not saved. BHS may have changed the status in the meantime, or the browser’s storage is full.'

export interface Context { topic: Topic; title: string; propertyId?: string; subId?: string; requestId?: string }
export function NewTalk({ context, onClose }: { context?: Context; onClose: () => void }) {
  const navigate = useNavigate()
  const { toast } = useUi()
  const [topic, setTopic] = useState<Topic>(context?.topic ?? 'general')
  const [title, setTitle] = useState(context?.title ?? '')
  const [text, setText] = useState('')
  const [files, setFiles] = useState<FileRef[]>([])
  const [tried, setTried] = useState(false)
  const send = () => {
    setTried(true)
    if (!title.trim() || !text.trim()) return
    const id = openTalk({ ...context, topic, title: title.trim(), text: text.trim(), files })
    if (!id) return toast(FULL, true)
    onClose()
    navigate(`${P}/messages/${id}`)
  }
  return (
    <Modal title="Write to BHS" onClose={onClose} footer={<><Btn onClick={onClose}>{tx('Cancel')}</Btn><Btn tone="primary" onClick={send}>{tx('Send')}</Btn></>}>
      <div className="space-y-5">
        {!context && <Choice label="Topic" value={topic} options={TOPICS.map((t) => [t, TOPIC_NAMES[t]] as const)} onValue={(t) => setTopic(t as Topic)} />}
        <Input label="Subject" value={title} maxLength={120} onValue={setTitle} error={tried && !title.trim() ? 'Enter a subject.' : undefined} />
        <Area label="Your message" value={text} maxLength={2000} onValue={setText} error={tried && !text.trim() ? 'Write your message.' : undefined} />
        <div className="flex flex-wrap items-center gap-2">{files.map((f) => <FileLink key={f.id} f={f} />)}<FileButton many label="Attach a file" onDone={(f) => setFiles([...files, ...f])} /></div>
      </div>
    </Modal>
  )
}
/** Opens the conversation about this item, or starts one. */
export function Discuss({ v, context, label = 'Discuss with BHS' }: Screen & { context: Context; label?: string }) {
  const [open, setOpen] = useState(false)
  const talk = v.talks.find((t) => (context.subId ? t.subId === context.subId : context.requestId ? t.requestId === context.requestId : t.propertyId === context.propertyId && !t.subId && !t.requestId))
  const icon = <MessageSquare className="size-4" strokeWidth={1.75} aria-hidden />
  return talk ? <Go to={`messages/${talk.id}`}>{icon}{tx('Open the conversation')}</Go> : <><Btn onClick={() => setOpen(true)}>{icon}{tx(label)}</Btn>{open && <NewTalk context={context} onClose={() => setOpen(false)} />}</>
}
