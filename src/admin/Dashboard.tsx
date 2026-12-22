import { Link } from 'react-router-dom'
import { ArrowRight, Building2, FileText, Image, Languages, Mail, Plus, UserPlus, type LucideIcon } from 'lucide-react'
import { DEMO_VIEWS } from '../cms/demo'
import type { Perm, PropertyData } from '../cms/model'
import { allDocs, categoryDocs, draftDocs, getDoc, propertyDocs } from '../cms/store'
import { loadRequests, STATUSES } from '../utils/requests'
import { LANG_NAMES, LANGS, useI18n } from '../i18n'
import { count as plural, locale, tx } from './i18n'
import { can, logTarget, useCms, visibleLog } from './core'
import { RequestStatusDot, STATUS_NAMES } from './enquiry'
import { docTitle, progress } from './fields'
import { canEdit, editPath } from './Layout'
import { Thumb } from './photos'
import { Stays } from './Stays'
import { abtn, Avatar, Empty, Page, Panel, time } from './ui'

/** One hue, the value beside each bar: readable without colour or hover. */
const Viewed = ({ links }: { links: boolean }) => {
  const rows = Object.entries(DEMO_VIEWS).flatMap(([slug, value]) => { const d = getDoc<PropertyData>(`property:${slug}`); return d ? [{ slug, value, photo: d.value.data.hero || d.value.data.photos[0]?.id || '' }] : [] })
  const max = Math.max(1, ...rows.map((r) => r.value))
  return <ul className="space-y-4">{rows.map((r) => {
    const name = docTitle(`property:${r.slug}`)
    return (
      <li key={r.slug} className="flex items-center gap-3">
        <Thumb id={r.photo} className="h-11 w-16 shrink-0 rounded-md" />
        <div className="min-w-0 flex-1">
          <p className="flex justify-between gap-4 text-[0.925rem] leading-snug text-navy">{links ? <Link to={`/admin/properties/${r.slug}`} dir="auto" className="truncate hover:underline rtl:text-right">{name}</Link> : <span dir="auto" className="truncate rtl:text-right">{name}</span>}<span className="font-semibold tabular-nums">{r.value}</span></p>
          <div className="mt-1.5 h-1.5 rounded-full bg-[#f1ece1]" aria-hidden><div className="h-1.5 rounded-full bg-navy" style={{ width: `${(r.value / max) * 100}%` }} /></div>
        </div>
      </li>
    )
  })}</ul>
}
const ACTIONS: [string, string, LucideIcon, Perm][] = [
  ['properties/new', 'Add a property', Building2, 'properties'], ['enquiries?status=new', 'Answer new enquiries', Mail, 'enquiries'], ['media?upload=1', 'Upload an image', Image, 'media'],
  ['content/home', 'Edit the homepage', FileText, 'content'], ['translations', 'Complete translations', Languages, 'translations'], ['users?add=1', 'Add a user', UserPlus, 'users'],
]
const more = (to: string, label: string) => <Link to={to} className="inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-navy hover:underline">{tx(label)}<ArrowRight className="size-4" strokeWidth={1.75} aria-hidden /></Link>

export default function Dashboard() {
  useCms()
  const log = visibleLog()
  const { date } = useI18n()
  const properties = propertyDocs()
  const active = properties.filter((p) => p.published && p.value.data.active)
  const kind = (k: string) => properties.filter((p) => p.value.data.kind === k).length
  const requests = loadRequests()
  const count = (...s: string[]) => requests.filter((r) => s.includes(r.status)).length
  const drafts = draftDocs().filter((d) => canEdit(d.id))
  const showProperties = can('properties')
  const showRequests = can('enquiries')
  const showSite = showProperties || can('content')

  // What someone can act on now, most urgent first
  const toCheck = properties.filter((p) => !p.value.data.sample && p.value.data.source !== 'official').length
  const texts = can('translations') ? LANGS.map((l) => ({ l, n: allDocs().filter((d) => !(d.value.data as PropertyData).sample).reduce((n, d) => { const p = progress(d.id, d.value, l); return n + p.missing + p.check }, 0) })).filter((x) => x.n) : []
  const todo: { to: string; title: string; note: string; icon: LucideIcon }[] = [
    ...(showRequests && count('new') ? [{ to: '/admin/enquiries?status=new', title: plural('newEnquiry', count('new')), note: tx('Oldest received {a}', { a: time(requests.filter((r) => r.status === 'new').map((r) => r.receivedAt).sort()[0]) }), icon: Mail }] : []),
    ...drafts.slice(0, 4).map((d) => ({ to: editPath(d.id), title: tx('Publish {a}', { a: docTitle(d.id) }), note: tx('Draft by {updatedBy}, {b}', { updatedBy: d.updatedBy ?? '', b: time(d.updatedAt) }), icon: FileText })),
    ...(drafts.length > 4 ? [{ to: can('content') ? '/admin/content' : '/admin/properties', title: plural('moreDraft', drafts.length - 4), note: 'Visitors do not see them yet', icon: FileText }] : []),
    ...texts.map((x) => ({ to: `/admin/translations`, title: plural('toComplete', x.n, { lang: LANG_NAMES[x.l] }), note: 'Missing, or changed in another language', icon: Languages })),
    ...(showProperties && toCheck ? [{ to: '/admin/properties', title: plural('toValidate', toCheck), note: 'Their details are demo content', icon: Building2 }] : []),
  ]
  const viewed = showSite && <Panel title="Most viewed properties" note="Invented figures. The website does not measure visits."><Viewed links={showProperties} /></Panel>

  return (
    <Page home title="Dashboard" lead={new Intl.DateTimeFormat(locale(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date())}
      actions={showProperties && <Link to="/admin/properties/new" className={abtn('primary')}><Plus className="size-4" strokeWidth={1.75} aria-hidden />{tx('Add a property')}</Link>}>
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-5 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-5">
          {showRequests && (
            <Panel title="Enquiries" flush action={<p className="text-sm"><Link to="/admin/enquiries" className="font-semibold text-navy hover:underline">{tx('{n} in total', { n: requests.length })}</Link><span className="mx-2 text-muted" aria-hidden>·</span><Link to="/admin/enquiries?status=pending" className="font-semibold text-navy hover:underline">{tx('{n} pending', { n: count('review', 'quote') })}</Link></p>}>
              <ul className="grid grid-cols-2 border-t border-line sm:grid-cols-5">{STATUSES.map((s) => (
                <li key={s} className="border-line max-sm:border-b max-sm:odd:border-e max-sm:last:col-span-2 max-sm:last:border-0 sm:not-last:border-e"><Link to={`/admin/enquiries?status=${s}`} className="block h-full px-5 py-4 transition-colors hover:bg-ivory/70 focus-visible:-outline-offset-2">
                  <span className={`block font-serif text-[2.25rem] leading-none tabular-nums ${count(s) ? 'text-navy' : 'text-muted'}`}>{count(s)}</span>
                  <span className="mt-2 block text-sm">{s === 'confirmed' ? tx('Confirmed bookings') : tx(STATUS_NAMES[s])}</span>
                </Link></li>
              ))}</ul>
            </Panel>
          )}
          {showRequests && <Stays requests={requests} />}
          {showRequests && (
            <Panel title="Recent enquiries" flush action={more('/admin/enquiries', 'All enquiries')}>
              <ul>{requests.slice(0, 5).map((r) => (
                <li key={r.reference}><Link to={`/admin/enquiries/${r.reference}`} className="grid gap-x-4 gap-y-1 border-t border-line px-5 py-3 transition-colors hover:bg-ivory/70 focus-visible:-outline-offset-2 sm:grid-cols-[minmax(0,1.1fr)_minmax(0,1.2fr)_7.5rem] sm:items-center">
                  <span className="flex min-w-0 items-center gap-3"><Avatar name={r.data.fullName} /><span className="min-w-0"><span dir="auto" className="block truncate font-semibold text-navy rtl:text-right"><bdi>{r.data.fullName || r.reference}</bdi></span><span className="text-sm text-muted">{time(r.receivedAt)}</span></span></span>
                  <span className="min-w-0 text-[0.95rem] max-sm:ps-12"><span dir="auto" className="block truncate rtl:text-right">{getDoc(`property:${r.data.property}`) ? docTitle(`property:${r.data.property}`) : tx('No property chosen')}</span><span className="text-sm text-muted">{r.data.checkOut ? tx('{from} to {to}', { from: date(r.data.checkIn, 'short'), to: date(r.data.checkOut, 'short') }) : date(r.data.checkIn, 'short')}</span></span>
                  <span className="max-sm:ps-12"><RequestStatusDot status={r.status} /></span>
                </Link></li>
              ))}</ul>
            </Panel>
          )}
          {!showRequests && viewed}
          {can('activity') && (
            <Panel title="Recent activity" flush action={more('/admin/activity', 'Activity log')}>
              {log.length ? <ul>{log.slice(0, 6).map((l) => <li key={l.id} className="flex flex-wrap justify-between gap-x-6 border-t border-line px-5 py-3 text-[0.95rem]"><span><span className="font-semibold text-navy">{tx(l.action)}</span>: <bdi>{logTarget(l)}</bdi></span><span className="text-sm text-muted">{l.user}, {time(l.at)}{l.demo && ` ${tx('(sample)')}`}</span></li>)}</ul> : <Empty>{tx('No activity yet.')}</Empty>}
            </Panel>
          )}
        </div>
        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] items-start gap-5 md:max-xl:grid-cols-2">
          <Panel title="To do" flush>
            {todo.length ? <ul>{todo.map((t) => <li key={t.title}><Link to={t.to} className="group flex items-start gap-3 border-t border-line px-5 py-3 transition-colors hover:bg-ivory/70 focus-visible:-outline-offset-2"><t.icon className="mt-0.5 size-[1.15rem] shrink-0 text-gold" strokeWidth={1.5} aria-hidden /><span className="min-w-0 flex-1 leading-snug"><span className="block text-[0.95rem] font-semibold text-navy">{tx(t.title)}</span><span className="block text-sm text-muted">{tx(t.note)}</span></span><ArrowRight className="mt-1 size-4 shrink-0 text-muted transition-colors group-hover:text-navy" strokeWidth={1.5} aria-hidden /></Link></li>)}</ul> : <Empty>{tx('Nothing is waiting for you.')}</Empty>}
          </Panel>
          {showProperties && (
            <Panel title="Properties" action={more('/admin/properties', 'All properties')}>
              <p className="flex items-baseline gap-3"><span className="font-serif text-[2.25rem] leading-none tabular-nums text-navy">{properties.length}</span><span className="text-sm">{tx('in total, {n} visible on the website', { n: active.length })}</span></p>
              <ul className="mt-4 text-[0.95rem]">{([['Serviced apartments', kind('apartment'), '/admin/properties?kind=apartment'], ['Hotels and suites', kind('hotel'), '/admin/properties?kind=hotel'], ['Room and apartment categories', categoryDocs().length, '/admin/categories']] as const).map(([label, n, to]) => <li key={to}><Link to={to} className="flex min-h-10 items-center justify-between gap-4 border-t border-line text-navy hover:underline">{tx(label)}<span className="font-semibold tabular-nums">{n}</span></Link></li>)}</ul>
            </Panel>
          )}
          {showRequests && viewed}
          <Panel title="Quick actions"><ul className="grid grid-cols-2 gap-2">{ACTIONS.filter((a) => can(a[3])).map(([to, label, Icon]) => <li key={to}><Link to={`/admin/${to}`} className="flex h-full min-h-20 flex-col justify-between gap-2 rounded-lg bg-ivory p-3 text-sm font-semibold leading-snug text-navy transition-colors hover:bg-champagne-soft"><Icon className="size-[1.15rem] text-gold" strokeWidth={1.5} aria-hidden />{tx(label)}</Link></li>)}</ul></Panel>
        </div>
      </div>
    </Page>
  )
}
