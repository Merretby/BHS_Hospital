import { useState } from 'react'
import { tx } from '../admin/i18n'
import { Choice, Input, Modal, useUi } from '../admin/ui'
import { may, staffDo } from './access'
import { checkStay, draftOf, Foot, StayInputs, stayOf, type StayDraft } from './forms'
import { BOOKING_NAMES, BOOKING_STATUSES, INVOICE_NAMES, INVOICE_STATUSES, QUOTE_NAMES, QUOTE_STATUSES, type Booking, type BookingStatus, type Invoice, type InvoiceStatus, type Quote, type QuoteStatus, type Request, type View } from './model'
import { propertyName, STORE_FULL } from './parts'
import { day, NO_MEDICAL, today } from './schema'
import { nextId } from './store'

/* Quotes, bookings and invoices, as the BHS team records them. Nothing is sent, charged or reserved. */
type Errors = Record<string, string>
const inDays = (n: number) => new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10)
const amountOf = (s: string) => { const n = s.replace(/\s/g, ''); return /^\d{1,7}([.,]\d{1,2})?$/.test(n) ? Number(n.replace(',', '.')) : 0 }
const AMOUNT = 'Indiquez un montant en euros, par exemple 1250 ou 1250,50.'
const pairs = <T extends string>(list: readonly T[], names: Record<T, string>) => list.map((x) => [x, names[x]] as const)
const requestLabel = (r: Request) => `${r.id}, ${propertyName(r.property)}, ${day(r.checkIn)}`
const focusError = () => requestAnimationFrame(() => document.querySelector<HTMLElement>('dialog [aria-invalid="true"]')?.focus())
/** A quote that is declined or expired can be replaced. */
export const canQuote = (v: View, r: Request) => r.status !== 'cancelled' && r.status !== 'confirmed' && !v.quotes!.some((q) => q.requestId === r.id && q.status !== 'declined' && q.status !== 'expired')
export const canBook = (v: View, r: Request) => r.status !== 'cancelled' && !v.bookings!.some((b) => b.requestId === r.id)
export const toInvoice = (v: View) => v.bookings!.filter((b) => b.status !== 'cancelled' && !v.invoices!.some((f) => f.bookingId === b.id && f.status !== 'cancelled'))

function useSaved(onClose: () => void) {
  const { toast } = useUi()
  return (ok: boolean, text: string) => { toast(ok ? text : STORE_FULL, !ok); if (ok) onClose() }
}

export function QuoteForm({ v, quote, requestId, onClose }: { v: View; quote?: Quote; requestId?: string; onClose: () => void }) {
  const done = useSaved(onClose)
  const requests = v.requests!.filter((r) => (quote ? r.id === quote.requestId : canQuote(v, r)))
  const [s, set] = useState({ request: quote?.requestId ?? requestId ?? requests[0]?.id ?? '', amount: quote ? String(quote.amount).replace('.', ',') : '', date: quote?.date ?? today(), validUntil: quote?.validUntil ?? inDays(14), status: quote?.status ?? ('draft' as QuoteStatus) })
  const [errors, setErrors] = useState<Errors>({})
  const save = () => {
    const found: Errors = {}
    if (!s.request) found.request = 'Choisissez une demande.'
    if (!amountOf(s.amount)) found.amount = AMOUNT
    if (!s.date) found.date = 'Indiquez la date du devis.'
    if (s.validUntil && s.validUntil < s.date) found.validUntil = 'Cette date précède celle du devis.'
    setErrors(found)
    if (Object.keys(found).length) return void focusError()
    const sent = s.status === 'sent' && quote?.status !== 'sent'
    done(staffDo('quotes', v.id, sent ? 'quoteSent' : quote ? 'quoteUpdated' : 'quoteDraft', quote?.id ?? '', (d) => {
      const values = { requestId: s.request, amount: amountOf(s.amount), date: s.date, validUntil: s.validUntil, status: s.status }
      const id = quote?.id ?? nextId('DEV', d.quotes)
      if (quote) Object.assign(d.quotes.find((q) => q.id === id)!, values)
      else d.quotes.push({ id, ...values })
      const r = d.requests.find((x) => x.id === s.request)!
      if (s.status !== 'draft' && (r.status === 'new' || r.status === 'review')) r.status = 'quote'
      return id
    }), 'Devis enregistré. Rien n’a été envoyé au client.')
  }
  return (
    <Modal title={quote ? tx('Modifier le devis {id}', { id: quote.id }) : 'Préparer un devis'} onClose={onClose} footer={<Foot onClose={onClose} onSave={save} />}>
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="sm:col-span-2"><Choice label="Demande liée" value={s.request} disabled={!!quote} error={errors.request} options={requests.map((r) => [r.id, requestLabel(r)] as const)} onValue={(request) => set({ ...s, request })} /></div>
        <Input label="Montant en euros (donnée de démonstration)" inputMode="decimal" value={s.amount} error={errors.amount} onValue={(amount) => set({ ...s, amount })} />
        <Choice label="Statut" value={s.status} options={pairs(QUOTE_STATUSES, QUOTE_NAMES)} onValue={(x) => set({ ...s, status: x as QuoteStatus })} hint="Le client voit un devis dès qu’il est « Envoyé »." />
        <Input label="Date du devis" type="date" value={s.date} error={errors.date} onValue={(date) => set({ ...s, date })} />
        <Input label="Valable jusqu’au" type="date" value={s.validUntil} error={errors.validUntil} onValue={(validUntil) => set({ ...s, validUntil })} />
      </div>
    </Modal>
  )
}

export function BookingForm({ v, booking, request, onClose }: { v: View; booking?: Booking; request?: Request; onClose: () => void }) {
  const done = useSaved(onClose)
  const full = may('bookings')
  const [s, set] = useState<StayDraft>(() => draftOf(booking ?? request))
  const [more, setMore] = useState({ arrival: booking?.arrival ?? '', unit: booking?.unit ?? '', status: booking?.status ?? ('confirmed' as BookingStatus) })
  const [errors, setErrors] = useState<ReturnType<typeof checkStay>>({})
  // The property team follows the stay itself. Cancelling stays with the reservations team.
  const statuses = full ? BOOKING_STATUSES : BOOKING_STATUSES.filter((x) => x !== 'cancelled')
  const save = () => {
    const found = full ? checkStay(s, true) : {}
    setErrors(found)
    if (Object.keys(found).length) return void focusError()
    done(staffDo(full ? 'bookings' : 'stay', v.id, booking ? 'bookingUpdated' : 'bookingConfirmed', booking?.id ?? '', (d) => {
      const id = booking?.id ?? nextId('RES', d.bookings)
      const status = booking ? more.status : 'confirmed'
      const values = { ...(full ? stayOf(s) : { ops: s.ops.trim() }), arrival: more.arrival, unit: more.unit.trim(), status }
      if (booking) Object.assign(d.bookings.find((b) => b.id === id)!, values)
      else d.bookings.push({ id, clientId: v.id, requestId: request!.id, ...stayOf(s), ...values })
      // A confirmed booking means the client agreed to the quote that was sent
      if (!booking) for (const q of d.quotes) if (q.requestId === request!.id && q.status === 'sent') q.status = 'accepted'
      if (full) d.requests.find((r) => r.id === (booking?.requestId ?? request!.id))!.status = status === 'cancelled' ? 'cancelled' : 'confirmed'
      return id
    }), booking ? 'Réservation enregistrée.' : 'Réservation enregistrée et demande confirmée.')
  }
  return (
    <Modal wide={full} title={booking ? tx('Modifier la réservation {id}', { id: booking.id }) : tx('Créer la réservation pour {id}', { id: request!.id })} onClose={onClose} footer={<Foot onClose={onClose} onSave={save} label={booking ? 'Enregistrer' : 'Confirmer la réservation'} />}>
      {!booking && <p className="mb-5 rounded-lg bg-champagne-soft px-4 py-3 text-[0.95rem]">{tx('Enregistrez une réservation uniquement après la confirmation écrite de BHS. Rien n’est réservé ni envoyé depuis cette démonstration.')}</p>}
      {full && <div className="mb-5"><StayInputs s={s} set={set} errors={errors} travellers={v.travellers ?? []} /></div>}
      {!full && <p className="mb-5 text-[0.95rem]"><span className="font-semibold text-navy">{propertyName(s.property)}</span>, {tx('{from} au {to}', { from: day(s.checkIn), to: day(s.checkOut) })}</p>}
      <div className={`grid gap-5 sm:grid-cols-2 ${full ? 'border-t border-line pt-5 lg:grid-cols-3' : ''}`}>
        <Input label="Heure d’arrivée prévue" type="time" value={more.arrival} onValue={(arrival) => setMore({ ...more, arrival })} />
        <Input label="Chambre ou appartement préparé" maxLength={80} value={more.unit} onValue={(unit) => setMore({ ...more, unit })} />
        {booking && <Choice label="Statut de la réservation" value={more.status} disabled={!full && booking.status === 'cancelled'} options={(!full && booking.status === 'cancelled' ? pairs(['cancelled'] as const, BOOKING_NAMES) : pairs(statuses, BOOKING_NAMES))} onValue={(x) => setMore({ ...more, status: x as BookingStatus })} />}
        {!full && <div className="sm:col-span-2"><Input label="Besoins pour le séjour" value={s.ops} maxLength={600} onValue={(ops) => set({ ...s, ops })} hint={NO_MEDICAL} /></div>}
      </div>
    </Modal>
  )
}

export function InvoiceForm({ v, invoice, onClose }: { v: View; invoice?: Invoice; onClose: () => void }) {
  const done = useSaved(onClose)
  const bookings = invoice ? v.bookings!.filter((b) => b.id === invoice.bookingId) : toInvoice(v)
  const quoted = (id: string) => { const b = v.bookings!.find((x) => x.id === id); const q = v.quotes!.find((x) => x.requestId === b?.requestId && x.status === 'accepted'); return q ? String(q.amount).replace('.', ',') : '' }
  const first = invoice?.bookingId ?? bookings[0]?.id ?? ''
  const [s, set] = useState({ booking: first, amount: invoice ? String(invoice.amount).replace('.', ',') : quoted(first), issued: invoice?.issued ?? today(), due: invoice?.due ?? inDays(30), status: invoice?.status ?? ('pending' as InvoiceStatus) })
  const [errors, setErrors] = useState<Errors>({})
  const save = () => {
    const found: Errors = {}
    if (!s.booking) found.booking = 'Choisissez une réservation.'
    if (!amountOf(s.amount)) found.amount = AMOUNT
    if (!s.issued) found.issued = 'Indiquez la date d’émission.'
    if (!s.due) found.due = 'Indiquez la date d’échéance.'
    else if (s.due < s.issued) found.due = 'L’échéance précède l’émission.'
    setErrors(found)
    if (Object.keys(found).length) return void focusError()
    done(staffDo('invoices', v.id, invoice ? 'invoiceUpdated' : 'invoiceCreated', invoice?.id ?? '', (d) => {
      const values = { bookingId: s.booking, amount: amountOf(s.amount), issued: s.issued, due: s.due, status: s.status }
      const id = invoice?.id ?? nextId('FAC', d.invoices)
      if (invoice) Object.assign(d.invoices.find((f) => f.id === id)!, values)
      else d.invoices.push({ id, ...values })
      return id
    }), 'Facture enregistrée. Aucun paiement n’est traité.')
  }
  return (
    <Modal title={invoice ? tx('Modifier la facture {id}', { id: invoice.id }) : 'Créer une facture'} onClose={onClose} footer={<Foot onClose={onClose} onSave={save} />}>
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="sm:col-span-2"><Choice label="Réservation liée" value={s.booking} disabled={!!invoice} error={errors.booking} options={bookings.map((b) => [b.id, `${b.id}, ${propertyName(b.property)}, ${day(b.checkIn)}`] as const)} onValue={(booking) => set({ ...s, booking, amount: quoted(booking) })} /></div>
        <Input label="Montant en euros (donnée de démonstration)" inputMode="decimal" value={s.amount} error={errors.amount} onValue={(amount) => set({ ...s, amount })} />
        <Choice label="Statut du paiement" value={s.status} options={pairs(INVOICE_STATUSES, INVOICE_NAMES)} onValue={(x) => set({ ...s, status: x as InvoiceStatus })} />
        <Input label="Date d’émission" type="date" value={s.issued} error={errors.issued} onValue={(issued) => set({ ...s, issued })} />
        <Input label="Date d’échéance" type="date" value={s.due} error={errors.due} onValue={(due) => set({ ...s, due })} />
      </div>
    </Modal>
  )
}
