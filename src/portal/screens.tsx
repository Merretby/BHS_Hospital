import { useState, type ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Pencil, Plus, X } from 'lucide-react'
import { tx } from '../admin/i18n'
import { abtn, Btn, Empty, IconBtn, Panel, time, useUi } from '../admin/ui'
import { RequestForm } from '../clients/forms'
import { CATEGORY_NAMES, EVENTS, isOrg, type Booking, type Invoice, type Request, type View } from '../clients/model'
import { AccountTag, bookingStatus, DataTable, Facts, Figures, INVOICE_COLUMNS, invoiceState, LogoField, QuoteTag, QUOTE_COLUMNS, ref, requestStatus, SectionCard, stayColumns, STORE_FULL, Sub } from '../clients/parts'
import { changePassword } from '../clients/logins'
import { MembersPanel, TravellersPanel, type Act } from '../clients/people'
import { allowed, enter, portalDo, requesterName, roleName, type Account, type PortalRight } from '../clients/portal'
import { fullName, infoSections, money, prefSections, today, valuesOf, type Section } from '../clients/schema'
import { isActive, isUpcoming, putFields, syncPerson } from '../clients/store'
import { PasswordInput, useNewPassword } from './Entry'

export interface Screen { a: Account; v: View; title: string }
const Title = ({ title, lead, action }: { title: string; lead?: string; action?: ReactNode }) => <div className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-3"><div className="min-w-0"><h1 className="text-[1.75rem] sm:text-[2rem]">{tx(title)}</h1>{lead && <p className="mt-1.5 max-w-3xl text-[0.95rem]">{tx(lead)}</p>}</div>{action}</div>
const Stack = ({ children }: { children: ReactNode }) => <div className="grid grid-cols-[minmax(0,1fr)] gap-5">{children}</div>
const more = (to: string, label: string) => <Link to={`/espace-client/${to}`} className="inline-flex min-h-10 items-center text-sm font-semibold text-navy hover:underline">{tx(label)}</Link>
const recent = (v: View) => [...(v.requests ?? [])].sort((x, y) => y.createdAt.localeCompare(x.createdAt))
const stays = (v: View) => v.bookings!.filter((b) => isUpcoming(b, today()) || b.status === 'staying').sort((x, y) => x.checkIn.localeCompare(y.checkIn))
const askedBy = (a: Account, r: Request) => { const by = requesterName(a, r.requesterId); return r.requesterId === a.id ? tx('Demandé par vous') : by ? tx('Demandé par {name}', { name: by }) : isOrg(a.client.category) ? tx('Saisie par BHS') : tx('Demandé par vous') }

export function Overview({ a, v }: Screen) {
  const single = a.role === 'traveller'
  const open = (v.invoices ?? []).filter((f) => f.status === 'pending')
  const figures: [string, ReactNode][] = [
    ...(v.requests ? [['Demandes', v.requests.length] as [string, ReactNode]] : []), ['Séjours à venir', v.bookings!.filter((b) => isUpcoming(b, today())).length], ['Réservations actives', v.bookings!.filter(isActive).length],
    ...(a.role === 'finance' ? [['Factures à payer', open.length] as [string, ReactNode]] : []),
  ]
  return (
    <>
      <Title title={single ? a.name : v.name} lead={single ? `${v.name}. ${tx('Vous voyez uniquement vos propres séjours.')}` : CATEGORY_NAMES[v.category]} action={allowed(a, 'requests') && <Link to="/espace-client/sejours?nouvelle=1" className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-navy px-3.5 text-sm font-semibold text-ivory transition-colors hover:bg-navy-soft"><Plus className="size-4" aria-hidden />{tx('Nouvelle demande')}</Link>} />
      <Stack>
        <Figures items={figures} />
        <Panel title="Compte"><Facts rows={[['Statut du compte', <AccountTag key="s" status={v.status!} />], [isOrg(v.category) ? 'Contact principal' : 'Client', <>{v.main && fullName(v.main)}{v.main?.jobTitle && <Sub>{v.main.jobTitle}</Sub>}</>], ['Référence client', v.id]]} /></Panel>
        <Panel title="Séjours à venir et en cours" flush action={more('sejours', 'Tous les séjours')}><DataTable<Booking> rows={stays(v).slice(0, 4)} empty="Aucun séjour à venir." columns={[ref(), ...stayColumns<Booking>(v.travellers), bookingStatus]} /></Panel>
        {a.role === 'finance' && <Panel title="Factures à payer" flush action={more('facturation', 'Toutes les factures')}><DataTable<Invoice> rows={open} empty="Aucune facture à payer." columns={INVOICE_COLUMNS} /></Panel>}
        {v.events && <Panel title="Activité récente" flush>{v.events.length ? <ul>{v.events.slice(0, 6).map((e) => <li key={e.id} className="flex flex-wrap justify-between gap-x-6 border-t border-line px-5 py-3 text-[0.95rem]"><span><span className="font-semibold text-navy">{tx(EVENTS[e.type][0])}</span>{e.detail && `, ${tx(e.detail)}`}</span><span className="text-sm text-muted">{e.by}, {time(e.at)}</span></li>)}</ul> : <Empty>Aucune activité.</Empty>}</Panel>}
      </Stack>
    </>
  )
}

const saver = (a: Account) => (right: PortalRight, s: Section) => (allowed(a, right) ? (values: Record<string, string>) => portalDo(a, right, 'updated', '', (d, c) => putFields(d, c, values, s === 'contact')) : undefined)
export function Information({ a, v, title }: Screen) {
  const save = saver(a)
  if (a.role === 'traveller') return <><Title title={title} lead="Vos coordonnées, telles que BHS et votre organisation les voient." /><Stack><Own a={a} /><Panel title="Organisation"><Facts rows={[['Organisation', v.name], ['Contact principal', v.main && fullName(v.main)], ['E-mail du contact', v.main?.email]]} /></Panel></Stack></>
  return (
    <>
      <Title title={title} lead={allowed(a, 'profile') ? undefined : 'Seul l’administrateur de l’organisation peut modifier ces informations.'} />
      <Stack>{infoSections(v.category).map((s) => <SectionCard key={s} section={s} values={valuesOf(v, s)} hidden={s === 'org' && v.fields.regNo === undefined ? ['regNo'] : []} onSave={save('profile', s)}>{s === 'org' && <LogoField logo={v.logo} name={v.name} onSave={allowed(a, 'profile') ? (logo) => portalDo(a, 'profile', 'updated', 'Logo', (_, c) => { c.logo = logo }) : undefined} />}</SectionCard>)}</Stack>
    </>
  )
}
export function Members({ a, v, title }: Screen) {
  const act: Act = (right, type, detail, change) => portalDo(a, right, type, detail, change)
  return <><Title title={title} lead={allowed(a, 'members') ? 'Les personnes qui ont accès à l’espace client de votre organisation.' : 'Seul l’administrateur de l’organisation peut modifier les membres.'} /><MembersPanel v={v} me={a.member?.id} act={allowed(a, 'members') ? act : undefined} /></>
}
export function Travellers({ a, v, title }: Screen) {
  const act: Act = (right, type, detail, change) => portalDo(a, right, type, detail, change)
  return <><Title title={title} /><TravellersPanel v={v} act={act} /></>
}
export function Preferences({ a, v, title }: Screen) {
  const save = saver(a)
  return <><Title title={title} lead="BHS s’en sert pour préparer ses propositions. Vous pouvez choisir autre chose à chaque demande." /><Stack>{prefSections(v.category).map((s) => <SectionCard key={s} section={s} values={v.fields} onSave={save('prefs', s)} />)}</Stack></>
}
export function Billing({ a, v, title }: Screen) {
  const save = saver(a)
  const late = v.invoices!.filter((f) => invoiceState(f) === 'late').length
  return (
    <>
      <Title title={title} lead="Montants de démonstration. Aucun paiement n’est possible ici." />
      <Stack>
        {late > 0 && <p className="rounded-xl bg-champagne-soft px-5 py-3 text-[0.95rem] text-navy">{tx(late > 1 ? '{n} factures ont dépassé leur échéance.' : '{n} facture a dépassé son échéance.', { n: late })}</p>}
        <Panel title="Factures" flush><DataTable<Invoice> rows={v.invoices!} initial={{ by: 'Émission', down: true }} empty="Aucune facture." columns={INVOICE_COLUMNS} /></Panel>
        <Panel title="Devis reçus" flush><DataTable rows={v.quotes!} initial={{ by: 'Date du devis', down: true }} empty="Aucun devis." columns={QUOTE_COLUMNS} /></Panel>
        <SectionCard section="billing" values={v.fields} onSave={save('billing', 'billing')} />
      </Stack>
    </>
  )
}

export function Stays({ a, v, title }: Screen) {
  const { ask, toast } = useUi()
  const can = allowed(a, 'requests')
  const [params, setParams] = useSearchParams()
  const [form, setForm] = useState<{ request?: Request } | undefined>(() => (can && params.has('nouvelle') ? {} : undefined))
  const openStill = (r: Request) => r.status === 'new' || r.status === 'review'
  const cancel = async (r: Request) => {
    if (!(await ask({ title: tx('Annuler la demande {id} ?', { id: r.id }), text: 'BHS ne cherchera plus d’hébergement pour cette demande.', confirm: 'Annuler la demande', danger: true }))) return
    const ok = portalDo(a, 'requests', 'requestUpdated', r.id, (d) => { const x = d.requests.find((y) => y.id === r.id); if (x && x.status !== 'confirmed') x.status = 'cancelled' })
    toast(ok ? 'Demande annulée.' : STORE_FULL, !ok)
  }
  return (
    <>
      <Title title={title} lead={a.role === 'traveller' ? 'Les séjours et les demandes où vous êtes voyageur.' : undefined} action={can && <Btn tone="primary" onClick={() => setForm({})}><Plus className="size-4" aria-hidden />{tx('Nouvelle demande')}</Btn>} />
      <Stack>
        <Panel title="Réservations" flush><DataTable<Booking> rows={v.bookings!} initial={{ by: 'Arrivée et départ', down: true }} empty="Aucune réservation confirmée." columns={[ref((b) => b.requestId), ...stayColumns<Booking>(v.travellers), bookingStatus]} /></Panel>
        {v.requests && <Panel title="Demandes d’hébergement" note="Une demande n’est pas une réservation. BHS vérifie la disponibilité, puis vous répond." flush><DataTable<Request> rows={recent(v)} empty="Aucune demande." columns={[
          ref((r) => <span className="block whitespace-normal @4xl:w-36">{askedBy(a, r)}</span>), ...stayColumns<Request>(v.travellers), requestStatus,
          !!v.quotes && { label: 'Devis (démo)', cell: (r) => { const q = v.quotes!.filter((x) => x.requestId === r.id).at(-1); return q ? <>{money(q.amount)}<span className="mt-1 block"><QuoteTag status={q.status} /></span></> : <span className="text-muted">{tx('Pas encore')}</span> } },
          can && { label: 'Actions', cell: (r) => <span className="flex @4xl:justify-end">{openStill(r) && <IconBtn label={tx('Modifier la demande {id}', { id: r.id })} onClick={() => setForm({ request: r })}><Pencil className="size-4" strokeWidth={1.75} /></IconBtn>}{r.status !== 'cancelled' && r.status !== 'confirmed' && <IconBtn label={tx('Annuler la demande {id}', { id: r.id })} className="text-error" onClick={() => void cancel(r)}><X className="size-4" strokeWidth={1.75} /></IconBtn>}</span> },
        ]} /></Panel>}
        {!!v.invoices && a.role === 'self' && <Panel title="Factures" note="Montants de démonstration. Aucun paiement n’est possible ici." flush><DataTable<Invoice> rows={v.invoices} empty="Aucune facture." columns={INVOICE_COLUMNS} /></Panel>}
      </Stack>
      {form && <RequestForm request={form.request} travellers={v.travellers!} by={a.member?.id} onClose={() => { setForm(undefined); setParams({}, { replace: true }) }}
        note={<>{a.member && !form.request && <span className="block font-semibold text-navy">{tx('Vous créez cette demande en tant que {name}. Sélectionnez les personnes qui voyagent.', { name: a.name })}</span>}{tx('Aucune réservation n’est faite avant la confirmation écrite de BHS.')}</>}
        onSave={(change, id, added) => portalDo(a, 'requests', added ? 'requestCreated' : 'requestUpdated', id, change)} />}
    </>
  )
}

/** Everybody can correct their own details. */
function Own({ a }: { a: Account }) {
  const m = a.member!
  return <SectionCard section="contact" values={{ firstName: m.firstName, lastName: m.lastName, jobTitle: m.jobTitle, email: m.email, phone: m.phone }} hidden={['contactWay']} title="Mes coordonnées" onSave={(p) => portalDo(a, 'own', 'memberUpdated', `${p.firstName} ${p.lastName}`, (d) => syncPerson(d, { member: m.id }, p))} />
}
const CAN: [PortalRight, string][] = [['profile', 'Modifier la fiche'], ['members', 'Gérer les membres'], ['travellers', 'Gérer les voyageurs'], ['requests', 'Créer et suivre des demandes'], ['prefs', 'Modifier les préférences d’hébergement'], ['seeBilling', 'Consulter la facturation'], ['invoices', 'Consulter les factures'], ['seeStays', 'Consulter les séjours']]
function ChangePassword() {
  const { toast } = useUi()
  const [old, setOld] = useState('')
  const [error, setError] = useState<string>()
  const [busy, setBusy] = useState(false)
  const secret = useNewPassword()
  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    secret.show()
    setError(old ? undefined : 'Indiquez votre mot de passe actuel.')
    if (!old || Object.keys(secret.errors).length) return
    setBusy(true)
    const result = await changePassword(old, secret.password)
    setBusy(false)
    if (result === 'wrong') return setError('Ce mot de passe est incorrect.')
    if (result === 'full') return toast(STORE_FULL, true)
    setOld('')
    secret.clear()
    toast('Mot de passe modifié.')
  }
  return <Panel title="Mot de passe"><form noValidate onSubmit={(e) => void submit(e)}><div className="grid max-w-md gap-5"><PasswordInput label="Mot de passe actuel" value={old} onValue={setOld} error={error} />{secret.inputs}</div><button type="submit" disabled={busy} className={abtn('primary', 'mt-6')}>{tx('Modifier le mot de passe')}</button></form></Panel>
}
export function SettingsPage({ a, v, title }: Screen) {
  const save = saver(a)
  return (
    <>
      <Title title={title} />
      <Stack>
        {a.member ? <Own a={a} /> : <SectionCard section="reach" values={v.fields} onSave={save('profile', 'reach')} />}
        <Panel title="Rôle et accès"><Facts rows={[['Rôle', tx(roleName(a))], [a.member ? 'Organisation' : 'Client', v.name], ['Vous pouvez', CAN.filter(([r]) => allowed(a, r) && !(a.role === 'self' && r === 'members')).map(([, l]) => tx(l)).join('\n')]]} /></Panel>
        {a.client.own && <ChangePassword />}
        <Panel title="Session"><p className="mb-4 text-[0.95rem]">{tx(a.client.own ? 'Vous restez connecté jusqu’à la fermeture de cet onglet.' : 'Les comptes de démonstration n’ont pas de mot de passe.')}</p><Btn onClick={() => enter(null)}>{tx('Se déconnecter')}</Btn></Panel>
      </Stack>
    </>
  )
}
