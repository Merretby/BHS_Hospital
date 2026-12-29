import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ArrowRight, Check, ChevronLeft, ChevronRight, CircleHelp, FileText, ImageIcon, Paperclip, Send, X } from 'lucide-react'
import { locale, show, tx } from '../admin/i18n'
import { Btn, Empty, IconBtn, Modal, Tick, time, useUi } from '../admin/ui'
import { day, today } from '../clients/schema'
import { fromISO, toISO } from '../utils/dates'
import { AUDIT_NAMES, KIND_NAMES, PARTNER_STATUS_NAMES, PROPERTY_STATUS_NAMES, REQUEST_NAMES, STEP_NAMES, SUB_STATUS_NAMES, SUB_KIND_NAMES, type Audit, type Change, type Content, type Db, type FileRef, type Message, type Notice, type OfficialPrice, type PartnerStatus, type Price, type PropertyKind, type PropertyStatus, type Range, type StayRequest, type Step, type Submission, type SubStatus } from './model'
import { addFile, fileData, src } from './files'
import { amount, approvedNow, diffContent, diffFields, diffPrice, officialFree, PRICE_ROWS, proposedFree, segmentsOf, type Diff } from './rules'
import { PROPERTY_FIELDS, rawValue, TIER_NAMES } from './schema'

/* ---------- status ---------- */
type Tone = 'good' | 'wait' | 'off' | 'info' | 'bad'
const TAG: Record<Tone, string> = { good: 'bg-[#dcefe3] text-[#1d5636]', wait: 'bg-[#f0e5cf] text-[#6b4715]', off: 'bg-[#eceeef] text-muted', info: 'bg-[#dfe9f2] text-navy', bad: 'bg-[#f7e1de] text-error' }
export const Tag = ({ tone, children }: { tone: Tone; children: string }) => <span className={`inline-flex w-fit items-center whitespace-nowrap rounded-md px-2 py-0.5 text-sm font-semibold ${TAG[tone]}`}>{tx(children)}</span>
export const PartnerTag = ({ status }: { status: PartnerStatus }) => <Tag tone={({ pending: 'wait', info: 'wait', approved: 'good', rejected: 'bad', suspended: 'bad' } as const)[status]}>{PARTNER_STATUS_NAMES[status]}</Tag>
export const PropertyTag = ({ status }: { status: PropertyStatus }) => <Tag tone={({ draft: 'off', pending: 'wait', changes: 'wait', rejected: 'bad', approved: 'info', published: 'good', unpublished: 'off', suspended: 'bad' } as const)[status]}>{PROPERTY_STATUS_NAMES[status]}</Tag>
export const SubTag = ({ status }: { status: SubStatus }) => <Tag tone={({ draft: 'off', pending: 'wait', approved: 'good', rejected: 'bad', changes: 'wait', cancelled: 'off' } as const)[status]}>{SUB_STATUS_NAMES[status]}</Tag>
export const RequestTag = ({ r }: { r: Pick<StayRequest, 'status' | 'booking'> }) => (r.booking?.status === 'cancelled' ? <Tag tone="bad">Booking cancelled</Tag> : <Tag tone={({ asked: 'wait', answered: 'info', closed: 'off', booked: 'good' } as const)[r.status]}>{REQUEST_NAMES[r.status]}</Tag>)
export const kindLabel = (c?: Content) => (c?.fields.kind === 'other' && c.fields.otherKind ? c.fields.otherKind : tx(KIND_NAMES[c?.fields.kind as PropertyKind] ?? ''))

/** A short message box inside a page: what the state means and what happens next. */
export const Hint = ({ tone = 'info', title, children }: { tone?: 'info' | 'wait' | 'bad' | 'good'; title?: string; children?: ReactNode }) => <div className={`rounded-lg px-4 py-3 text-[0.95rem] ${TAG[tone]} [&_p]:text-current`}>{title && <p className="font-semibold">{show(title)}</p>}{typeof children === 'string' ? <p>{show(children)}</p> : children}</div>

/* ---------- comparison of old and new ---------- */
const NONE = <span className="text-muted">{'–'}</span>
const Val = ({ v }: { v: string | string[] }) => (Array.isArray(v) ? (v.length ? <>{v.map((x) => tx(x)).join(tx(', '))}</> : NONE) : v ? <bdi className="whitespace-pre-line">{v}</bdi> : NONE)
export function DiffTable({ rows, fresh }: { rows: Diff[]; /** Nothing was approved before */ fresh?: boolean }) {
  const [all, setAll] = useState(false)
  const changed = rows.filter((r) => !r.same)
  const shown = fresh || all ? rows : changed
  const cell = 'px-5 py-2.5 align-top max-sm:block max-sm:px-0 max-sm:py-0.5'
  return (
    <div>
      {shown.length ? <table className="w-full table-fixed text-[0.95rem] max-sm:block">
        <thead className="border-b border-line bg-ivory/70 text-start text-sm max-sm:hidden"><tr><th className="w-[30%] px-5 py-2 text-start font-semibold text-muted">{tx('Information')}</th>{!fresh && <th className="px-5 py-2 text-start font-semibold text-muted">{tx('Approved now')}</th>}<th className="px-5 py-2 text-start font-semibold text-muted">{tx('Proposed')}</th></tr></thead>
        <tbody className="max-sm:block">{shown.map((r, i) => <tr key={i} className={`border-b border-line last:border-0 max-sm:block max-sm:px-5 max-sm:py-3 ${!fresh && !r.same ? 'bg-champagne-soft/40 ' : ''}`}>
          <th scope="row" className={`${cell} text-start font-normal text-muted`}>{tx(r.label)}{r.sub && <span className="block text-sm"><bdi>{r.sub}</bdi></span>}</th>
          {!fresh && <td className={`${cell} text-navy ${r.same ? '' : 'line-through decoration-error/60'} max-sm:before:me-2 max-sm:before:text-sm max-sm:before:text-muted max-sm:before:content-[attr(data-l)]`} data-l={tx('Now')}><Val v={r.before} /></td>}
          <td className={`${cell} break-words text-navy ${!fresh && !r.same ? 'font-semibold' : ''} max-sm:before:me-2 max-sm:before:text-sm max-sm:before:font-normal max-sm:before:text-muted max-sm:before:content-[attr(data-l)]`} data-l={fresh ? undefined : tx('New')}><Val v={r.after} /></td>
        </tr>)}</tbody>
      </table> : <p className="px-5 py-3 text-[0.95rem]">{tx('No difference in the texts.')}</p>}
      {!fresh && rows.length > changed.length && <Btn tone="quiet" className="mx-1.5 mt-1" onClick={() => setAll(!all)}>{tx(all ? 'Show only what changes' : 'Show everything')}</Btn>}
    </div>
  )
}
export const freeText = (n: number | undefined, total?: string) => (n === undefined ? tx('Not defined') : n === 0 ? tx('Unavailable') : total === '1' ? tx('Available') : tx('{n} available', { n }))
export function RangeDiff({ calendar, sub, total }: { calendar: Db['calendar']; sub: Submission; total?: string }) {
  return (
    <ul className="divide-y divide-line">{segmentsOf(calendar, sub).map((s) => (
      <li key={s.from} className="grid gap-x-6 gap-y-1 px-5 py-3 text-[0.95rem] sm:grid-cols-[1.2fr_1fr_1fr] sm:items-center">
        <span className="font-semibold text-navy">{s.from === s.to ? day(s.from) : tx('{from} to {to}', { from: day(s.from), to: day(s.to) })}</span>
        <span><span className="text-sm text-muted">{tx('Approved now')} </span><span className="block text-navy max-sm:inline">{freeText(s.before, total)}</span></span>
        <span className={s.before === s.after ? 'text-muted' : ''}><span className="text-sm text-muted">{tx('Proposed')} </span><span className="block font-semibold text-navy max-sm:inline">{freeText(s.after, total)}{s.before === s.after && ` (${tx('no change')})`}</span></span>
      </li>
    ))}</ul>
  )
}
type Records = Pick<Db, 'properties' | 'prices' | 'calendar' | 'docs' | 'partners'>
/** What BHS compares before it decides. The partner sees the same. */
export function Compare({ sub, d }: { sub: Submission; d: Records }) {
  const before = approvedNow(d, sub, today())
  if (sub.kind === 'registration') return <DiffTable fresh rows={diffFields(d.partners.find((p) => p.id === sub.partnerId)?.type ?? 'individual', undefined, sub.proposed.fields!)} />
  if (sub.kind === 'document') { const doc = d.docs.find((x) => x.id === sub.proposed.docId); return doc ? <div className="p-5"><FileLink f={doc.file} /></div> : null }
  if (sub.kind === 'price') return (
    <>
      <DiffTable fresh={!before} rows={diffPrice(before?.price, sub.proposed.price!)} />
      <p className="border-t border-line px-5 py-3 text-[0.95rem]">{tx('Requested effective date')}{tx(': ')}<strong className="font-semibold text-navy">{day(sub.proposed.from)}</strong></p>
    </>
  )
  if (sub.kind === 'availability') return <RangeDiff calendar={d.calendar} sub={sub} total={d.properties.find((p) => p.id === sub.propertyId)?.live?.units.find((u) => u.id === sub.unitId)?.count} />
  const [a, b] = [sub.proposed.content!, before?.content]
  const added = a.photos.filter((x) => !b?.photos.some((y) => y.id === x.id))
  const gone = (b?.photos ?? []).filter((x) => !a.photos.some((y) => y.id === x.id))
  return (
    <>
      <DiffTable fresh={!b} rows={diffContent(b, a)} />
      <div className="space-y-4 border-t border-line p-5">
        {b && !added.length && !gone.length ? <p className="text-[0.95rem]">{tx('No photo was added or removed.')}</p> : <Photos title={b ? 'Photos added' : 'Photos'} content={a} list={added} />}
        {gone.length > 0 && <Photos title="Photos removed" content={b!} list={gone} />}
      </div>
    </>
  )
}
export function Photos({ title, content, list }: { title?: string; content: Content; list?: Content['photos'] }) {
  const [open, setOpen] = useState<string>()
  const photos = list ?? content.photos
  if (!photos.length) return title ? <p className="text-[0.95rem]">{tx('No photo.')}</p> : null
  const place = (id: string) => content.units.find((u) => u.id === id)?.name ?? tx('Building')
  const big = photos.find((p) => p.id === open)
  return (
    <div>
      {title && <p className="label">{tx(title)}</p>}
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">{photos.map((p) => <li key={p.id}><button type="button" onClick={() => setOpen(p.id)} className="block w-full overflow-hidden rounded-lg border border-line text-start transition-colors hover:border-navy"><img src={src(p.id)} alt={p.text} loading="lazy" className="aspect-[4/3] w-full bg-ivory object-cover" /><span className="block px-2.5 py-1.5 text-sm leading-snug"><span className="font-semibold text-navy"><bdi>{place(p.place)}</bdi></span>{content.cover === p.id && <span className="text-muted">, {tx('main photo')}</span>}<span className="block truncate text-muted"><bdi>{p.text}</bdi></span></span></button></li>)}</ul>
      {big && <Modal wide title={big.text || place(big.place)} onClose={() => setOpen(undefined)}><img src={src(big.id, 1600)} alt={big.text} className="mx-auto max-h-[70dvh] w-auto rounded-lg" /></Modal>}
    </div>
  )
}

/* ---------- a property as BHS and the partner read it ---------- */
const Row = ({ label, children }: { label: string; children: ReactNode }) => <div className="min-w-0"><dt className="text-sm text-muted">{tx(label)}</dt><dd className="mt-0.5 whitespace-pre-line break-words text-navy">{children || <span className="text-muted">{tx('Not given')}</span>}</dd></div>
export function ContentView({ c, open = true }: { c: Content; /** With the contact on site */ open?: boolean }) {
  return (
    <div className="space-y-7">
      <Photos content={c} />
      {PROPERTY_FIELDS.filter((s) => open || s.title !== 'Contact on site').map((s) => <section key={s.title}><h3 className="mb-3 text-[1.05rem]">{tx(s.title)}</h3><dl className="grid gap-x-8 gap-y-3.5 text-[0.95rem] sm:grid-cols-2">{s.fields.filter((f) => !f.when || c.fields[f.when]).map((f) => <Row key={f.key} label={f.label}>{c.fields[f.key] ? <Val v={rawValue(f, c.fields[f.key])} /> : null}</Row>)}</dl></section>)}
      <section><h3 className="mb-3 text-[1.05rem]">{tx('Rooms & units')}</h3><UnitList c={c} /></section>
    </div>
  )
}
export function UnitList({ c, action }: { c: Content; action?: (id: string) => ReactNode }) {
  if (!c.units.length) return <p className="text-[0.95rem]">{tx('No category yet.')}</p>
  return <ul className="divide-y divide-line rounded-lg border border-line">{c.units.map((u) => (
    <li key={u.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3"><div className="min-w-0 text-[0.95rem]"><p className="font-semibold text-navy"><bdi>{u.name}</bdi></p><p className="text-sm">{[tx(TIER_NAMES[u.tier]), tx('{n} identical', { n: u.count }), tx('up to {n} guests', { n: u.guests }), u.size && `${u.size} m²`, u.beds].filter(Boolean).join(tx(', '))}</p>{u.text && <p className="text-sm text-muted"><bdi>{u.text}</bdi></p>}</div>{action?.(u.id)}</li>
  ))}</ul>
}
export function PriceView({ price }: { price: Price }) {
  return (
    <dl className="grid gap-x-8 gap-y-2.5 text-[0.95rem] sm:grid-cols-2">
      {PRICE_ROWS.filter(([k]) => price[k]).map(([k, label]) => <Row key={k} label={label}><bdi>{amount(k, price[k])}</bdi></Row>)}
      {price.seasons.length > 0 && <Row label="Seasonal prices">{price.seasons.map((s, i) => <span key={i} className="block"><bdi>{s.name}</bdi>{tx(', ')}{day(s.from)} – {day(s.to)}, <bdi>€ {s.nightly}</bdi></span>)}</Row>}
    </dl>
  )
}
export const PriceLine = ({ p }: { p?: OfficialPrice }) => (p ? <><bdi className="font-semibold tabular-nums text-navy">€ {p.price.nightly}</bdi> <span className="text-sm text-muted">{tx('per night, since {date}', { date: day(p.from) })}</span></> : <span className="text-muted">{tx('No approved price')}</span>)

/* ---------- calendar ---------- */
const LOOK = { free: 'bg-[#e3f2e8] text-[#1d5636]', none: 'bg-[#f7e1de] text-error', unknown: 'bg-white text-muted' }
const look = (n: number | undefined) => (n === undefined ? LOOK.unknown : n ? LOOK.free : LOOK.none)
/** The big value is the approved one. A proposal is always drawn beside it, never instead of it. */
export function Availability({ calendar, unitId, total, ranges = [], stays = [], from, to, onPick }: { calendar: Db['calendar']; unitId: string; total: string; ranges?: Range[]; stays?: { checkIn: string; checkOut: string }[]; from?: string; to?: string; onPick?: (iso: string) => void }) {
  const [month, setMonth] = useState(() => { const d = fromISO(ranges[0]?.from ?? today()); return new Date(d.getFullYear(), d.getMonth(), 1) })
  const now = today()
  const move = (n: number) => setMonth(new Date(month.getFullYear(), month.getMonth() + n, 1))
  const lead = (month.getDay() + 6) % 7
  const size = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()
  const days = Array.from({ length: size }, (_, i) => toISO(new Date(month.getFullYear(), month.getMonth(), i + 1)))
  const weekday = new Intl.DateTimeFormat(locale(), { weekday: 'short' })
  const mark = (n: number, small?: boolean) => (n === 0 ? <X className={small ? 'size-3.5' : 'size-4'} strokeWidth={2.25} aria-hidden /> : total === '1' ? <Check className={small ? 'size-3.5' : 'size-4'} strokeWidth={2.25} aria-hidden /> : <span className="tabular-nums">{n}</span>)
  const legend: [string, string][] = [[LOOK.free, 'Available, approved by BHS'], [LOOK.none, 'Unavailable, approved by BHS'], [`${LOOK.unknown} border border-line`, 'Not defined'], ['border-2 border-dashed border-gold bg-white', 'Proposed, not active']]
  return (
    <div>
      <div className="mb-3 flex items-center justify-between gap-3">
        <h3 className="text-[1.1rem] first-letter:uppercase" aria-live="polite">{new Intl.DateTimeFormat(locale(), { month: 'long', year: 'numeric' }).format(month)}</h3>
        <span className="flex gap-1"><IconBtn label="Previous month" onClick={() => move(-1)}><ChevronLeft className="size-5 rtl:-scale-x-100" /></IconBtn><Btn onClick={() => setMonth(new Date(fromISO(now).getFullYear(), fromISO(now).getMonth(), 1))}>{tx('Today')}</Btn><IconBtn label="Next month" onClick={() => move(1)}><ChevronRight className="size-5 rtl:-scale-x-100" /></IconBtn></span>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-xs text-muted" aria-hidden>{Array.from({ length: 7 }, (_, i) => <span key={i} className="truncate py-1">{weekday.format(new Date(2024, 0, 1 + i))}</span>)}</div>
      <div className="grid grid-cols-7 gap-1">
        {days.map((iso, i) => {
          const [official, next] = [officialFree(calendar, unitId, iso), proposedFree(ranges, iso)]
          const chosen = !!from && iso >= from && iso <= (to || from)
          const stay = stays.some((s) => iso >= s.checkIn && iso < s.checkOut)
          const past = iso < now
          const name = [day(iso), `${tx('Approved now')}${tx(': ')}${freeText(official, total)}`, next !== undefined && `${tx('Proposed')}${tx(': ')}${freeText(next, total)}`, stay && tx('Confirmed stay')].filter(Boolean).join(tx(', '))
          const body = <>
            <span className="absolute start-1.5 top-1 text-xs tabular-nums opacity-80">{i + 1}</span>
            {stay && <span className="absolute end-1.5 top-1.5 size-2 rounded-full bg-navy" aria-hidden />}
            <span className="flex h-full items-end justify-center gap-1 pb-1 text-sm font-semibold">{official !== undefined && mark(official)}{next !== undefined && next !== official && <span className="grid min-w-5 place-items-center rounded border-2 border-dashed border-gold bg-white px-0.5 leading-tight text-navy">{mark(next, true)}</span>}</span>
          </>
          const cls = `relative h-14 w-full rounded-md ${look(official)} ${official === undefined ? 'border border-line' : ''} ${chosen ? 'outline-2 -outline-offset-2 outline-navy' : ''} ${iso === now ? 'underline' : ''} ${past ? 'opacity-50' : ''}`
          return onPick ? <button key={iso} type="button" data-day={iso} disabled={past} aria-label={name} aria-pressed={chosen} title={name} onClick={() => onPick(iso)} style={i ? undefined : { gridColumnStart: lead + 1 }} className={`${cls} enabled:hover:brightness-95`}>{body}</button> : <div key={iso} data-day={iso} role="img" aria-label={name} title={name} style={i ? undefined : { gridColumnStart: lead + 1 }} className={cls}>{body}</div>
        })}
      </div>
      <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-1.5 text-sm">{legend.map(([c, l]) => <li key={l} className="flex items-center gap-2"><span className={`size-4 rounded ${c}`} aria-hidden />{tx(l)}</li>)}{stays.length > 0 && <li className="flex items-center gap-2"><span className="size-2 rounded-full bg-navy" aria-hidden />{tx('Stay confirmed by BHS')}</li>}</ul>
    </div>
  )
}

/* ---------- files ---------- */
const kb = (n: number) => (n > 1e6 ? `${(n / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1000))} KB`)
export function FileLink({ f }: { f: FileRef }) {
  const data = fileData(f.id)
  const Icon = f.type.startsWith('image/') ? ImageIcon : FileText
  const body = <><Icon className="size-4 shrink-0" strokeWidth={1.75} aria-hidden /><span className="min-w-0 truncate"><bdi>{f.name}</bdi></span><span className="shrink-0 text-muted"><bdi>{kb(f.size)}</bdi></span></>
  const cls = 'inline-flex min-h-10 max-w-full items-center gap-2 rounded-lg border border-line bg-white px-3 text-sm text-navy'
  return data ? <a href={data} download={f.name} className={`${cls} hover:border-navy`}>{body}</a> : <span className={cls}>{body}</span>
}
export function FileButton({ label, images, many, tone, disabled, onDone }: { label: string; images?: boolean; many?: boolean; tone?: 'primary' | 'outline' | 'quiet'; disabled?: boolean; onDone: (files: FileRef[]) => void }) {
  const input = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const { toast } = useUi()
  const load = async (list: File[]) => {
    setBusy(true)
    const done: FileRef[] = []
    for (const file of list) { const r = await addFile(file, images); if ('ok' in r) done.push(r.ok); else toast(tx(r.error, { name: file.name }), true) }
    setBusy(false)
    if (done.length) onDone(done)
  }
  return <><input ref={input} type="file" hidden multiple={many} accept={images ? 'image/jpeg,image/png,image/webp,image/avif' : 'application/pdf,image/jpeg,image/png,image/webp,image/avif'} onChange={(e) => { const f = [...(e.target.files ?? [])]; e.target.value = ''; void load(f) }} /><Btn tone={tone} disabled={busy || disabled} onClick={() => input.current?.click()}><Paperclip className="size-4" strokeWidth={1.75} aria-hidden />{tx(busy ? 'Adding…' : label)}</Btn></>
}

/* ---------- conversations ---------- */
/** `side` is the reader. Read status comes from the time up to which the other side has read. */
export function Chat({ messages, side, otherRead, onSend, canAsk, closed }: { messages: Message[]; side: 'bhs' | 'partner'; otherRead: string; onSend: (text: string, files: FileRef[], ask: boolean) => boolean; canAsk?: boolean; closed?: boolean }) {
  const [text, setText] = useState('')
  const [files, setFiles] = useState<FileRef[]>([])
  const [ask, setAsk] = useState(false)
  const { toast } = useUi()
  const list = useRef<HTMLOListElement>(null)
  useEffect(() => { list.current?.scrollTo({ top: list.current.scrollHeight }) }, [messages.length])
  const send = () => {
    if (!text.trim() && !files.length) return
    if (!onSend(text.trim(), files, ask)) return toast('The message could not be sent.', true)
    setText('')
    setFiles([])
    setAsk(false)
  }
  const mine = (m: Message) => !!m.bhs === (side === 'bhs')
  const lastMine = messages.findLast(mine)
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <ol ref={list} tabIndex={0} aria-label={tx('Messages')} className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
        {messages.map((m) => (
          <li key={m.id} className={`flex ${mine(m) ? 'justify-end' : ''}`}><div className="max-w-[85%] sm:max-w-[75%]">
            <p className="mb-1 text-sm text-muted"><span className="font-semibold text-navy"><bdi>{m.by}</bdi></span>{m.bhs && ' (BHS)'}, {time(m.at)}</p>
            <div className={`rounded-xl px-4 py-2.5 text-[0.95rem] ${mine(m) ? 'bg-navy text-ivory' : 'bg-champagne-soft text-navy'}`}>
              {m.ask && <p className="mb-1 flex items-center gap-1.5 text-sm font-semibold"><CircleHelp className="size-4" aria-hidden />{tx('Clarification requested')}</p>}
              {m.text && <p dir="auto" className="whitespace-pre-line break-words text-current">{m.text}</p>}
              {m.files.length > 0 && <div className="mt-2 flex flex-wrap gap-2">{m.files.map((f) => <FileLink key={f.id} f={f} />)}</div>}
            </div>
            {m === lastMine && <p className="mt-1 text-end text-sm text-muted">{tx(m.at <= otherRead ? 'Read' : 'Sent')}</p>}
          </div></li>
        ))}
      </ol>
      <form className="border-t border-line p-3 sm:p-4" onSubmit={(e) => { e.preventDefault(); send() }}>
        {closed && <p className="mb-2 text-sm">{tx('This conversation is resolved. A new message opens it again.')}</p>}
        <textarea aria-label={tx('Your message')} placeholder={tx('Your message')} rows={2} maxLength={2000} value={text} className="field" onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send() } }} />
        {files.length > 0 && <ul className="mt-2 flex flex-wrap gap-2">{files.map((f) => <li key={f.id} className="flex min-w-0 max-w-full items-center"><FileLink f={f} /><IconBtn label={tx('Remove {name}', { name: f.name })} onClick={() => setFiles(files.filter((x) => x !== f))}><X className="size-4" /></IconBtn></li>)}</ul>}
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2"><span className="flex flex-wrap items-center gap-x-4"><FileButton many tone="quiet" label="Attach a file" onDone={(f) => setFiles([...files, ...f])} />{canAsk && <Tick label="Ask for a clarification" checked={ask} onChange={setAsk} />}</span><Btn type="submit" tone="primary" disabled={!text.trim() && !files.length}><Send className="size-4 rtl:-scale-x-100" strokeWidth={1.75} aria-hidden />{tx('Send')}</Btn></div>
      </form>
    </div>
  )
}
export const SIMULATED = 'Demonstration: messages are exchanged inside this browser only. No server or messaging service is connected.'

/* ---------- history ---------- */
export const Steps = ({ steps }: { steps: Step[] }) => <ol className="divide-y divide-line">{[...steps].reverse().map((s, i) => <li key={i} className="px-5 py-3 text-[0.95rem]"><p className="flex flex-wrap justify-between gap-x-4"><span className="font-semibold text-navy">{tx(STEP_NAMES[s.action])}</span><span className="text-sm text-muted"><bdi>{s.by}</bdi>{tx(', ')}{time(s.at)}</span></p>{s.text && <p dir="auto" className="mt-0.5 whitespace-pre-line break-words">{s.text}</p>}</li>)}</ol>
const Changes = ({ list }: { list: Change[] }) => <ul className="mt-1.5 space-y-0.5 text-sm">{list.map((c, i) => <li key={i} className="flex flex-wrap items-center gap-x-1.5"><span className="text-muted">{tx(c.label)}:</span><bdi className="line-through decoration-error/60">{tx(c.before) || '–'}</bdi><ArrowRight className="size-3.5 rtl:-scale-x-100" aria-hidden /><bdi className="font-semibold text-navy">{tx(c.after) || '–'}</bdi></li>)}</ul>
export function History({ rows, about, first = 15 }: { rows: Audit[]; about?: (a: Audit) => string; first?: number }) {
  const [size, setSize] = useState(first)
  const [open, setOpen] = useState<string>()
  if (!rows.length) return <Empty>No activity yet.</Empty>
  return <><ul>{rows.slice(0, size).map((a) => (
    <li key={a.id} className="border-t border-line px-5 py-3 text-[0.95rem] first:border-0">
      <p className="flex flex-wrap justify-between gap-x-6"><span className="min-w-0"><span className="font-semibold text-navy">{tx(AUDIT_NAMES[a.type])}</span>{[about?.(a), a.detail].filter(Boolean).map((x, i) => <span key={i}>{tx(', ')}<bdi>{tx(x!)}</bdi></span>)}</span><span className="text-sm text-muted"><bdi>{a.by}</bdi>{tx(', ')}{time(a.at)}</span></p>
      {!!a.changes?.length && <><button type="button" aria-expanded={open === a.id} className="min-h-8 text-sm font-semibold text-navy hover:underline" onClick={() => setOpen(open === a.id ? undefined : a.id)}>{tx(open === a.id ? 'Hide old and new values' : 'Old and new values')}</button>{open === a.id && <Changes list={a.changes} />}</>}
    </li>
  ))}</ul>{rows.length > size && <div className="px-5 py-3"><Btn onClick={() => setSize(size + 20)}>{tx('Show more')}</Btn></div>}</>
}

const SUBJECT: Record<string, string> = SUB_KIND_NAMES
/** Written once for both sides. */
export function noticeText(n: Notice): string {
  const kind = n.kind ? tx(SUBJECT[n.kind]) : ''
  if (n.to === 'partner' && n.kind === 'registration') return tx({ approved: 'BHS approved your registration', rejected: 'BHS rejected your registration', changes: 'BHS asks for more information about your registration' }[n.type as 'approved'] ?? '')
  return ({
    registered: tx('New partner registration'), submitted: tx('{kind} to review', { kind }), resubmitted: tx('{kind} sent again', { kind }), message: tx('New message'), answered: tx('A partner answered a stay request'),
    approved: tx('{kind}: approved', { kind }), rejected: tx('{kind}: rejected', { kind }), changes: tx('{kind}: BHS asks for changes', { kind }), suspended: tx(n.kind ? 'BHS suspended a property' : 'Your account is suspended'), reactivated: tx(n.kind ? 'A property is active again' : 'Your account is active again'),
    published: tx('BHS published a property'), unpublished: tx('BHS unpublished a property'), asked: tx('BHS asks about a stay'), booked: tx('Booking confirmed by BHS'), bookingCancelled: tx('Booking cancelled by BHS'), agreement: tx('Agreement updated'),
  } as Record<string, string>)[n.type]
}
