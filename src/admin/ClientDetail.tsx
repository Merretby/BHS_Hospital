import { useState, type ReactNode } from 'react'
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { CalendarCheck, FileText, Handshake, Pencil, Plus, Trash2 } from 'lucide-react'
import { canSeeClients, deleteClient, level, may, staffDo, staffView } from '../clients/access'
import { BookingForm, canBook, canQuote, InvoiceForm, QuoteForm, toInvoice } from '../clients/deals'
import { RequestForm } from '../clients/forms'
import { ACCOUNT_NAMES, CATEGORY_NAMES, EVENTS, isOrg, type AccountStatus, type Area as AccessArea, type Booking, type Event, type Invoice, type Note, type NoteScope, type Quote, type Request, type View } from '../clients/model'
import { AccountTag, bookingStatus, DataTable, Facts, Figures, INVOICE_COLUMNS, LogoField, QUOTE_COLUMNS, ref, requestStatus, SectionCard, stayColumns, STORE_FULL } from '../clients/parts'
import { MembersPanel, TravellersPanel, type Act } from '../clients/people'
import { countryName, day, fullName, infoSections, prefSections, TIER_FR, today, valuesOf, type Section } from '../clients/schema'
import { isActive, isUpcoming, putFields } from '../clients/store'
import { getState } from '../cms/store'
import { tx } from './i18n'
import { currentUser, newId, useCms } from './core'
import { NO_CLIENTS } from './Clients'
import Denied from './Denied'
import { may as mayPartner, staffDb } from '../partners/access'
import { AskPartner } from './partners/Requests'
import { abtn, Area, Btn, Choice, Empty, IconBtn, Page, Panel, Tabs, time, useUi } from './ui'

const TABS: [id: string, label: string, needs: AccessArea][] = [
  ['apercu', 'Vue d’ensemble', 'name'], ['informations', 'Informations', 'personal'], ['membres', 'Contacts & Membres', 'members'], ['voyageurs', 'Voyageurs', 'travellers'], ['demandes', 'Demandes', 'requests'],
  ['devis', 'Devis', 'quotes'], ['reservations', 'Réservations', 'bookings'], ['facturation', 'Facturation', 'invoices'], ['historique', 'Historique', 'history'], ['notes', 'Notes internes', 'notes'],
]
const crumbs: [string, string][] = [['Clients & organisations', '/admin/clients']]
const back: [string, string] = ['/admin/clients', 'Retour à la liste des clients']
const icon = { className: 'size-4', strokeWidth: 1.75 }

export default function ClientDetail() {
  useCms()
  const { id, tab = 'apercu' } = useParams()
  const v = staffView(id)
  if (!canSeeClients()) return <Denied text={NO_CLIENTS} />
  if (!v) return level('name') === 'full' ? <Page title="Fiche introuvable" crumbs={crumbs}><Panel><p>{tx('Cette fiche n’existe pas ou a été supprimée.')}</p><Link to={back[0]} className={abtn('primary', 'mt-4')}>{tx(back[1])}</Link></Panel></Page> : <Denied crumbs={crumbs} back={back} text="Ce rôle ouvre uniquement les fiches liées à une demande ou à un séjour." />
  const known = TABS.find(([t]) => t === tab)
  if (known && level(known[2]) === 'none') return <Denied crumbs={[...crumbs, [v.name, `/admin/clients/${v.id}`]]} back={[`/admin/clients/${v.id}`, 'Retour à la fiche']} text="Cette partie de la fiche client n’est pas accessible avec ce rôle." />
  if (!known || (tab === 'membres' && !isOrg(v.category))) return <Navigate to={`/admin/clients/${v.id}`} replace />
  return <Detail key={v.id} v={v} tab={tab} />
}

function Detail({ v, tab }: { v: View; tab: string }) {
  const { ask, toast } = useUi()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const go = (t: string) => navigate(`/admin/clients/${v.id}${t === 'apercu' ? '' : `/${t}`}`)
  const setStatus = async (status: AccountStatus) => {
    if (status === 'suspended' && !(await ask({ title: tx('Suspendre le compte de {name} ?', { name: v.name }), text: 'Toutes les personnes liées à ce client perdent l’accès à l’espace client. Les demandes et les réservations sont conservées.', confirm: 'Suspendre le compte', danger: true }))) return
    const ok = staffDo('status', v.id, 'status', ACCOUNT_NAMES[status], (_, c) => { c.status = status })
    toast(ok ? (status === 'active' ? 'Compte actif.' : 'Compte suspendu.') : STORE_FULL, !ok)
  }
  const remove = async () => {
    const open = v.bookings!.filter(isActive).length
    if (!(await ask({ title: tx('Supprimer la fiche de {name} ?', { name: v.name }), text: <><p>{tx('Les membres, voyageurs, demandes, devis, réservations, factures, notes et l’historique de ce client sont supprimés de ce navigateur. Cette action est définitive.')}</p>{open > 0 && <p className="mt-3 font-semibold text-error">{tx(open > 1 ? 'Ce client a encore {n} réservations actives.' : 'Ce client a encore {n} réservation active.', { n: open })}</p>}</>, confirm: 'Supprimer la fiche', danger: true }))) return
    if (deleteClient(v.id)) { toast('Fiche supprimée.'); navigate('/admin/clients') } else toast(STORE_FULL, true)
  }
  const tabs = TABS.filter(([t, , needs]) => level(needs) !== 'none' && (t !== 'membres' || isOrg(v.category))).map(([t, label]) => [t, t === 'informations' ? (isOrg(v.category) ? 'Informations de l’organisation' : 'Informations personnelles') : label] as const)
  const act: Act = (right, type, detail, change) => staffDo(right, v.id, type, detail, change)
  return (
    <Page title={v.name} crumbs={crumbs} lead={`${v.id}, ${tx(CATEGORY_NAMES[v.category])}`} actions={(may('status') || may('remove')) && <>
      {may('status') && (v.status === 'active' ? <Btn onClick={() => void setStatus('suspended')}>{tx('Suspendre le compte')}</Btn> : <Btn tone="primary" onClick={() => void setStatus('active')}>{tx(v.status === 'suspended' ? 'Réactiver le compte' : 'Activer le compte')}</Btn>)}
      {may('remove') && <Btn tone="danger" onClick={() => void remove()}><Trash2 {...icon} aria-hidden />{tx('Supprimer')}</Btn>}
    </>}>
      {v.status && <dl className="-mt-2 mb-5 flex flex-wrap gap-x-10 gap-y-3 text-[0.95rem]">{([['Compte', <AccountTag key="s" status={v.status} />], ['Contact principal', v.main && fullName(v.main)], ['Fiche créée le', day(v.createdAt)]] as [string, ReactNode][]).map(([k, x]) => <div key={k}><dt className="text-sm text-muted">{tx(k)}</dt><dd className="text-navy">{x}</dd></div>)}</dl>}
      <Tabs label="Parties de la fiche client" value={tab} tabs={tabs} onChange={go} />
      <div className="mt-5 grid grid-cols-[minmax(0,1fr)] gap-5">
        {tab === 'apercu' && (v.main ? <Overview v={v} go={go} /> : <StayOverview v={v} />)}
        {tab === 'informations' && <Information v={v} />}
        {tab === 'membres' && <MembersPanel v={v} act={may('members') ? act : undefined} />}
        {tab === 'voyageurs' && <TravellersPanel v={v} act={may('travellers') ? act : undefined} limited={level('travellers') === 'limited'} />}
        {tab === 'demandes' && <Requests v={v} lit={params.get('ref') ?? undefined} />}
        {tab === 'devis' && <Quotes v={v} />}
        {tab === 'reservations' && <Bookings v={v} />}
        {tab === 'facturation' && <Billing v={v} />}
        {tab === 'historique' && <Panel title="Historique" flush><History events={v.events!} /></Panel>}
        {tab === 'notes' && <Notes v={v} />}
      </div>
    </Page>
  )
}

/* ---------- overview ---------- */
const byDate = <T extends { createdAt: string }>(list: T[]) => [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
export const upcoming = (v: View) => v.bookings!.filter((b) => isUpcoming(b, today()) || b.status === 'staying').sort((a, b) => a.checkIn.localeCompare(b.checkIn))
const figures = (v: View): [string, ReactNode][] => [['Demandes', v.requests!.length], ['Séjours à venir', v.bookings!.filter((b) => isUpcoming(b, today())).length], ['Réservations actives', v.bookings!.filter(isActive).length], ['Voyageurs', v.travellers!.length]]
const all = (label: string, onClick: () => void) => <button type="button" onClick={onClick} className="min-h-10 text-sm font-semibold text-navy hover:underline">{tx(label)}</button>

function Overview({ v, go }: { v: View; go: (t: string) => void }) {
  return (
    <>
      <Figures items={figures(v)} />
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-5 2xl:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="grid min-w-0 gap-5">
          <Panel title="Réservations à venir et en cours" flush action={all('Toutes les réservations', () => go('reservations'))}><DataTable<Booking> rows={upcoming(v).slice(0, 4)} empty="Aucun séjour à venir." columns={[ref(), ...stayColumns<Booking>(v.travellers), bookingStatus]} /></Panel>
          <Panel title="Demandes récentes" flush action={all('Toutes les demandes', () => go('demandes'))}><DataTable<Request> rows={byDate(v.requests!).slice(0, 4)} empty="Aucune demande." columns={[ref((r) => asked(v, r)), ...stayColumns<Request>(v.travellers), requestStatus]} /></Panel>
        </div>
        <div className="grid min-w-0 items-start gap-5 md:max-2xl:grid-cols-2">
          <Panel title="Résumé"><Facts one rows={[['Contact principal', <>{fullName(v.main!)}{v.main!.jobTitle && `, ${v.main!.jobTitle}`}</>], ['E-mail', v.main!.email], ['Téléphone', v.main!.phone], ['Pays', countryName(v.fields.country)], ['Langue préférée', v.fields.language]]} /></Panel>
          <Panel title="Activité récente" flush action={all('Tout l’historique', () => go('historique'))}><History events={v.events!.slice(0, 5)} /></Panel>
        </div>
      </div>
    </>
  )
}
/** For the property team: the stay and its needs, nothing about the client's contacts or money. */
function StayOverview({ v }: { v: View }) {
  return (
    <>
      <Figures items={figures(v)} />
      <Panel title="Besoins opérationnels"><Facts rows={[['Type d’hébergement', v.fields.stayType], [isOrg(v.category) ? 'Catégorie préférée' : 'Configuration des chambres', isOrg(v.category) ? tx(TIER_FR[v.fields.tier] ?? '') : v.fields.bedrooms], ['Besoins particuliers', v.fields.ops]]} /></Panel>
      <Panel title="Séjours à venir et en cours" flush><DataTable<Booking> rows={upcoming(v)} empty="Aucun séjour à venir." columns={[ref(), ...stayColumns<Booking>(v.travellers), { label: 'Besoins', wrap: true, cell: (b) => <span className="text-sm">{b.ops || tx('Aucun')}</span> }, bookingStatus]} /></Panel>
    </>
  )
}
export function History({ events }: { events: Event[] }) {
  const [size, setSize] = useState(20)
  if (!events.length) return <Empty>Aucune activité.</Empty>
  return <><ul>{events.slice(0, size).map((e) => <li key={e.id} className="flex flex-wrap justify-between gap-x-6 border-t border-line px-5 py-3 text-[0.95rem]"><span><span className="font-semibold text-navy">{tx(EVENTS[e.type][0])}</span>{e.detail && `, ${tx(e.detail)}`}</span><span className="text-sm text-muted">{e.by}, {time(e.at)}</span></li>)}</ul>{events.length > size && <div className="px-5 py-3"><Btn onClick={() => setSize(size + 20)}>{tx('Afficher plus')}</Btn></div>}</>
}
/** The person who asked is often not the one who travels, so both are always named. */
export const asked = (v: View, r: Request) => {
  const m = v.members?.find((x) => x.id === r.requesterId)
  return m ? tx('Demandé par {name}', { name: fullName(m) }) : isOrg(v.category) ? tx(r.requesterId ? 'Demandé par un ancien membre' : 'Saisie par BHS') : tx('Demandé par le client')
}

/* ---------- information ---------- */
function Information({ v }: { v: View }) {
  const save = (s: Section) => (values: Record<string, string>) => staffDo(s === 'contact' || s === 'reach' ? 'contact' : prefSections(v.category).includes(s) ? 'prefs' : 'edit', v.id, 'updated', '', (d, c) => putFields(d, c, values, s === 'contact'))
  const right = (s: Section) => may(s === 'contact' || s === 'reach' ? 'contact' : prefSections(v.category).includes(s) ? 'prefs' : 'edit')
  return <>{[...infoSections(v.category), ...prefSections(v.category)].map((s) => <SectionCard key={s} section={s} values={valuesOf(v, s)} onSave={right(s) ? save(s) : undefined}>{s === 'org' && <LogoField logo={v.logo} name={v.name} onSave={may('edit') ? (logo) => staffDo('edit', v.id, 'updated', 'Logo', (_, c) => { c.logo = logo }) : undefined} />}</SectionCard>)}</>
}

/* ---------- requests, quotes, bookings, invoices ---------- */
const managers = () => getState().users.filter((u) => u.active && (u.role === 'reservations' || u.role === 'super')).map((u) => u.name)
function Requests({ v, lit }: { v: View; lit?: string }) {
  const [form, setForm] = useState<{ request?: Request }>()
  const [quoted, setQuoted] = useState<Request>()
  const [booked, setBooked] = useState<Request>()
  const [partner, setPartner] = useState<Request>()
  const sent = staffDb().requests.filter((r) => r.source?.clientId === v.id)
  const full = may('requests')
  return (
    <Panel title="Demandes d’hébergement" note={full ? 'Une demande n’est pas une réservation. BHS envoie un devis, le client l’accepte, puis BHS confirme par écrit.' : undefined} flush action={full && <Btn tone="primary" onClick={() => setForm({})}><Plus {...icon} aria-hidden />{tx('Nouvelle demande')}</Btn>}>
      <DataTable<Request> rows={byDate(v.requests!)} lit={lit} empty="Aucune demande pour ce client." columns={[
        ref(full ? (r) => <span className="block whitespace-normal @4xl:w-36">{asked(v, r)}</span> : undefined), ...stayColumns<Request>(v.travellers),
        !full && { label: 'Besoins', wrap: true, cell: (r) => <span className="text-sm">{r.ops || tx('Aucun')}</span> }, requestStatus,
        full && { label: 'Gestionnaire', wrap: true, sort: (r) => r.manager ?? '', cell: (r) => r.manager || <span className="text-muted">{tx('Non attribué')}</span> },
        full && { label: 'Actions', cell: (r) => <span className="flex @4xl:justify-end">
          <IconBtn label={tx('Modifier la demande {id}', { id: r.id })} onClick={() => setForm({ request: r })}><Pencil {...icon} /></IconBtn>
          {canQuote(v, r) && <IconBtn label={tx('Préparer un devis pour {id}', { id: r.id })} onClick={() => setQuoted(r)}><FileText {...icon} /></IconBtn>}
          {mayPartner('coordinate') && !['cancelled', 'closed'].includes(r.status) && r.checkIn >= today() && <IconBtn label={tx('Demander à un partenaire pour {id}', { id: r.id })} onClick={() => setPartner(r)}><Handshake {...icon} /></IconBtn>}
          {canBook(v, r) && <IconBtn label={tx('Créer la réservation pour {id}', { id: r.id })} onClick={() => setBooked(r)}><CalendarCheck {...icon} /></IconBtn>}
        </span> },
      ]} />
      {sent.length > 0 && <div className="border-t border-line px-5 py-4 text-[0.95rem]"><h3 className="text-base">{tx('Demandes aux partenaires')}</h3><ul className="mt-1 flex flex-wrap gap-x-5">{sent.map((r) => <li key={r.id}><Link to={`/admin/partners/requests/${r.id}`} className="link">{tx('{id} pour {source}', { id: r.id, source: r.source!.id })}</Link></li>)}</ul></div>}
      {partner && <AskPartner stay={{ checkIn: partner.checkIn, checkOut: partner.checkOut, guests: partner.guests, units: partner.rooms, source: { kind: 'client', id: partner.id, clientId: v.id } }} onClose={() => setPartner(undefined)} />}
      {form && <RequestForm request={form.request} travellers={v.travellers!} members={v.members} managers={managers()} booked={!!form.request && v.bookings!.some((b) => b.requestId === form.request!.id)} onClose={() => setForm(undefined)} onSave={(change, id, added) => staffDo('requests', v.id, added ? 'requestCreated' : 'requestUpdated', id, change)} />}
      {quoted && <QuoteForm v={v} requestId={quoted.id} onClose={() => setQuoted(undefined)} />}
      {booked && <BookingForm v={v} request={booked} onClose={() => setBooked(undefined)} />}
    </Panel>
  )
}
function Quotes({ v }: { v: View }) {
  const [form, setForm] = useState<{ quote?: Quote }>()
  const free = v.requests!.some((r) => canQuote(v, r))
  return (
    <Panel title="Devis" note="Montants de démonstration. Ils ne correspondent pas aux tarifs de BHS." flush action={<Btn tone="primary" disabled={!free} title={free ? undefined : tx('Toutes les demandes ouvertes ont déjà un devis.')} onClick={() => setForm({})}><Plus {...icon} aria-hidden />{tx('Préparer un devis')}</Btn>}>
      <DataTable<Quote> rows={v.quotes!} initial={{ by: 'Date du devis', down: true }} empty="Aucun devis pour ce client." columns={[...QUOTE_COLUMNS, { label: 'Actions', cell: (q) => <IconBtn label={tx('Modifier le devis {id}', { id: q.id })} onClick={() => setForm({ quote: q })}><Pencil {...icon} /></IconBtn> }]} />
      {form && <QuoteForm v={v} quote={form.quote} onClose={() => setForm(undefined)} />}
    </Panel>
  )
}
function Bookings({ v }: { v: View }) {
  const [edited, setEdited] = useState<Booking>()
  return (
    <Panel title="Réservations" note={may('bookings') ? 'Une réservation se crée depuis l’onglet Demandes, une fois le devis accepté par le client et la confirmation écrite envoyée par BHS.' : 'Vous pouvez préparer l’arrivée et suivre le statut du séjour.'} flush>
      <DataTable<Booking> rows={v.bookings!} initial={{ by: 'Arrivée et départ', down: true }} empty="Aucune réservation pour ce client." columns={[
        ref((b) => b.requestId), ...stayColumns<Booking>(v.travellers),
        { label: 'Préparation', wrap: true, cell: (b) => <span className="text-sm @4xl:block @4xl:min-w-36">{[b.arrival && tx('Arrivée vers {time}', { time: b.arrival }), b.unit, b.ops].filter(Boolean).join('. ') || <span className="text-muted">{tx('À compléter')}</span>}</span> },
        bookingStatus, { label: 'Actions', cell: (b) => <IconBtn label={tx('Modifier la réservation {id}', { id: b.id })} onClick={() => setEdited(b)}><Pencil {...icon} /></IconBtn> },
      ]} />
      {edited && <BookingForm v={v} booking={edited} onClose={() => setEdited(undefined)} />}
    </Panel>
  )
}
function Billing({ v }: { v: View }) {
  const [form, setForm] = useState<{ invoice?: Invoice }>()
  const edit = may('invoices')
  return (
    <>
      <Panel title="Factures" note="Montants de démonstration. Aucun paiement n’est traité ici." flush action={edit && <Btn tone="primary" disabled={!toInvoice(v).length} title={toInvoice(v).length ? undefined : tx('Aucune réservation à facturer.')} onClick={() => setForm({})}><Plus {...icon} aria-hidden />{tx('Créer une facture')}</Btn>}>
        <DataTable<Invoice> rows={v.invoices!} initial={{ by: 'Émission', down: true }} empty="Aucune facture pour ce client." columns={[...INVOICE_COLUMNS, edit && { label: 'Actions', cell: (f) => <IconBtn label={tx('Modifier la facture {id}', { id: f.id })} onClick={() => setForm({ invoice: f })}><Pencil {...icon} /></IconBtn> }]} />
      </Panel>
      {isOrg(v.category) && <SectionCard section="billing" values={v.fields} hidden={level('billing') === 'full' ? [] : ['vat']} onSave={may('edit') ? (values) => staffDo('edit', v.id, 'updated', 'Facturation', (_, c) => void Object.assign(c.fields, values)) : undefined} />}
      {form && <InvoiceForm v={v} invoice={form.invoice} onClose={() => setForm(undefined)} />}
    </>
  )
}

/* ---------- internal notes: never part of the client portal ---------- */
const SCOPES: [NoteScope, string][] = [['general', 'Note générale'], ['property', 'Note d’hébergement']]
function Notes({ v }: { v: View }) {
  const { ask, toast } = useUi()
  const me = currentUser()!
  const full = level('notes') === 'full'
  const [text, setText] = useState('')
  const [scope, setScope] = useState<NoteScope>(full ? 'general' : 'property')
  const [edited, setEdited] = useState<Note>()
  // A Super Admin manages every note, the others their own
  const mine = (n: Note) => me.role === 'super' || n.authorId === me.id
  const write = (change: Parameters<typeof staffDo>[4], done: string) => { const ok = staffDo('notes', v.id, null, '', change); toast(ok ? done : STORE_FULL, !ok); return ok }
  const add = () => { if (write((d, c) => void d.notes.push({ id: `N-${newId()}`, clientId: c.id, scope: full ? scope : 'property', text: text.trim(), author: me.name, authorId: me.id, at: new Date().toISOString() }), 'Note ajoutée.')) setText('') }
  const save = () => { if (write((d) => { const n = d.notes.find((x) => x.id === edited!.id); if (n && mine(n)) Object.assign(n, { text: edited!.text.trim(), editedAt: new Date().toISOString() }) }, 'Note modifiée.')) setEdited(undefined) }
  const remove = async (n: Note) => { if (await ask({ title: 'Supprimer cette note ?', text: 'Elle ne pourra pas être récupérée.', confirm: 'Supprimer la note', danger: true })) write((d) => { d.notes = d.notes.filter((x) => x.id !== n.id || !mine(x)) }, 'Note supprimée.') }
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-5 xl:grid-cols-[24rem_minmax(0,1fr)]">
      <Panel title="Nouvelle note" note="Réservé à l’équipe BHS. Le client ne voit jamais les notes.">
        <div className="space-y-4">
          <Area label="Note" value={text} maxLength={1000} onValue={setText} hint={full ? undefined : 'Uniquement ce qui concerne l’hébergement.'} />
          {full && <Choice label="Visibilité" value={scope} options={SCOPES} onValue={(s) => setScope(s as NoteScope)} hint={scope === 'property' ? 'Visible aussi par le responsable des établissements.' : 'Visible par le super administrateur et le responsable des réservations.'} />}
          <Btn tone="primary" disabled={!text.trim()} onClick={add}>{tx('Ajouter la note')}</Btn>
        </div>
      </Panel>
      <Panel title={full ? 'Notes internes' : 'Notes d’hébergement'} flush>
        {v.notes!.length ? <ul>{v.notes!.map((n) => (
          <li key={n.id} className="flex gap-3 border-t border-line px-5 py-3.5">
            <div className="min-w-0 flex-1">
              {edited?.id === n.id ? <><Area label="Modifier la note" value={edited.text} maxLength={1000} onValue={(t) => setEdited({ ...edited, text: t })} /><div className="mt-3 flex gap-2"><Btn tone="primary" disabled={!edited.text.trim()} onClick={save}>{tx('Enregistrer')}</Btn><Btn onClick={() => setEdited(undefined)}>{tx('Annuler')}</Btn></div></> : <p className="whitespace-pre-line break-words text-[0.95rem] text-navy">{n.text}</p>}
              <p className="mt-1 text-sm text-muted">{n.author}, {time(n.at)}{n.editedAt && `, ${tx('modifiée le {date}', { date: time(n.editedAt) })}`}{full && `. ${tx(SCOPES.find(([s]) => s === n.scope)![1])}`}</p>
            </div>
            {mine(n) && edited?.id !== n.id && <span className="flex shrink-0"><IconBtn label="Modifier la note" onClick={() => setEdited(n)}><Pencil {...icon} /></IconBtn><IconBtn label="Supprimer la note" className="text-error" onClick={() => void remove(n)}><Trash2 {...icon} /></IconBtn></span>}
          </li>
        ))}</ul> : <Empty>Aucune note pour ce client.</Empty>}
      </Panel>
    </div>
  )
}
