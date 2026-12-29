import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { BedDouble, ChevronDown, CircleHelp, Plus, Receipt, Users, type LucideIcon } from 'lucide-react'
import { count, tx } from '../admin/i18n'
import { Btn, Panel, time, useUi } from '../admin/ui'
import { CATEGORY_NAMES, EVENTS, isOrg, type Invoice, type Quote } from '../clients/model'
import { AccountTag, DataTable, Facts, INVOICE_COLUMNS, invoiceState, LogoField, QUOTE_COLUMNS, SectionCard, STORE_FULL, Sub } from '../clients/parts'
import { changePassword } from '../clients/logins'
import { MembersPanel, TravellersPanel, type Act } from '../clients/people'
import { allowed, enter, portalDo, roleName, type Account, type PortalRight } from '../clients/portal'
import { fullName, infoSections, prefSections, today, valuesOf, type Section } from '../clients/schema'
import { isActive, isUpcoming, putFields, syncPerson } from '../clients/store'
import { PasswordInput, useNewPassword } from './Entry'
import { big, Title, type Screen } from './kit'
import { NextSteps } from './NewRequest'
import { AllDone, Go, itemsOf, NewButton, QuoteAnswer, StayCard } from './stays'

const Stack = ({ children }: { children: ReactNode }) => <div className="grid grid-cols-[minmax(0,1fr)] gap-5">{children}</div>
const Tile = ({ to, icon: Icon, title, text, color }: { to: string; icon: LucideIcon; title: string; text: string; color: string }) => <Link to={`/espace-client/${to}`} style={{ backgroundColor: color }} className="group flex flex-col rounded-xl p-4 text-white sm:p-5"><span className="grid size-11 place-items-center self-end rounded-full bg-white" style={{ color }}><Icon className="size-5" strokeWidth={1.75} aria-hidden /></span><span className="mt-2 text-[1.05rem] font-semibold leading-snug group-hover:underline">{tx(title)}</span><span className="mt-1 text-sm leading-snug max-sm:hidden">{tx(text)}</span></Link>
/** A figure and its share of the total. The disc only repeats what the text says. */
function Figure({ to, label, n, total, color }: { to: string; label: string; n: number; total: number; color: string }) {
  return <Link to={`/espace-client/${to}`} className="flex items-center justify-between gap-3 rounded-xl bg-white p-4 shadow-[0_1px_3px_rgb(17_46_70/0.07)] transition-shadow hover:shadow-card sm:p-5"><span className="min-w-0"><span className="block text-[0.95rem] font-semibold leading-snug text-navy">{tx(label)}</span><span className="mt-1 flex items-baseline gap-2"><span className="text-[1.9rem] font-bold leading-tight tabular-nums text-navy">{n}</span><span className="text-sm text-muted">{tx('sur {n}', { n: total })}</span></span></span>
    <svg viewBox="0 0 40 40" className="size-16 shrink-0 -rotate-90 max-sm:size-11 rtl:-scale-y-100" aria-hidden><circle cx="20" cy="20" r="20" fill="#e3e8ee" />{n > 0 && <circle cx="20" cy="20" r="10" fill="none" stroke={color} strokeWidth="20" pathLength="100" strokeDasharray={`${(n / total) * 100} 100`} />}</svg></Link>
}

/** The first page answers three questions: what do I have to do, where is my stay, where do I click. */
export function Home({ a, v }: Screen) {
  const can = allowed(a, 'requests')
  const items = itemsOf(a, v)
  const answer = items.filter((i) => i.group === 'answer')
  const waiting = items.filter((i) => i.group === 'waiting')
  const next = items.find((i) => i.group === 'confirmed')
  const open = (v.invoices ?? []).filter((f) => f.status === 'pending')
  const fresh = !items.length
  const first = a.member?.firstName ?? v.fields.firstName ?? a.name
  return (
    <>
      <Title title={tx('Bonjour {name}', { name: first })} lead={fresh ? (can ? 'Bienvenue dans votre espace client. Voici comment commencer.' : 'Aucun séjour n’est encore enregistré à votre nom.') : answer.length + open.length ? 'Voici ce que vous avez à faire.' : 'Voici où en sont vos séjours.'} />
      {!fresh && <div className={`mb-8 grid grid-cols-2 gap-3 sm:gap-4 ${v.invoices ? 'xl:grid-cols-4' : 'xl:grid-cols-3'}`}>
        {v.requests && <Figure to="sejours" label="Réponses attendues" n={answer.length} total={items.length} color="#f2a33a" />}
        <Figure to="sejours" label="Demandes en cours" n={waiting.length} total={items.length} color="#5b7cf0" />
        <Figure to="calendrier" label="Séjours confirmés" n={items.filter((i) => i.group === 'confirmed').length} total={items.length} color="#35b36b" />
        {v.invoices && <Figure to={allowed(a, 'seeBilling') ? 'facturation' : 'sejours'} label="Factures à payer" n={open.length} total={v.invoices.length} color="#e2545c" />}
      </div>}
      <div className="space-y-9">
        {fresh && can ? (
          <section className="rounded-xl border border-line bg-white p-5 sm:p-8"><h2 className="text-[1.5rem]">{tx('Votre premier séjour en cinq étapes')}</h2><NextSteps from={0} /><p className="mt-6"><NewButton /></p></section>
        ) : answer.length + open.length > 0 ? (
          <section><h2 className="sr-only">{tx('À faire')}</h2><div className="space-y-4">
            {answer.map((i) => <StayCard key={i.id} a={a} v={v} item={i} />)}
            {open.length > 0 && <Panel title={count('toPay', open.length)} note="Montants de démonstration. Aucun paiement n’est possible ici." flush action={allowed(a, 'seeBilling') && <Go to="facturation">Toutes les factures</Go>}><DataTable<Invoice> rows={open} empty="Aucune facture à payer." columns={INVOICE_COLUMNS} /></Panel>}
          </div></section>
        ) : !fresh && <AllDone />}

        <section><h2 className="text-[1.35rem]">{tx('Que souhaitez-vous faire ?')}</h2><div className="mt-3.5 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
          {can && <Tile color="#a35f0c" to="demande" icon={Plus} title="Demander un hébergement" text="Choisissez un logement, des dates et des voyageurs." />}
          <Tile color="#19719e" to="sejours" icon={BedDouble} title="Suivre mes séjours" text={can ? 'Vos demandes, vos devis et vos réservations.' : 'Vos dates et vos informations d’arrivée.'} />
          {allowed(a, 'seeBilling') && !can && <Tile color="#a35f0c" to="facturation" icon={Receipt} title="Voir les factures" text="Les montants et les échéances." />}
          {allowed(a, 'travellers') && <Tile color="#58527d" to="voyageurs" icon={Users} title="Gérer les voyageurs" text="Les personnes qui séjournent avec BHS." />}
          <Tile color="#8a43b5" to="aide" icon={CircleHelp} title="Obtenir de l’aide" text="Les réponses à vos questions et les contacts BHS." />
        </div></section>

        {next && <section><div className="flex flex-wrap items-center justify-between gap-x-4"><h2 className="text-[1.35rem]">{tx(next.booking!.status === 'staying' ? 'Séjour en cours' : 'Prochain séjour')}</h2><Go to="sejours">Tous les séjours</Go></div><div className="mt-2"><StayCard a={a} v={v} item={next} /></div></section>}
        {waiting.length > 0 && <section><div className="flex flex-wrap items-center justify-between gap-x-4"><h2 className="text-[1.35rem]">{tx('Demandes en cours')}</h2>{waiting.length > 2 && <Go to="sejours">Toutes les demandes</Go>}</div><div className="mt-2 space-y-4">{waiting.slice(0, 2).map((i) => <StayCard key={i.id} a={a} v={v} item={i} />)}</div></section>}

        {!fresh && <details className="group rounded-xl border border-line bg-white"><summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 rounded-xl px-5 py-3 font-semibold text-navy hover:bg-ivory/70 [&::-webkit-details-marker]:hidden">{tx('Résumé du compte et activité récente')}<ChevronDown className="size-5 transition-transform group-open:rotate-180" strokeWidth={1.75} aria-hidden /></summary>
          <div className="border-t border-line p-5"><Facts rows={[[isOrg(v.category) ? 'Organisation' : 'Client', <>{v.name}<Sub>{tx(CATEGORY_NAMES[v.category])}</Sub></>], ['Statut du compte', <AccountTag key="s" status={v.status!} />], ['Référence client', v.id], ...(v.main && isOrg(v.category) ? [['Contact principal', <>{fullName(v.main)}{v.main.jobTitle && <Sub>{v.main.jobTitle}</Sub>}</>] as [string, ReactNode]] : []), ...(v.requests ? [['Demandes', String(v.requests.length)] as [string, ReactNode]] : []), ['Séjours à venir', String(v.bookings!.filter((b) => isUpcoming(b, today())).length)], ['Réservations actives', String(v.bookings!.filter(isActive).length)]]} /></div>
          {!!v.events?.length && <ul>{v.events.slice(0, 6).map((e) => <li key={e.id} className="flex flex-wrap justify-between gap-x-6 border-t border-line px-5 py-3 text-[0.95rem]"><span><span className="font-semibold text-navy">{tx(EVENTS[e.type][0])}</span>{e.detail && `${tx(', ')}${tx(e.detail)}`}</span><span className="text-sm text-muted">{e.by}{tx(', ')}{time(e.at)}</span></li>)}</ul>}
        </details>}
      </div>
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
  return <><Title title={title} lead={allowed(a, 'members') ? 'Les personnes qui ont accès à l’espace client de votre organisation.' : 'Seul l’administrateur de l’organisation peut modifier les membres.'} /><MembersPanel simple v={v} me={a.member?.id} act={allowed(a, 'members') ? act : undefined} /></>
}
export function Travellers({ a, v, title }: Screen) {
  const act: Act = (right, type, detail, change) => portalDo(a, right, type, detail, change)
  return <><Title title={title} lead="Enregistrez une personne une fois. Vous pourrez ensuite la choisir en un clic dans vos demandes." /><TravellersPanel simple v={v} act={act} /></>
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
        {late > 0 && <p className="rounded-xl bg-champagne-soft px-5 py-3 text-[0.95rem] text-navy">{count('late', late)}</p>}
        <Panel title="Factures" flush><DataTable<Invoice> rows={v.invoices!} initial={{ by: 'Émission', down: true }} empty="Aucune facture." columns={INVOICE_COLUMNS} /></Panel>
        <Panel title="Devis reçus" flush><DataTable rows={v.quotes!} initial={{ by: 'Date du devis', down: true }} empty="Aucun devis." columns={[...QUOTE_COLUMNS, ...(allowed(a, 'requests') ? [{ label: 'Votre réponse', cell: (q: Quote) => <QuoteAnswer a={a} q={q} /> }] : [])]} /></Panel>
        <SectionCard section="billing" values={v.fields} onSave={save('billing', 'billing')} />
      </Stack>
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
  return <Panel title="Mot de passe"><form noValidate onSubmit={(e) => void submit(e)}><div className="grid max-w-md gap-5"><PasswordInput label="Mot de passe actuel" value={old} onValue={setOld} error={error} />{secret.inputs}</div><button type="submit" disabled={busy} className={big('primary', 'mt-6')}>{tx('Modifier le mot de passe')}</button></form></Panel>
}
export function SettingsPage({ a, v, title }: Screen) {
  const save = saver(a)
  return (
    <>
      <Title title={title} />
      <Stack>
        {a.member ? <Own a={a} /> : <SectionCard section="reach" values={v.fields} onSave={save('profile', 'reach')} />}
        <Panel title="Rôle et accès"><Facts rows={[['Rôle', tx(roleName(a))], ['Référence client', v.id], [a.member ? 'Organisation' : 'Client', v.name], ['Vous pouvez', CAN.filter(([r]) => allowed(a, r) && !(a.role === 'self' && r === 'members')).map(([, l]) => tx(l)).join('\n')]]} /></Panel>
        {a.client.own && <ChangePassword />}
        <Panel title="Session"><p className="mb-4 text-[0.95rem]">{tx(a.client.own ? 'Vous restez connecté jusqu’à la fermeture de cet onglet.' : 'Les comptes de démonstration n’ont pas de mot de passe.')}</p><Btn onClick={() => enter(null)}>{tx('Se déconnecter')}</Btn></Panel>
      </Stack>
    </>
  )
}
