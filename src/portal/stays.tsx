import { useEffect, type ReactNode } from 'react'
import { Link, Navigate, NavLink, useSearchParams } from 'react-router-dom'
import { ArrowRight, CalendarDays, ChevronDown, CircleCheck, Clock, Hand, KeyRound, List, Plus, Users } from 'lucide-react'
import { adminLang, count, tx } from '../admin/i18n'
import { Thumb } from '../admin/photos'
import { RequestStatusDot } from '../admin/enquiry'
import { Panel, useUi } from '../admin/ui'
import { isOrg, type Booking, type Invoice, type Quote, type Request, type Stay, type View } from '../clients/model'
import { BookingTag, DataTable, INVOICE_COLUMNS, propertyName, propertyPhoto, STORE_FULL, Sub } from '../clients/parts'
import { allowed, portalDo, requesterName, type Account } from '../clients/portal'
import { day, fullName, money, TIER_FR, today } from '../clients/schema'
import { followQuote } from '../clients/store'
import { WhatsAppIcon } from '../components/ui'
import { waHref } from '../config/site'
import { LIVE } from '../i18n/dicts'
import { nightsBetween } from '../utils/dates'
import { big, colon, Title, type Screen } from './kit'

/** A request and the booking that follows from it are one stay for the client, so they share one card. */
export interface Item { id: string; stay: Stay; request?: Request; booking?: Booking; quote?: Quote; group: 'answer' | 'waiting' | 'confirmed' | 'past' }
export const canAnswer = (a: Account) => allowed(a, 'quotes') && allowed(a, 'requests')
const expired = (q: Quote) => !!q.validUntil && q.validUntil < today()

export function itemsOf(a: Account, v: View): Item[] {
  const now = today()
  const booked = v.bookings!.map((b): Item => ({ id: b.id, stay: b, booking: b, request: v.requests?.find((r) => r.id === b.requestId), group: b.status === 'done' || b.status === 'cancelled' || b.checkOut < now ? 'past' : 'confirmed' }))
  const asked = (v.requests ?? []).filter((r) => !v.bookings!.some((b) => b.requestId === r.id)).map((r): Item => {
    const quote = v.quotes?.filter((q) => q.requestId === r.id).at(-1)
    return { id: r.id, stay: r, request: r, quote, group: r.status === 'cancelled' ? 'past' : r.status === 'quote' && quote?.status === 'sent' && canAnswer(a) ? 'answer' : 'waiting' }
  })
  return [...asked, ...booked].sort((x, y) => x.stay.checkIn.localeCompare(y.stay.checkIn))
}

/* ---------- progress ---------- */
export const STEPS = ['Demande envoyée', 'Devis préparé', 'Devis envoyé', 'Offre acceptée', 'Confirmée par BHS'] as const
const AT: Partial<Record<Request['status'], number>> = { new: 1, review: 1, prepared: 2, quote: 3, accepted: 4, confirmed: 5 }
function Progress({ status }: { status: Request['status'] }) {
  const n = AT[status]
  if (!n) return null
  return (
    <div className="@container">
      <p className="mb-2 text-sm @2xl:sr-only"><strong className="font-semibold text-navy">{tx('Étape {n} sur 5', { n })}</strong>{colon()}{tx(STEPS[n - 1])}</p>
      <ol className="grid grid-cols-5 gap-1.5" aria-hidden>{STEPS.map((s, i) => (
        <li key={s}><span className={`block h-1.5 rounded-full ${i < n ? 'bg-[#2f7a4f]' : 'bg-line'}`} /><span className={`mt-1.5 hidden text-xs leading-snug @2xl:block ${i === n - 1 ? 'font-semibold text-navy' : 'text-muted'}`}>{tx(s)}</span></li>
      ))}</ol>
    </div>
  )
}

/** What happens now, in one or two sentences. */
function nextStep(a: Account, i: Item): string {
  const s = i.request!.status
  if (s === 'new') return 'Votre demande est enregistrée. BHS l’étudie, puis vous prépare un devis. Vous n’avez rien à faire pour le moment.'
  if (s === 'review') return 'BHS étudie votre demande. Vous n’avez rien à faire pour le moment.'
  if (s === 'prepared') return 'BHS termine votre devis. Vous le trouverez ici dès qu’il est envoyé.'
  if (s === 'quote') return i.group !== 'answer' ? 'Le devis est envoyé. La personne qui gère les devis dans votre organisation doit y répondre.' : expired(i.quote!) ? 'La validité de ce devis est dépassée. Contactez BHS pour en recevoir un nouveau.' : 'Votre devis est prêt. Acceptez-le pour continuer, ou refusez-le si l’offre ne vous convient pas.'
  if (s === 'accepted') return isOrg(a.client.category) ? 'Le devis est accepté. La réservation n’est pas encore confirmée : attendez la confirmation écrite de BHS.' : 'Vous avez accepté le devis. Votre réservation n’est pas encore confirmée : attendez la confirmation écrite de BHS.'
  return 'BHS a confirmé cette demande.'
}

/** The client answers a quote. Accepting it is not a booking: BHS still has to confirm in writing. */
export function QuoteAnswer({ a, q }: { a: Account; q: Quote }) {
  const { ask, toast } = useUi()
  if (q.status !== 'sent' || !canAnswer(a)) return null
  if (expired(q)) return <Sub>{tx('La validité de ce devis est dépassée. Contactez BHS.')}</Sub>
  const answer = async (status: 'accepted' | 'declined') => {
    const yes = status === 'accepted'
    if (!(await ask({ title: tx(yes ? 'Accepter le devis {id} ?' : 'Refuser le devis {id} ?', { id: q.id }), text: yes ? 'BHS est informé de votre accord. Votre réservation est confirmée lorsque vous recevez la confirmation écrite de BHS.' : 'BHS peut vous préparer une autre offre.', confirm: yes ? 'Accepter le devis' : 'Refuser le devis', danger: !yes }))) return
    const ok = portalDo(a, 'requests', yes ? 'quoteAccepted' : 'quoteDeclined', q.id, (d) => {
      const mine = d.quotes.find((x) => x.id === q.id)
      const request = d.requests.find((x) => x.id === q.requestId && x.clientId === a.client.id)
      if (!mine || !request || mine.status !== 'sent') return
      mine.status = status
      followQuote(request, mine)
    })
    toast(ok ? (yes ? 'Devis accepté. BHS vous adresse ensuite sa confirmation écrite.' : 'Devis refusé.') : STORE_FULL, !ok)
  }
  return <span className="flex flex-wrap gap-2"><button type="button" className={big('primary')} onClick={() => void answer('accepted')}>{tx('Accepter le devis')}</button><button type="button" className={big()} onClick={() => void answer('declined')}>{tx('Refuser')}</button></span>
}

/* ---------- one stay ---------- */
const Line = ({ icon: Icon, children }: { icon: typeof Users; children: ReactNode }) => <li className="flex gap-2.5"><Icon className="mt-1 size-4 shrink-0 text-gold" strokeWidth={1.75} aria-hidden /><span className="min-w-0">{children}</span></li>
const Fold = ({ open, icon: Icon, title, children }: { open?: boolean; icon: typeof Users; title: string; children: ReactNode }) => (
  <details open={open} className="group/fold border-t border-line"><summary className="flex min-h-13 cursor-pointer list-none items-center gap-3 px-5 font-semibold text-navy hover:bg-ivory/70 focus-visible:-outline-offset-2 [&::-webkit-details-marker]:hidden"><Icon className="size-5 shrink-0 text-gold" strokeWidth={1.5} aria-hidden /><span className="flex-1">{tx(title)}</span><ChevronDown className="size-5 shrink-0 transition-transform group-open/fold:rotate-180" strokeWidth={1.75} aria-hidden /></summary><div className="px-5 pb-5 pt-1">{children}</div></details>
)

export function StayCard({ a, v, item, guide }: { a: Account; v: View; item: Item; /** Shows the arrival steps unfolded */ guide?: boolean }) {
  const { ask, toast } = useUi()
  const { stay: s, request: r, booking: b, quote: q } = item
  const nights = nightsBetween(s.checkIn, s.checkOut)
  const names = s.travellerIds.map((id) => v.travellers?.find((t) => t.id === id)).filter((t) => !!t).map(fullName).join(tx(', '))
  const by = r && requesterName(a, r.requesterId)
  const asked = !r || !isOrg(a.client.category) ? '' : r.requesterId === a.id ? tx('demandé par vous') : by ? tx('demandé par {name}', { name: by }) : tx('saisie par BHS')
  const can = allowed(a, 'requests') && !!r && !b
  const cancel = async () => {
    if (!(await ask({ title: tx('Annuler la demande {id} ?', { id: r!.id }), text: 'BHS ne cherchera plus d’hébergement pour cette demande.', confirm: 'Annuler la demande', danger: true }))) return
    const ok = portalDo(a, 'requests', 'requestUpdated', r!.id, (d) => { const x = d.requests.find((y) => y.id === r!.id); if (x && x.status !== 'confirmed') x.status = 'cancelled' })
    toast(ok ? 'Demande annulée.' : STORE_FULL, !ok)
  }
  const past = item.group === 'past'
  return (
    <article id={item.id} className={`scroll-mt-24 overflow-clip rounded-xl border bg-white ${item.group === 'answer' ? 'border-[#eebc62]' : 'border-line'}`}>
      <div className="sm:grid sm:grid-cols-[13rem_minmax(0,1fr)]">
        <Thumb id={propertyPhoto(s.property) || 'brussels-cinquantenaire'} className={`h-28 w-full sm:h-full sm:min-h-44 ${past ? 'opacity-70' : ''}`} />
        <div className="min-w-0 p-5">
          <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1.5"><h3 className="text-[1.3rem]">{s.property ? propertyName(s.property) : tx('Hébergement à choisir avec BHS')}</h3>{b ? <BookingTag status={b.status} /> : r && <RequestStatusDot status={r.status} />}</div>
          <p className="mt-0.5 text-sm text-muted">{[tx(TIER_FR[s.tier] ?? ''), s.rooms > 1 && count('unit', s.rooms), tx(b ? 'réservation {id}' : 'demande {id}', { id: item.id }), asked].filter(Boolean).join(tx(', '))}</p>
          <ul className="mt-3.5 space-y-1.5 text-navy">
            <Line icon={CalendarDays}><strong className="font-semibold">{tx('Du {from} au {to}', { from: day(s.checkIn), to: day(s.checkOut) })}</strong> <span className="whitespace-nowrap text-muted">({count('night', nights)})</span></Line>
            <Line icon={Users}>{count('guest', s.guests)}{names && <span className="text-muted">{colon()}{names}</span>}</Line>
          </ul>
        </div>
      </div>
      {r && !b && !past && (
        <div className="space-y-4 border-t border-line p-5">
          <Progress status={r.status} />
          <p className={`flex gap-3 rounded-lg px-4 py-3 ${item.group === 'answer' ? 'bg-[#fff1d6] text-navy' : 'bg-ivory'}`}>{item.group === 'answer' ? <Hand className="mt-0.5 size-5 shrink-0 text-[#96590a]" strokeWidth={1.75} aria-hidden /> : <Clock className="mt-0.5 size-5 shrink-0 text-gold" strokeWidth={1.75} aria-hidden />}<span>{tx(nextStep(a, item))}</span></p>
          {item.group === 'answer' && q && (
            <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
              <p><span className="block text-sm text-muted">{tx('Montant du devis (montant de démonstration)')}</span><span className="font-serif text-[1.9rem] leading-tight tabular-nums text-navy">{money(q.amount)}</span>{q.validUntil && <Sub>{tx('valable jusqu’au {date}', { date: day(q.validUntil) })}</Sub>}</p>
              {expired(q) ? <Link to="/espace-client/aide" className={big('primary')}>{tx('Contacter BHS')}</Link> : <QuoteAnswer a={a} q={q} />}
            </div>
          )}
          {can && <p className="-mb-2 flex flex-wrap gap-x-6">{(r.status === 'new' || r.status === 'review') && <Link to={`/espace-client/demande?modifier=${r.id}`} className="link inline-flex min-h-11 items-center">{tx('Modifier la demande')}</Link>}<button type="button" className="inline-flex min-h-11 items-center text-muted underline underline-offset-4 hover:text-error" onClick={() => void cancel()}>{tx('Annuler la demande')}</button></p>}
        </div>
      )}
      {b && !past && <Fold open={guide} icon={KeyRound} title="Arrivée, clés et assistance"><Arrival b={b} /></Fold>}
    </article>
  )
}

/** Only for confirmed bookings. The addresses and steps are the ones of the public property page. */
function Arrival({ b }: { b: Booking }) {
  const { c, d } = LIVE[adminLang()]
  const steps = (d.properties[b.property]?.arrival || c.property.keysGeneric).split('\n').filter((x) => x.trim())
  return (
    <div className="grid gap-x-8 gap-y-5 md:grid-cols-2">
      <div><p className="mb-2 font-semibold text-navy">{tx('Le jour de votre arrivée')}</p><ol className="space-y-2.5">{steps.map((s, i) => <li key={s} className="flex gap-3"><span className="grid size-6 shrink-0 place-items-center rounded-full bg-champagne-soft text-sm font-semibold text-navy" aria-hidden>{i + 1}</span><span>{s}</span></li>)}</ol></div>
      <div><p className="mb-1 font-semibold text-navy">{tx('Pendant votre séjour')}</p><p>{tx('Écrivez à BHS sur WhatsApp en indiquant la référence {id}.', { id: b.id })}</p>
        <p className="mt-3 flex flex-wrap gap-2">{([['extend', c.home.stayExtend], ['issue', c.home.stayIssue]] as const).map(([k, l]) => <a key={k} href={waHref(c.wa[k])} target="_blank" rel="noopener noreferrer" className={big()}><WhatsAppIcon className="size-4" />{l}</a>)}</p></div>
    </div>
  )
}

/* ---------- the page ---------- */
export const NewButton = () => <Link to="/espace-client/demande" className={big('primary')}><Plus className="size-5" strokeWidth={1.75} aria-hidden />{tx('Demander un hébergement')}</Link>
const Group = ({ title, note, children }: { title: string; note?: string; children: ReactNode }) => <section><h2 className="text-[1.35rem]">{tx(title)}</h2>{note && <p className="mt-1">{tx(note)}</p>}<div className="mt-3.5 space-y-4">{children}</div></section>

/** The same stays, as cards or month by month. */
export const ViewSwitch = () => <nav aria-label={tx('Affichage')} className="mb-6 inline-flex rounded-full bg-white p-1 shadow-[0_1px_3px_rgb(17_46_70/0.07)]">{([['sejours', 'Liste', List], ['calendrier', 'Calendrier', CalendarDays]] as const).map(([to, label, Icon]) => <NavLink key={to} to={`/espace-client/${to}`} className={({ isActive }) => `inline-flex min-h-11 items-center gap-2 rounded-full px-5 text-[0.95rem] font-semibold transition-colors ${isActive ? 'bg-navy text-white' : 'text-navy hover:bg-ivory'}`}><Icon className="size-4" strokeWidth={1.75} aria-hidden />{tx(label)}</NavLink>)}</nav>

export function Stays({ a, v, title }: Screen) {
  const [params] = useSearchParams()
  const items = itemsOf(a, v)
  const of = (g: Item['group']) => items.filter((i) => i.group === g)
  const [answer, waiting, confirmed, past] = [of('answer'), of('waiting'), of('confirmed'), of('past').reverse()]
  const cards = (list: Item[]) => list.map((i) => <StayCard key={i.id} a={a} v={v} item={i} guide={params.get('arrivee') === i.id || (confirmed.length === 1 && i === confirmed[0])} />)
  const can = allowed(a, 'requests')
  // Opened from the calendar or from the list of things to do
  const wanted = params.get('voir')
  useEffect(() => { if (wanted) requestAnimationFrame(() => document.getElementById(wanted)?.scrollIntoView({ block: 'start' })) }, [wanted])
  // Address of the former form
  if (can && params.has('nouvelle')) return <Navigate to="/espace-client/demande" replace />
  return (
    <>
      <Title title={title} lead={a.role === 'traveller' ? 'Les séjours et les demandes où vous êtes voyageur.' : 'Chaque carte vous indique où en est le séjour et ce que vous avez à faire.'} action={can && <span className="lg:hidden"><NewButton /></span>} />
      <ViewSwitch />
      <div className="space-y-9">
        {answer.length > 0 && <Group title="Votre réponse est attendue">{cards(answer)}</Group>}
        {waiting.length > 0 && <Group title="Demandes en cours" note="Une demande ne réserve pas le logement. Votre séjour est réservé après la confirmation écrite de BHS.">{cards(waiting)}</Group>}
        {confirmed.length > 0 && <Group title="Séjours confirmés">{cards(confirmed)}</Group>}
        {!answer.length && !waiting.length && !confirmed.length && <Panel><p className="text-[1.05rem] text-navy">{tx('Vous n’avez aucun séjour à venir et aucune demande en cours.')}</p>{can && <p className="mt-1">{tx('Pour commencer, faites une demande : BHS vous répond avec un devis.')}</p>}</Panel>}
        {past.length > 0 && <details className="group/past" open={past.some((i) => i.id === wanted) || undefined}><summary className="inline-flex min-h-11 cursor-pointer list-none items-center gap-2 font-serif text-[1.35rem] text-navy [&::-webkit-details-marker]:hidden">{tx('Terminés et annulés ({n})', { n: past.length })}<ChevronDown className="size-5 transition-transform group-open/past:rotate-180" strokeWidth={1.75} aria-hidden /></summary><div className="mt-3.5 space-y-4">{cards(past)}</div></details>}
        {!!v.invoices?.length && a.role === 'self' && <Panel title="Factures" note="Montants de démonstration. Aucun paiement n’est possible ici." flush><DataTable<Invoice> rows={v.invoices} empty="Aucune facture." columns={INVOICE_COLUMNS} /></Panel>}
      </div>
    </>
  )
}

export const AllDone = () => <p className="flex items-center gap-3 rounded-xl border border-line bg-white px-5 py-4 text-navy"><CircleCheck className="size-6 shrink-0 text-[#2f7a4f]" strokeWidth={1.5} aria-hidden />{tx('Tout est à jour. Vous n’avez rien à faire pour le moment.')}</p>
export const Go = ({ to, children }: { to: string; children: string }) => <Link to={`/espace-client/${to}`} className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-navy hover:underline">{tx(children)}<ArrowRight className="size-4" strokeWidth={1.75} aria-hidden /></Link>
