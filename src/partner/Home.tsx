import { addDays } from 'date-fns'
import { BadgeEuro, BedDouble, Building2, CalendarCheck, CalendarDays, CirclePlus, CircleX, Globe, Hourglass, Mail, MessageSquare, Pencil, Plus } from 'lucide-react'
import { Link } from 'react-router-dom'
import { ActionsPanel, ArrivalCard, ArrivalsPanel, CountPanel, DonutPanel, LinePanel, More, ToDoPanel, WeeksPanel, type ToDo } from '../admin/graphs'
import { count, locale, tx } from '../admin/i18n'
import { Timeline, type Look } from '../admin/Timeline'
import { Avatar, Empty, Panel, time } from '../admin/ui'
import { day, today } from '../clients/schema'
import { src } from '../partners/files'
import { SUB_KIND_NAMES } from '../partners/model'
import { History, PropertyTag, RequestTag, SubTag } from '../partners/parts'
import { unreadIn, type PartnerView } from '../partners/portal'
import { activePrice, officialFree } from '../partners/rules'
import { propertyTitle, unitOf } from '../partners/store'
import { toISO } from '../utils/dates'
import { Go, P, Title, type Screen } from './kit'

type Req = PartnerView['requests'][number]
const LOOKS: Record<string, Look> = {
  asked: { bar: 'border-[#e3cd9f] bg-[#f6ecd7] text-[#5a3b10]', badge: 'bg-[#a06d1c] text-white', icon: Hourglass, name: 'Waiting for the partner' },
  answered: { bar: 'border-[#a9c3da] bg-[#dfe9f2] text-navy', badge: 'bg-[#2f5d86] text-white', icon: Mail, name: 'Answered' },
  booked: { bar: 'border-[#1d5636] bg-[#1d5636] text-white', badge: 'bg-white text-[#1d5636]', icon: CalendarCheck, name: 'Booking confirmed by BHS', legend: 'bg-[#1d5636]! text-white!' },
}
const DAYS = 14

/** Same layout as the admin dashboard. Every figure is counted from the partner's own records. */
export function Dashboard({ v }: Screen) {
  const property = (id?: string) => v.properties.find((p) => p.id === id)
  const place = (r: { propertyId?: string }) => propertyTitle(property(r.propertyId))
  const unit = (r: { propertyId?: string; unitId?: string }) => unitOf(property(r.propertyId), r.unitId)?.name ?? ''
  const both = (r: { propertyId?: string; unitId?: string }) => [unit(r), place(r)].filter(Boolean).join(tx(', '))
  const cover = (id?: string) => { const p = property(id); return p?.live?.cover || p?.draft?.cover || '' }
  const photo = (id: string | undefined, className: string) => (cover(id) ? <img src={src(cover(id))} alt="" className={`shrink-0 rounded-lg bg-ivory object-cover ${className}`} /> : <Avatar name={propertyTitle(property(id))} className={`${className.replace(/(size-\d+)/, '$1!')} rounded-lg!`} />)

  const waiting = (...kinds: string[]) => v.subs.filter((s) => kinds.includes(s.kind) && s.status === 'pending').length
  const stays = v.requests.filter((r) => r.status !== 'closed' && r.booking?.status !== 'cancelled').sort((a, b) => a.checkIn.localeCompare(b.checkIn))
  const coming = stays.filter((r) => r.checkIn >= today())
  const booked = stays.filter((r) => r.booking)
  const next = coming.find((r) => r.booking) ?? coming[0]
  const units = v.properties.flatMap((p) => (p.live && p.status !== 'suspended' ? p.live.units : []))
  const priced = units.filter((u) => activePrice(v.prices, u.id, today())).length
  const free = Array.from({ length: DAYS }, (_, i) => { const d = toISO(addDays(new Date(), i)); const n = units.map((u) => officialFree(v.calendar, u.id, d)).filter((x) => x !== undefined); return { d, n: n.reduce((a, b) => a + b, 0), known: n.length > 0 } })
  const sent = v.subs.filter((s) => s.submittedAt && s.kind !== 'registration')
  const link = (r: Req) => `${P}/demandes/${r.id}`

  const todo: ToDo[] = [
    ...v.requests.filter((r) => r.status === 'asked').map((r) => ({ to: link(r), icon: Mail, title: 'Answer BHS about a stay', note: `${place(r)}${tx(', ')}${tx('{from} to {to}', { from: day(r.checkIn), to: day(r.checkOut) })}` })),
    ...v.subs.filter((s) => (s.status === 'changes' || s.status === 'rejected') && s.kind !== 'registration' && s.kind !== 'document').slice(0, 5).map((s) => ({ to: `${P}/envois/${s.id}`, icon: Pencil, title: s.kind === 'price' ? 'Correct a price' : s.kind === 'availability' ? 'Correct an availability update' : 'Correct a property', note: both(s) })),
    ...v.talks.filter(unreadIn).map((t) => ({ to: `${P}/messages/${t.id}`, icon: MessageSquare, title: 'Read a message from BHS', note: t.title })),
  ]
  const figures = [
    { key: 'all', to: 'proprietes', icon: Building2, label: 'Properties', n: v.properties.length },
    { key: 'live', to: 'proprietes', icon: Globe, label: 'Published', n: v.properties.filter((p) => p.status === 'published').length },
    { key: 'wait', to: 'proprietes', icon: Hourglass, label: 'Properties waiting for BHS', n: waiting('property', 'change') },
    { key: 'fix', to: 'proprietes', icon: CircleX, label: 'Properties to correct', n: v.subs.filter((s) => (s.kind === 'property' || s.kind === 'change') && s.status === 'changes').length },
    { key: 'free', to: 'disponibilites', icon: CalendarDays, label: 'Availability updates waiting', n: waiting('availability') },
    { key: 'price', to: 'tarifs', icon: BadgeEuro, label: 'Price updates waiting', n: waiting('price') },
    { key: 'talk', to: 'messages', icon: MessageSquare, label: 'New messages from BHS', n: v.talks.reduce((sum, t) => sum + unreadIn(t), 0) },
    { key: 'book', to: 'reservations', icon: CalendarCheck, label: 'Upcoming confirmed bookings', n: booked.filter((r) => r.checkOut >= today()).length },
  ].map((f) => ({ ...f, to: `${P}/${f.to}` }))

  return (
    <>
      <Title title="Dashboard" lead={<span className="inline-block first-letter:uppercase">{new Intl.DateTimeFormat(locale(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date())}</span>} action={<Go to="proprietes/nouvelle" tone="primary"><Plus className="size-4" strokeWidth={1.75} aria-hidden />{tx('Add a property')}</Go>} />
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-5 xl:grid-cols-[minmax(0,1fr)_20.5rem]">
        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-5 max-md:contents">
          <div className="grid grid-cols-[minmax(0,1fr)] gap-5 md:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
            {free.some((d) => d.known) ? <LinePanel title="Available units" note="Approved by BHS, today and the next 13 days" value={free[0].n} rows={free} mark={0} />
              : <Panel title="Available units"><p className="text-[0.95rem]">{tx(units.length ? 'No availability approved yet. Propose your first dates in the calendar.' : 'The calendar opens once BHS has approved a property.')}</p>{units.length > 0 && <div className="mt-4"><Go to="disponibilites" tone="primary">{tx('Open the calendar')}</Go></div>}</Panel>}
            <CountPanel title="At a glance" rows={figures} />
          </div>
          {next && <ArrivalCard to={link(next)} photo={photo(next.propertyId, 'h-36 w-full rounded-none! sm:h-full sm:max-h-52')} name={place(next)} place={unit(next)} tag={<RequestTag r={next} />} checkIn={next.checkIn} checkOut={next.checkOut} />}
          <div className="grid grid-cols-[minmax(0,1fr)] gap-5 md:grid-cols-2">
            <Panel title="Latest submissions" flush>
              {sent.length ? <ul className="space-y-2 px-3 pb-4">{sent.slice(0, 5).map((s) => (
                <li key={s.id} className="max-sm:nth-[n+4]:hidden"><Link to={`${P}/envois/${s.id}`} className="flex items-start gap-3 rounded-lg border border-line p-3 transition-colors hover:border-gold hover:bg-ivory">
                  {photo(s.propertyId, 'size-9')}
                  <span className="min-w-0 flex-1"><span className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1"><span className="min-w-0 truncate font-semibold text-navy">{tx(SUB_KIND_NAMES[s.kind])}</span><SubTag status={s.status} /></span>
                    <span dir="auto" className="mt-1 block truncate text-[0.925rem] rtl:text-right">{both(s) || s.id}</span><span className="block text-sm text-muted">{time(s.submittedAt)}</span></span>
                </Link></li>
              ))}</ul> : <Empty>Nothing was sent to BHS yet.</Empty>}
            </Panel>
            <div className="grid grid-cols-[minmax(0,1fr)] grid-rows-[auto_1fr] gap-5">
              <DonutPanel title="Categories with a price" done={priced} all={units.length} text={!units.length ? 'Your categories appear once BHS has approved a property.' : priced === units.length ? 'Every category has an approved price.' : 'The others wait for an approved price.'} action={priced < units.length && <div className="mt-3"><Go to="tarifs" tone="primary">{tx('Propose a price')}</Go></div>} />
              <WeeksPanel title="Booked units by week" note="Only bookings that BHS has confirmed." total={(from, to) => booked.filter((r) => r.checkIn < to && r.checkOut > from).reduce((n, r) => n + r.units, 0)} />
            </div>
          </div>
          <Timeline title="Stays" note="The next nine weeks. A stay is a booking only once BHS has confirmed it in writing." empty="No stay for the next nine weeks." looks={LOOKS} more={{ to: `${P}/demandes`, text: '{n} more in Requests' }}
            stays={stays.map((r) => ({ id: r.id, to: link(r), name: unit(r) || place(r), place: place(r), checkIn: r.checkIn, checkOut: r.checkOut, state: r.booking ? 'booked' : r.status, tag: <RequestTag r={r} />, photo: (size) => photo(r.propertyId, size) }))} />
          <Panel title="Recent activity" flush><History rows={v.audit} about={place} first={6} /></Panel>
        </div>
        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] items-start gap-5 max-md:contents md:max-xl:grid-cols-2">
          <ArrivalsPanel empty="No arrival is planned." more={<More to={`${P}/demandes`} label="All requests" />} list={coming.map((r) => ({ id: r.id, to: link(r), date: r.checkIn, name: both(r), photo: photo(r.propertyId, 'size-14'), tag: <RequestTag r={r} /> }))} />
          <ToDoPanel title="What you can do now" list={todo} empty={v.properties.length ? 'Everything is up to date. BHS writes to you here when something is needed.' : 'Start by adding your first property. BHS then reviews it.'} />
          <Panel title="My properties" action={v.properties.length > 0 && <More to={`${P}/proprietes`} label="See all" full="All my properties" />}>
            {v.properties.length ? <><p className="flex items-baseline gap-3"><span className="font-serif text-[2.25rem] leading-none tabular-nums text-navy">{v.properties.length}</span><span className="text-sm">{count('category', units.length)}</span></p>
              <ul className="mt-4">{v.properties.slice(0, 5).map((p) => <li key={p.id}><Link to={`${P}/proprietes/${p.id}`} className="group flex items-center gap-3 border-t border-line py-2.5">{photo(p.id, 'h-11 w-16')}<span className="min-w-0 leading-snug"><span dir="auto" className="mb-1 block truncate text-[0.925rem] text-navy group-hover:underline rtl:text-right">{propertyTitle(p)}</span><PropertyTag status={p.status} /></span></Link></li>)}</ul></> : <p className="text-[0.95rem]">{tx('Start by adding your first property. BHS then reviews it.')}</p>}
          </Panel>
          <ActionsPanel list={[{ to: `${P}/proprietes/nouvelle`, label: 'Add a property', icon: CirclePlus }, { to: `${P}/disponibilites`, label: 'Update the calendar', icon: CalendarDays }, { to: `${P}/tarifs`, label: 'Propose a price', icon: BadgeEuro }, { to: `${P}/chambres`, label: 'Rooms & units', icon: BedDouble }, { to: `${P}/demandes`, label: 'Answer requests', icon: Mail }, { to: `${P}/messages`, label: 'Write to BHS', icon: MessageSquare }]} />
        </div>
      </div>
    </>
  )
}
