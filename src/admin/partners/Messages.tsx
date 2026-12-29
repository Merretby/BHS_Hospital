import { useEffect, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { ArrowLeft, Plus } from 'lucide-react'
import { currentUser, useCms } from '../core'
import { tx } from '../i18n'
import { ROLE_INFO } from '../roles'
import { Btn, Chips, Choice, Empty, Page, Panel, SearchBox, time } from '../ui'
import { assignTalk, canOwn, isRead, may, noticePath, readNotices, readTalk, replyTalk, settleTalk, staffDb, subTitle, unreadIn } from '../../partners/access'
import { SUB_KIND_NAMES, TOPIC_NAMES, TOPICS, type Topic } from '../../partners/model'
import { Chat, noticeText, PartnerTag, PropertyTag, RequestTag, SIMULATED, SubTag, Tag } from '../../partners/parts'
import { propertyTitle } from '../../partners/store'
import { A, HOME, nameOf, placeOf, StartTalk, To, useDone } from './kit'

export default function Messages() {
  const { id } = useParams()
  const d = staffDb()
  const { users } = useCms()
  const done = useDone()
  const t = d.talks.find((x) => x.id === id)
  const [q, setQ] = useState('')
  const [state, setState] = useState<'open' | 'resolved'>(t?.status ?? 'open')
  const [topic, setTopic] = useState<Topic | ''>('')
  const [mine, setMine] = useState(false)
  const [fresh, setFresh] = useState(false)
  const n = t ? unreadIn(t) : 0
  useEffect(() => { if (id && n) readTalk(id) }, [id, n])
  const now = t?.status
  useEffect(() => { if (now) setState(now) }, [id, now])
  if (id && !t) return <Navigate to={`${A}/messages`} replace />
  const me = currentUser()!
  const words = q.trim().toLowerCase()
  const list = d.talks.filter((x) => x.status === state && (!topic || x.topic === topic) && (!mine || x.owner === me.id) && (!words || `${x.title} ${nameOf(d, x.partnerId)} ${placeOf(d, x.propertyId)} ${x.messages.map((m) => m.text).join(' ')}`.toLowerCase().includes(words))).sort((a, b) => b.messages.at(-1)!.at.localeCompare(a.messages.at(-1)!.at))
  const topics = TOPICS.filter((x) => d.talks.some((y) => y.topic === x))
  const partner = d.partners.find((p) => p.id === t?.partnerId)
  const props = d.properties.filter((p) => p.partnerId === t?.partnerId && p.status !== 'draft')
  const pending = d.subs.filter((s) => s.partnerId === t?.partnerId && s.status === 'pending')
  const sub = d.subs.find((s) => s.id === t?.subId)
  const request = d.requests.find((r) => r.id === t?.requestId)
  const owners = users.filter(canOwn)
  return (
    <Page title="Partner messages" crumbs={[HOME]} lead="Conversations between partners and BHS. Clients never take part." actions={<Btn tone="primary" onClick={() => setFresh(true)}><Plus className="size-4" strokeWidth={1.75} aria-hidden />{tx('New conversation')}</Btn>}>
      <div className={`overflow-clip rounded-xl border border-line bg-white lg:grid lg:h-[max(34rem,calc(100dvh-15rem))] lg:grid-cols-[19rem_minmax(0,1fr)] ${t ? '2xl:grid-cols-[21rem_minmax(0,1fr)_20rem]' : ''}`}>
        <div className={`flex min-h-0 flex-col border-line lg:border-e ${t ? 'max-lg:hidden' : ''}`}>
          <div className="space-y-2 border-b border-line p-3"><SearchBox label="Search messages" value={q} onValue={setQ} /><Chips label="Status" value={state} onChange={setState} options={[['open', 'Open', d.talks.filter((x) => x.status === 'open').length], ['resolved', 'Resolved', d.talks.filter((x) => x.status === 'resolved').length]]} />
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1"><label className="flex min-h-10 items-center gap-2 text-sm"><input type="checkbox" className="size-4 accent-navy" checked={mine} onChange={(e) => setMine(e.target.checked)} />{tx('Assigned to me')}</label>{topics.length > 1 && <select aria-label={tx('Topic')} value={topic} onChange={(e) => setTopic(e.target.value as Topic | '')} className="field h-10 w-auto py-0 text-sm"><option value="">{tx('All topics')}</option>{topics.map((x) => <option key={x} value={x}>{tx(TOPIC_NAMES[x])}</option>)}</select>}</div></div>
          {list.length ? <ul className="min-h-0 flex-1 overflow-y-auto">{list.map((x) => { const last = x.messages.at(-1)!; const u = unreadIn(x); return <li key={x.id}><Link to={`${A}/messages/${x.id}`} aria-current={x.id === id || undefined} className={`block border-b border-line px-4 py-3 focus-visible:-outline-offset-2 ${x.id === id ? 'bg-champagne-soft' : 'hover:bg-ivory/70'}`}><span className="flex items-center justify-between gap-3"><span className={`truncate text-navy ${u ? 'font-bold' : 'font-semibold'}`}><bdi>{x.title}</bdi></span>{u > 0 && <span className="grid min-w-5 place-items-center rounded-full bg-gold px-1.5 text-xs font-semibold leading-5 text-white"><span className="sr-only">{tx('Unread')}{tx(': ')}</span>{u}</span>}</span><span className="block truncate text-sm text-navy"><bdi>{nameOf(d, x.partnerId)}</bdi></span><span className="block truncate text-sm"><bdi>{last.text || last.files[0]?.name}</bdi></span><span className="text-sm text-muted">{tx(TOPIC_NAMES[x.topic])}, {time(last.at)}</span></Link></li> })}</ul> : <Empty>{d.talks.length ? 'No conversation matches.' : 'No conversation yet.'}</Empty>}
        </div>
        {t ? <>
          <div className="flex min-h-0 min-w-0 flex-col max-lg:h-[calc(100dvh-11rem)] max-lg:min-h-[30rem]">
            <header className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2 border-b border-line px-4 py-3"><div className="min-w-0"><Link to={`${A}/messages`} className="-mt-1 inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-navy hover:underline lg:hidden"><ArrowLeft className="size-4 rtl:-scale-x-100" strokeWidth={1.75} aria-hidden />{tx('All conversations')}</Link><h2 className="text-[1.15rem]"><bdi>{t.title}</bdi></h2><p className="flex flex-wrap items-center gap-x-2 text-sm text-muted"><To to={`directory/${t.partnerId}`}>{nameOf(d, t.partnerId)}</To><span>{tx(TOPIC_NAMES[t.topic])}</span><span className="[&>*]:inline-block [&>*]:first-letter:uppercase"><Tag tone={t.status === 'open' ? 'info' : 'off'}>{t.status}</Tag></span></p></div>
              <Btn onClick={() => done(settleTalk(t.id, t.status === 'open' ? 'resolved' : 'open'), t.status === 'open' ? 'Conversation resolved.' : 'Conversation reopened.')}>{tx(t.status === 'open' ? 'Mark as resolved' : 'Reopen')}</Btn></header>
            <Chat key={t.id} side="bhs" canAsk messages={t.messages} otherRead={t.readPartner} closed={t.status === 'resolved'} onSend={(text, files, ask) => replyTalk(t.id, text, files, ask)} />
          </div>
          <aside className="min-h-0 space-y-5 overflow-y-auto border-line p-4 text-[0.95rem] max-2xl:border-t lg:max-2xl:col-span-2 lg:max-2xl:grid lg:max-2xl:max-h-72 lg:max-2xl:grid-cols-3 lg:max-2xl:gap-5 lg:max-2xl:space-y-0 2xl:border-s">
            <section>{may('assign') ? <Choice label="In charge" value={t.owner ?? ''} options={[['', 'Nobody'], ...owners.map((u) => [u.id, `${u.name}${tx(', ')}${tx(ROLE_INFO[u.role].name)}`] as const)]} onValue={(x) => done(assignTalk(t.id, x, users.find((u) => u.id === x)?.name ?? ''), 'Conversation assigned.')} /> : <p><span className="block text-sm text-muted">{tx('In charge')}</span>{users.find((u) => u.id === t.owner)?.name ?? tx('Nobody')}</p>}
              {partner && <p className="mt-3 flex flex-wrap items-center gap-2"><PartnerTag status={partner.status} /></p>}
              {(sub || request || t.propertyId) && <div className="mt-3"><h3 className="mb-1 text-sm font-semibold text-muted">{tx('About')}</h3>{sub ? <p className="flex flex-wrap items-center gap-2"><To to={`approvals/${sub.id}`}>{tx(SUB_KIND_NAMES[sub.kind])}, {sub.id}</To><SubTag status={sub.status} /></p> : request ? <p className="flex flex-wrap items-center gap-2"><To to={`requests/${request.id}`}>{request.id}</To><RequestTag r={request} /></p> : <To to={`properties/${t.propertyId}`}>{placeOf(d, t.propertyId)}</To>}</div>}
            </section>
            {may('review') && <section><h3 className="mb-1 text-sm font-semibold text-muted">{tx('Waiting for a decision')}</h3>{pending.length ? <ul>{pending.map((s) => <li key={s.id} className="border-t border-line py-2 leading-snug first:border-0"><To to={`approvals/${s.id}`}>{subTitle(d, s)}</To><span className="block text-sm text-muted">{tx(SUB_KIND_NAMES[s.kind])}, {time(s.submittedAt)}</span></li>)}</ul> : <p className="text-muted">{tx('Nothing')}</p>}</section>}
            <section><h3 className="mb-1 text-sm font-semibold text-muted">{tx('Properties')}</h3>{props.length ? <ul>{props.map((p) => <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 border-t border-line py-2 first:border-0"><To to={`properties/${p.id}`}>{propertyTitle(p)}</To><PropertyTag status={p.status} /></li>)}</ul> : <p className="text-muted">{tx('No property yet.')}</p>}</section>
          </aside>
        </> : <div className="hidden place-items-center p-8 text-center lg:grid"><p className="text-muted">{tx('Choose a conversation.')}</p></div>}
      </div>
      <p className="mt-3 text-sm text-muted">{tx(SIMULATED)}</p>
      {fresh && <StartTalk onClose={() => setFresh(false)} />}
    </Page>
  )
}

export function Notices() {
  const d = staffDb()
  const [only, setOnly] = useState<'all' | 'new'>('all')
  const fresh = d.notices.filter((n) => !isRead(n))
  const list = only === 'new' ? fresh : d.notices
  return (
    <Page title="Partner notifications" crumbs={[HOME]} actions={<Btn disabled={!fresh.length} onClick={() => readNotices()}>{tx('Mark all as read')}</Btn>}>
      <Panel flush><div className="px-5 pb-3 pt-1"><Chips label="Show" value={only} onChange={setOnly} options={[['all', 'All', d.notices.length], ['new', 'Unread', fresh.length]]} /></div>
        {list.length ? <ul>{list.map((n) => { const unread = !isRead(n); return <li key={n.id}><Link to={noticePath(n)} onClick={() => readNotices([n.id])} className="flex gap-3 border-t border-line px-5 py-3 hover:bg-champagne-soft/40 focus-visible:-outline-offset-2"><span className={`mt-2 size-2 shrink-0 rounded-full ${unread ? 'bg-gold' : 'bg-line'}`} aria-hidden /><span className="min-w-0 leading-snug"><span className={`block text-navy ${unread ? 'font-semibold' : ''}`}>{noticeText(n)}{unread && <span className="sr-only">{tx(', unread')}</span>}</span><span className="block truncate text-[0.95rem]"><bdi>{[n.about, nameOf(d, n.partnerId)].filter((x, i, a) => x && a.indexOf(x) === i).join(', ')}</bdi></span><span className="text-sm text-muted">{time(n.at)}</span></span></Link></li> })}</ul> : <Empty>{only === 'new' ? 'Everything is read.' : 'No notification yet.'}</Empty>}
      </Panel>
    </Page>
  )
}
