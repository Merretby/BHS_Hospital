import { useId, useState, type ReactNode } from 'react'
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, Pencil, Upload } from 'lucide-react'
import type { PropertyData } from '../cms/model'
import { getDoc, propertyDocs } from '../cms/store'
import { docTitle } from '../admin/fields'
import { tx } from '../admin/i18n'
import { shrink } from '../admin/photos'
import { RequestStatusDot } from '../admin/enquiry'
import { Area, Avatar, Btn, Choice, Dot, Empty, IconBtn, Input, Panel, Tick, useUi } from '../admin/ui'
import { ACCOUNT_NAMES, BOOKING_NAMES, INVOICE_NAMES, QUOTE_NAMES, type AccountStatus, type Booking, type BookingStatus, type Invoice, type Quote, type QuoteStatus, type Request, type Stay, type Traveller } from './model'
import { check, countryName, countryOptions, day, fullName, money, SECTIONS, TIER_FR, today, type Field, type Section } from './schema'

export const STORE_FULL = 'Modification impossible : droits insuffisants ou stockage du navigateur plein.'

/* ---------- status ---------- */
type Tone = 'good' | 'wait' | 'off' | 'info' | 'bad'
const TAG: Record<Tone, string> = { good: 'bg-[#dcefe3] text-[#1d5636]', wait: 'bg-[#f0e5cf] text-[#6b4715]', off: 'bg-[#eceeef] text-muted', info: 'bg-[#dfe9f2] text-navy', bad: 'bg-[#f7e1de] text-error' }
const Tag = ({ tone, children }: { tone: Tone; children: string }) => <span className={`inline-flex w-fit items-center whitespace-nowrap rounded-md px-2 py-0.5 text-sm font-semibold ${TAG[tone]}`}>{tx(children)}</span>
export const AccountTag = ({ status }: { status: AccountStatus }) => <Dot tone={({ active: 'good', invited: 'wait', suspended: 'bad' } as const)[status]}>{tx(ACCOUNT_NAMES[status])}</Dot>
export const QuoteTag = ({ status }: { status: QuoteStatus }) => <Tag tone={({ draft: 'off', sent: 'wait', accepted: 'good', declined: 'bad', expired: 'off' } as const)[status]}>{QUOTE_NAMES[status]}</Tag>
export const BookingTag = ({ status }: { status: BookingStatus }) => <Tag tone={({ confirmed: 'good', staying: 'info', done: 'off', cancelled: 'bad' } as const)[status]}>{BOOKING_NAMES[status]}</Tag>
export const invoiceState = (f: Invoice) => (f.status === 'pending' && f.due < today() ? 'late' : f.status)
export const InvoiceTag = ({ invoice }: { invoice: Invoice }) => { const s = invoiceState(invoice); return <Tag tone={({ pending: 'wait', paid: 'good', cancelled: 'off', late: 'bad' } as const)[s]}>{INVOICE_NAMES[s]}</Tag> }

/* ---------- properties ---------- */
export const propertyName = (slug: string) => (getDoc(`property:${slug}`) ? docTitle(`property:${slug}`) : slug || tx('À définir'))
export const propertyOptions = () => propertyDocs().filter((d) => d.published && d.value.data.active).map((d) => [d.value.data.slug, docTitle(d.id)] as const)
export const propertyPhoto = (slug: string) => { const d = getDoc<PropertyData>(`property:${slug}`)?.value.data; return d?.hero || d?.photos[0]?.id || '' }
export const isHotel = (slug: string) => getDoc<PropertyData>(`property:${slug}`)?.value.data.kind === 'hotel'

/* ---------- tables ---------- */
const HEAD = 'px-3 py-2.5 text-start text-sm font-semibold text-muted first:ps-5 last:pe-5'
export interface Column<T> { label: string; cell: (row: T) => ReactNode; sort?: (row: T) => string | number; wrap?: boolean }
/** Where a table folds into blocks. Written out in full, because Tailwind reads the class names from the source. */
const FOLD = {
  normal: {
    table: 'w-full text-[0.95rem] @max-4xl:block',
    head: 'border-y border-line bg-ivory/70 @max-4xl:hidden',
    body: '@max-4xl:block @max-4xl:border-t @max-4xl:border-line',
    row: 'border-t border-line transition-colors first:border-t-0 hover:bg-ivory/60 @max-4xl:grid @max-4xl:gap-x-8 @max-4xl:gap-y-2 @max-4xl:px-5 @max-4xl:py-4 @xl:@max-4xl:grid-cols-2',
    cell: 'px-3 py-3 align-middle @4xl:first:ps-5 @4xl:last:pe-5 @max-4xl:p-0',
    first: '@max-4xl:col-span-full @max-4xl:block',
    next: '@max-4xl:grid @max-4xl:grid-cols-[8rem_minmax(0,1fr)] @max-4xl:gap-3',
    label: 'text-sm text-muted @4xl:hidden',
    line: '@4xl:whitespace-nowrap',
  },
  wide: {
    table: 'w-full text-[0.95rem] @max-5xl:block',
    head: 'border-y border-line bg-ivory/70 @max-5xl:hidden',
    body: '@max-5xl:block @max-5xl:border-t @max-5xl:border-line',
    row: 'border-t border-line transition-colors first:border-t-0 hover:bg-ivory/60 @max-5xl:grid @max-5xl:gap-x-8 @max-5xl:gap-y-2 @max-5xl:px-5 @max-5xl:py-4 @xl:@max-5xl:grid-cols-2',
    cell: 'px-3 py-3 align-middle @5xl:first:ps-5 @5xl:last:pe-5 @max-5xl:p-0',
    first: '@max-5xl:col-span-full @max-5xl:block',
    next: '@max-5xl:grid @max-5xl:grid-cols-[8rem_minmax(0,1fr)] @max-5xl:gap-3',
    label: 'text-sm text-muted @5xl:hidden',
    line: '@5xl:whitespace-nowrap',
  },
}
/** A table on wide screens, labelled blocks on phones. Sorting and pages included. */
export function DataTable<T extends { id: string }>({ rows, columns, empty, size = 0, initial, lit }: { rows: T[]; columns: (Column<T> | false | undefined)[]; empty: string; size?: number; initial?: { by: string; down: boolean }; lit?: string }) {
  const list = columns.filter((c) => !!c)
  const f = FOLD[list.length > 6 ? 'wide' : 'normal']
  const [sort, setSort] = useState(initial)
  const [page, setPage] = useState(0)
  const key = list.find((c) => c.label === sort?.by)?.sort
  const sorted = key ? [...rows].sort((a, b) => { const [x, y] = [key(a), key(b)]; return (typeof x === 'string' && typeof y === 'string' ? x.localeCompare(y, 'fr', { numeric: true }) : Number(x) - Number(y)) * (sort!.down ? -1 : 1) }) : rows
  const pages = size ? Math.max(1, Math.ceil(rows.length / size)) : 1
  const now = Math.min(page, pages - 1)
  const shown = size ? sorted.slice(now * size, (now + 1) * size) : sorted
  if (!rows.length) return <Empty>{empty}</Empty>
  return (
    <>
      {/* The table looks at its own width, not the screen's: beside a menu it folds into blocks earlier */}
      <div className="@container"><div className="relative overflow-x-auto"><table className={f.table}>
        <thead className={f.head}><tr>{list.map((c) => <th key={c.label} className={HEAD} aria-sort={!c.sort ? undefined : sort?.by === c.label ? (sort.down ? 'descending' : 'ascending') : 'none'}>{c.sort ? <button type="button" className="inline-flex min-h-8 items-center gap-1.5 whitespace-nowrap font-semibold hover:underline" onClick={() => setSort({ by: c.label, down: sort?.by === c.label && !sort.down })}>{tx(c.label)}{sort?.by === c.label && (sort.down ? <ArrowDown className="size-3.5" aria-hidden /> : <ArrowUp className="size-3.5" aria-hidden />)}</button> : <span className={c.label === 'Actions' ? 'sr-only' : 'whitespace-nowrap'}>{tx(c.label)}</span>}</th>)}</tr></thead>
        <tbody className={f.body}>{shown.map((r) => <tr key={r.id} className={`${f.row} ${lit === r.id ? 'bg-champagne-soft/50' : ''}`}>{list.map((c, i) => <td key={c.label} className={`${f.cell} ${i ? f.next : f.first}`}>{i > 0 && <span className={`${f.label} ${c.label === 'Actions' ? 'invisible' : ''}`}>{tx(c.label)}</span>}<div className={`min-w-0 ${c.wrap || !i ? '' : f.line}`}>{c.cell(r)}</div></td>)}</tr>)}</tbody>
      </table></div></div>
      {pages > 1 && (
        <nav aria-label={tx('Pages')} className="flex items-center justify-between gap-4 border-t border-line px-5 py-2.5 text-sm">
          <span>{tx('{from} à {to} sur {n}', { from: now * size + 1, to: Math.min(rows.length, (now + 1) * size), n: rows.length })}</span>
          <span className="flex items-center gap-1"><IconBtn label="Page précédente" disabled={!now} onClick={() => setPage(now - 1)}><ChevronLeft className="size-5" strokeWidth={1.75} /></IconBtn><span className="px-1 tabular-nums">{tx('Page {n} sur {total}', { n: now + 1, total: pages })}</span><IconBtn label="Page suivante" disabled={now === pages - 1} onClick={() => setPage(now + 1)}><ChevronRight className="size-5" strokeWidth={1.75} /></IconBtn></span>
        </nav>
      )}
    </>
  )
}
export const Sub = ({ children }: { children: ReactNode }) => <span className="block text-sm text-muted">{children}</span>
export const PersonCell = ({ name, sub }: { name: string; sub?: ReactNode }) => <span className="flex items-center gap-3"><Avatar name={name} /><span className="min-w-0"><span className="block font-semibold text-navy">{name}</span>{sub && <Sub>{sub}</Sub>}</span></span>
export const Email = ({ value }: { value: string }) => (value ? <a href={`mailto:${value}`} className="hover:underline [overflow-wrap:anywhere]">{value.split('@')[0]}<wbr />@{value.split('@')[1]}</a> : <span className="text-muted">{tx('Non renseigné')}</span>)

const names = (s: Stay, travellers?: Traveller[]) => s.travellerIds.map((id) => travellers?.find((t) => t.id === id)).filter((t) => !!t).map(fullName).join(', ')
type StayColumn<T> = Column<T>
/** Columns common to requests and bookings. */
export const stayColumns = <T extends Stay & { id: string }>(travellers?: Traveller[]): StayColumn<T>[] => [
  { label: 'Hébergement', wrap: true, sort: (r) => propertyName(r.property), cell: (r) => <span className="@4xl:block @4xl:min-w-32"><span className="text-navy">{propertyName(r.property)}</span><Sub>{tx(TIER_FR[r.tier] ?? '')}</Sub></span> },
  { label: 'Arrivée et départ', sort: (r) => r.checkIn, cell: (r) => <>{day(r.checkIn)}<Sub>{tx('au {date}', { date: day(r.checkOut) })}</Sub></> },
  { label: 'Voyageurs', wrap: true, sort: (r) => r.guests, cell: (r) => <span className="@4xl:block @4xl:min-w-28">{tx(r.guests > 1 ? '{n} personnes' : '{n} personne', { n: r.guests })}<Sub>{names(r, travellers)}</Sub></span> },
  { label: 'Unités', sort: (r) => r.rooms, cell: (r) => <span className="tabular-nums">{r.rooms}</span> },
]
export const ref = <T extends { id: string }>(extra?: (r: T) => ReactNode, label = 'Référence'): Column<T> => ({ label, sort: (r) => r.id, cell: (r) => <><span className="whitespace-nowrap font-semibold tabular-nums text-navy">{r.id}</span>{extra && <Sub>{extra(r)}</Sub>}</> })
export const requestStatus: Column<Request> = { label: 'Statut', sort: (r) => r.status, cell: (r) => <RequestStatusDot status={r.status} /> }
export const bookingStatus: Column<Booking> = { label: 'Statut', sort: (b) => b.status, cell: (b) => <BookingTag status={b.status} /> }
export const QUOTE_COLUMNS: Column<Quote>[] = [
  ref(), { label: 'Demande liée', sort: (q) => q.requestId, cell: (q) => q.requestId }, { label: 'Date du devis', sort: (q) => q.date, cell: (q) => <>{day(q.date)}<Sub>{q.validUntil && tx('valable jusqu’au {date}', { date: day(q.validUntil) })}</Sub></> },
  { label: 'Montant (démo)', sort: (q) => q.amount, cell: (q) => <span className="tabular-nums">{money(q.amount)}</span> }, { label: 'Statut', sort: (q) => q.status, cell: (q) => <QuoteTag status={q.status} /> },
]
export const INVOICE_COLUMNS: Column<Invoice>[] = [
  ref(), { label: 'Réservation liée', sort: (f) => f.bookingId, cell: (f) => f.bookingId }, { label: 'Montant (démo)', sort: (f) => f.amount, cell: (f) => <span className="tabular-nums">{money(f.amount)}</span> },
  { label: 'Émission', sort: (f) => f.issued, cell: (f) => day(f.issued) }, { label: 'Échéance', sort: (f) => f.due, cell: (f) => day(f.due) }, { label: 'Paiement', sort: invoiceState, cell: (f) => <InvoiceTag invoice={f} /> },
]

/* ---------- reading and editing a group of fields ---------- */
const shownValue = (f: Field, v = '') => (!v ? '' : f.type === 'country' ? countryName(v) : f.type === 'bool' ? tx('Oui') : f.type === 'multi' ? v.split(',').map((x) => tx(f.options!.find(([k]) => k === x)?.[1] ?? x)).join(', ') : f.type === 'select' ? tx(f.options!.find(([k]) => k === v)?.[1] ?? v) : v)
export function Facts({ rows, one }: { rows: [string, ReactNode][]; one?: boolean }) {
  return <dl className={`grid gap-x-8 gap-y-4 text-[0.95rem] ${one ? '' : 'sm:grid-cols-2 2xl:grid-cols-3'}`}>{rows.map(([label, value]) => <div key={label} className="min-w-0"><dt className="text-sm text-muted">{tx(label)}</dt><dd className="mt-0.5 whitespace-pre-line break-words text-navy">{typeof value === 'string' && value ? <bdi>{value}</bdi> : value || <span className="text-muted">{tx('Non renseigné')}</span>}</dd></div>)}</dl>
}
export function FieldInput({ f, value, error, onValue }: { f: Field; value: string; error?: string; onValue: (v: string) => void }) {
  const id = useId()
  const common = { label: f.label, hint: f.hint, error, onValue }
  if (f.type === 'bool') return <div className="sm:col-span-2"><Tick label={f.label} checked={!!value} onChange={(on) => onValue(on ? '1' : '')} /></div>
  if (f.type === 'multi') {
    const on = value ? value.split(',') : []
    return <fieldset className="sm:col-span-2"><legend id={id} className="label">{tx(f.label)}</legend><div className="grid gap-x-6 sm:grid-cols-3">{f.options!.map(([v, l]) => <Tick key={v} label={l} checked={on.includes(v)} onChange={(yes) => onValue(f.options!.map(([k]) => k).filter((k) => (k === v ? yes : on.includes(k))).join(','))} />)}</div></fieldset>
  }
  if (f.type === 'area') return <div className="sm:col-span-2"><Area {...common} value={value} maxLength={600} /></div>
  if (f.type === 'select' || f.type === 'country') return <Choice {...common} value={value} options={[['', f.required ? 'Choisir' : 'Non précisé'], ...(f.type === 'country' ? countryOptions() : f.options!)]} />
  return <Input {...common} type={f.type === 'number' ? 'text' : (f.type ?? 'text')} inputMode={f.type === 'number' ? 'numeric' : undefined} maxLength={160} value={value} required={f.required} />
}
/** Required fields are named by their error, so the labels stay short. */
export function useForm(fields: Field[], start: Record<string, string>) {
  const [values, setValues] = useState(start)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const inputs = fields.filter((f) => !f.when || values[f.when]).map((f) => <FieldInput key={f.key} f={f} value={values[f.key] ?? ''} error={errors[f.key]} onValue={(v) => setValues((old) => ({ ...old, [f.key]: v }))} />)
  const validate = (more: Record<string, string> = {}) => {
    const found = { ...check(fields, values), ...more }
    setErrors(found)
    if (Object.keys(found).length) requestAnimationFrame(() => document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus())
    // A question that is no longer asked keeps no answer
    return Object.keys(found).length ? undefined : Object.fromEntries(fields.map((f) => [f.key, f.when && !values[f.when] ? '' : (values[f.key] ?? '').trim()]))
  }
  return { values, setValues, errors, inputs, validate }
}

export function SectionCard({ section, title: own, values, onSave, hidden = [], children }: { section: Section; title?: string; values: Record<string, string>; onSave?: (v: Record<string, string>) => boolean; hidden?: string[]; children?: ReactNode }) {
  const { title: usual, note, fields: all } = SECTIONS[section]
  const title = own ?? usual
  const fields = all.filter((f) => !hidden.includes(f.key))
  const [editing, setEditing] = useState(false)
  return (
    <Panel title={title} note={note} action={onSave && !editing && <Btn onClick={() => setEditing(true)} aria-label={`${tx('Modifier')} : ${tx(title)}`}><Pencil className="size-4" strokeWidth={1.75} aria-hidden />{tx('Modifier')}</Btn>}>
      {children}
      {editing && onSave ? <SectionForm fields={fields} values={values} onSave={onSave} onClose={() => setEditing(false)} /> : <Facts rows={fields.filter((f) => !f.when || values[f.when]).map((f) => [tx(f.label).replace(tx(' (facultatif)'), ''), f.type === 'bool' && !values[f.key] ? tx('Non') : shownValue(f, values[f.key])])} />}
    </Panel>
  )
}
function SectionForm({ fields, values, onSave, onClose }: { fields: Field[]; values: Record<string, string>; onSave: (v: Record<string, string>) => boolean; onClose: () => void }) {
  const { toast } = useUi()
  const form = useForm(fields, values)
  const save = (e: React.FormEvent) => {
    e.preventDefault()
    const next = form.validate()
    if (!next) return
    const ok = onSave(next)
    toast(ok ? 'Modifications enregistrées.' : STORE_FULL, !ok)
    if (ok) onClose()
  }
  return <form noValidate onSubmit={save}><div className="grid gap-5 sm:grid-cols-2">{form.inputs}</div><div className="mt-6 flex flex-wrap gap-2"><button type="submit" className="inline-flex min-h-10 items-center rounded-lg bg-navy px-4 text-sm font-semibold text-ivory transition-colors hover:bg-navy-soft">{tx('Enregistrer')}</button><Btn onClick={onClose}>{tx('Annuler')}</Btn></div></form>
}

export function LogoField({ logo, name, onSave }: { logo?: string; name: string; onSave?: (logo?: string) => boolean }) {
  const { toast } = useUi()
  const id = useId()
  const load = async (file?: File) => {
    if (!file) return
    try {
      if (!/^image\/(png|jpeg|webp)$/.test(file.type)) throw new Error()
      const ok = onSave!(await shrink(file, 320))
      toast(ok ? 'Logo enregistré.' : STORE_FULL, !ok)
    } catch {
      toast('Ce fichier n’est pas une image PNG, JPEG ou WebP lisible.', true)
    }
  }
  return (
    <div className="mb-5 flex flex-wrap items-center gap-4 border-b border-line pb-5">
      <Logo logo={logo} name={name} />
      {onSave && <div className="flex flex-wrap items-center gap-2"><label htmlFor={id} className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-lg border border-[#cbc2ae] bg-white px-3.5 text-sm font-semibold text-navy transition-colors hover:border-navy has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-gold"><Upload className="size-4" strokeWidth={1.75} aria-hidden />{tx(logo ? 'Remplacer le logo' : 'Ajouter un logo')}<input id={id} type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={(e) => { void load(e.target.files?.[0]); e.target.value = '' }} /></label>{logo && <Btn tone="quiet" onClick={() => { const ok = onSave(undefined); toast(ok ? 'Logo retiré.' : STORE_FULL, !ok) }}>{tx('Retirer')}</Btn>}</div>}
    </div>
  )
}
export const Logo = ({ logo, name }: { logo?: string; name: string }) => (logo ? <img src={logo} alt="" className="h-14 w-24 rounded-lg border border-line bg-white object-contain p-1.5" /> : <Avatar name={name} className="size-14 !text-lg" />)

/** A row of figures inside one panel. */
export const Figures = ({ items }: { items: [string, ReactNode][] }) => <Panel flush><dl className="-mt-3 grid grid-cols-2 sm:auto-cols-fr sm:grid-flow-col sm:grid-cols-none">{items.map(([label, value]) => <div key={label} className="flex flex-col-reverse justify-end border-line px-5 py-4 max-sm:border-b max-sm:odd:border-e sm:not-last:border-e"><dt className="mt-2 text-sm">{tx(label)}</dt><dd className="font-serif text-[2rem] leading-none tabular-nums text-navy">{value}</dd></div>)}</dl></Panel>
