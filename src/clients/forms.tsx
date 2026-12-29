import { useState, type ReactNode } from 'react'
import { STATUSES, type RequestStatus } from '../utils/requests'
import { TIERS, type Tier } from '../cms/model'
import { tx } from '../admin/i18n'
import { STATUS_NAMES } from '../admin/roles'
import { Area, Btn, Choice, Input, Modal, Tick, useUi } from '../admin/ui'
import { ACCOUNT_NAMES, ACCOUNT_STATUSES, ORG_ROLE_INFO, ORG_ROLES, type AccountStatus, type Client, type Db, type Member, type OrgRole, type Person, type Request, type Stay, type Traveller } from './model'
import { emailTaken } from './logins'
import { isHotel, propertyName, propertyOptions, STORE_FULL, useForm } from './parts'
import { fullName, NO_MEDICAL, TIER_FR, today, type Field } from './schema'
import { nextId, syncPerson } from './store'

type Save = (change: (d: Db, c: Client) => string | void, detail: string, added: boolean) => boolean
export const Foot = ({ onClose, onSave, label = 'Enregistrer' }: { onClose: () => void; onSave: () => void; label?: string }) => <><Btn onClick={onClose}>{tx('Annuler')}</Btn><Btn tone="primary" onClick={onSave}>{tx(label)}</Btn></>
const PERSON: Field[] = [{ key: 'firstName', label: 'Prénom', required: true }, { key: 'lastName', label: 'Nom', required: true }]
const JOB: Field[] = [{ key: 'jobTitle', label: 'Fonction' }, { key: 'department', label: 'Département' }]
const asValues = (p: object) => p as Record<string, string>
const personOf = (v: Record<string, string>): Person => ({ firstName: v.firstName, lastName: v.lastName, email: v.email, phone: v.phone, jobTitle: v.jobTitle ?? '', department: v.department ?? '' })

/** Somebody must always be able to manage the organisation. */
export const isLastAdmin = (m: Member, all: Member[]) => m.role === 'admin' && all.filter((x) => x.role === 'admin' && x.status !== 'suspended').every((x) => x.id === m.id)

export function MemberForm({ member, members, onSave, onClose }: { member?: Member; members: Member[]; onSave: Save; onClose: () => void }) {
  const { toast } = useUi()
  const form = useForm([...PERSON, { key: 'email', label: 'E-mail', type: 'email', required: true }, { key: 'phone', label: 'Téléphone', type: 'tel' }, ...JOB], asValues(member ?? {}))
  const [role, setRole] = useState<OrgRole>(member?.role ?? 'traveller')
  const [status, setStatus] = useState<AccountStatus>(member?.status ?? 'invited')
  const locked = !!member && isLastAdmin(member, members)
  const save = () => {
    const taken = members.some((m) => m.id !== member?.id && m.email.toLowerCase() === (form.values.email ?? '').trim().toLowerCase())
    const v = form.validate(taken || emailTaken(form.values.email ?? '', member?.id) ? { email: taken ? 'Un autre membre utilise cette adresse.' : 'Un autre compte utilise cette adresse.' } : {})
    if (!v) return
    const p = personOf(v)
    const ok = onSave((d, c) => {
      if (member) { syncPerson(d, { member: member.id }, p); Object.assign(d.members.find((m) => m.id === member.id)!, { role, status }) }
      else d.members.push({ id: nextId('M', d.members), clientId: c.id, role, status, ...p })
    }, fullName(p), !member)
    toast(ok ? tx('{name} : enregistré.', { name: fullName(p) }) : STORE_FULL, !ok)
    if (ok) onClose()
  }
  return (
    <Modal title={member ? tx('Modifier {name}', { name: fullName(member) }) : 'Ajouter un membre'} onClose={onClose} footer={<Foot onClose={onClose} onSave={save} />}>
      <div className="grid gap-5 sm:grid-cols-2">{form.inputs}</div>
      <fieldset className="mt-5"><legend className="label">{tx('Rôle dans l’organisation')}</legend><div className="grid gap-2">{ORG_ROLES.map((r) => <label key={r} className={`flex items-start gap-3 rounded-lg border px-3.5 py-2 ${role === r ? 'border-navy bg-champagne-soft/50' : 'border-line hover:border-navy'} ${locked && r !== 'admin' ? 'opacity-50' : ''}`}><input type="radio" name="org-role" className="mt-1.5 size-4 accent-navy" checked={role === r} disabled={locked && r !== 'admin'} onChange={() => setRole(r)} /><span className="leading-snug"><span className="block font-semibold text-navy">{tx(ORG_ROLE_INFO[r].name)}</span><span className="text-sm">{tx(ORG_ROLE_INFO[r].text)}</span></span></label>)}</div></fieldset>
      <div className="mt-5"><Choice label="Statut du compte" value={status} disabled={locked} options={ACCOUNT_STATUSES.map((s) => [s, ACCOUNT_NAMES[s]] as const)} onValue={(s) => setStatus(s as AccountStatus)} hint={locked ? 'Dernier administrateur : son rôle et son accès ne peuvent pas être retirés.' : member ? undefined : 'Démonstration : aucune invitation n’est envoyée. Dans l’espace client, « Choisir mon mot de passe » permet de choisir un mot de passe.'} /></div>
    </Modal>
  )
}

export function TravellerForm({ traveller, org, onSave, onClose }: { traveller?: Traveller; org: boolean; onSave: Save; onClose: () => void }) {
  const { toast } = useUi()
  // Someone with an account needs an address to sign in
  const account = !!traveller?.memberId || !!traveller?.self
  const form = useForm([...PERSON, ...(org ? JOB : [{ key: 'relation', label: 'Lien avec le client', type: 'select', options: ['Conjoint', 'Conjointe', 'Enfant', 'Parent', 'Autre'].map((x) => [x, x] as const) } satisfies Field].filter(() => !traveller?.self)), { key: 'email', label: account ? 'E-mail' : 'E-mail (facultatif)', type: 'email', required: account }, { key: 'phone', label: 'Téléphone (facultatif)', type: 'tel' }], asValues(traveller ?? {}))
  const save = () => {
    const v = form.validate()
    if (!v) return
    const p = personOf(v)
    const ok = onSave((d, c) => {
      if (traveller) { syncPerson(d, { traveller: traveller.id }, p); d.travellers.find((t) => t.id === traveller.id)!.relation = v.relation ?? traveller.relation }
      else d.travellers.push({ id: nextId('V', d.travellers), clientId: c.id, relation: v.relation ?? '', ...p })
    }, fullName(p), !traveller)
    toast(ok ? tx('{name} : enregistré.', { name: fullName(p) }) : STORE_FULL, !ok)
    if (ok) onClose()
  }
  return (
    <Modal title={traveller ? tx('Modifier {name}', { name: fullName(traveller) }) : 'Ajouter un voyageur'} onClose={onClose} footer={<Foot onClose={onClose} onSave={save} />}>
      <div className="grid gap-5 sm:grid-cols-2">{form.inputs}</div>
      <p className="mt-5 text-sm text-muted">{tx('Ne saisissez ni numéro de passeport, ni information médicale.')}{traveller?.memberId && ` ${tx('Cette personne est aussi membre de l’organisation : sa fiche de membre est mise à jour en même temps.')}`}</p>
    </Modal>
  )
}

/* ---------- stays ---------- */
export type StayDraft = Omit<Stay, 'guests' | 'rooms'> & { guests: string; rooms: string }
export const draftOf = (s?: Stay): StayDraft => ({ property: s?.property ?? '', tier: s?.tier ?? 'one', checkIn: s?.checkIn ?? '', checkOut: s?.checkOut ?? '', guests: String(s?.guests ?? 1), rooms: String(s?.rooms ?? 1), travellerIds: s?.travellerIds ?? [], ops: s?.ops ?? '' })
export function checkStay(s: StayDraft, past: boolean) {
  const e: Partial<Record<keyof StayDraft, string>> = {}
  if (!s.property) e.property = 'Choisissez un hébergement.'
  if (!s.checkIn) e.checkIn = 'Indiquez la date d’arrivée.'
  else if (!past && s.checkIn < today()) e.checkIn = 'La date d’arrivée est déjà passée.'
  if (!s.checkOut) e.checkOut = 'Indiquez la date de départ.'
  else if (s.checkIn && s.checkOut <= s.checkIn) e.checkOut = 'Le départ doit suivre l’arrivée.'
  if (!/^[1-9]\d{0,2}$/.test(s.guests)) e.guests = 'Indiquez au moins une personne.'
  else if (+s.guests < s.travellerIds.length) e.guests = 'Ce nombre est inférieur aux voyageurs sélectionnés.'
  if (!/^[1-9]\d{0,2}$/.test(s.rooms)) e.rooms = 'Indiquez au moins une unité.'
  return e
}
export const stayOf = (s: StayDraft): Stay => ({ ...s, guests: +s.guests, rooms: +s.rooms, ops: s.ops.trim() })

/** Before a property is chosen, every kind of accommodation is possible. */
export const tiersFor = (slug: string): readonly Tier[] => (slug ? TIERS[isHotel(slug) ? 'hotel' : 'apartment'] : [...TIERS.apartment, ...TIERS.hotel])
export function StayInputs({ s, set, errors, travellers }: { s: StayDraft; set: (s: StayDraft) => void; errors: Partial<Record<keyof StayDraft, string>>; travellers: Traveller[] }) {
  const tiers = tiersFor(s.property)
  const options = propertyOptions()
  const listed = !s.property || options.some(([slug]) => slug === s.property) ? options : [[s.property, propertyName(s.property)] as const, ...options]
  return (
    <div className="grid gap-5 sm:grid-cols-2">
      <Choice label="Hébergement souhaité" value={s.property} error={errors.property} options={[['', 'Choisir'], ...listed]} onValue={(property) => { const next = tiersFor(property); set({ ...s, property, tier: next.includes(s.tier) ? s.tier : next[0] }) }} />
      <Choice label="Catégorie d’hébergement" value={s.tier} options={tiers.map((t) => [t, TIER_FR[t]] as const)} onValue={(t) => set({ ...s, tier: t as Tier })} />
      <Input label="Arrivée" type="date" value={s.checkIn} error={errors.checkIn} onValue={(checkIn) => set({ ...s, checkIn })} />
      <Input label="Départ" type="date" min={s.checkIn} value={s.checkOut} error={errors.checkOut} onValue={(checkOut) => set({ ...s, checkOut })} />
      <fieldset className="sm:col-span-2"><legend className="label">{tx('Voyageurs')}</legend>
        {travellers.length ? <div className="grid gap-x-6 sm:grid-cols-2">{travellers.map((t) => <Tick key={t.id} label={fullName(t)} checked={s.travellerIds.includes(t.id)} onChange={(on) => { const ids = travellers.map((x) => x.id).filter((id) => (id === t.id ? on : s.travellerIds.includes(id))); set({ ...s, travellerIds: ids, guests: String(Math.max(+s.guests || 1, ids.length)) }) }} />)}</div> : <p className="text-[0.95rem]">{tx('Aucun voyageur enregistré.')}</p>}
        <p className="mt-1 text-sm text-muted">{tx('Les noms manquants peuvent être ajoutés plus tard.')}</p>
      </fieldset>
      <Input label="Nombre de voyageurs" inputMode="numeric" value={s.guests} error={errors.guests} onValue={(guests) => set({ ...s, guests })} />
      <Input label="Nombre de chambres ou d’unités" inputMode="numeric" value={s.rooms} error={errors.rooms} onValue={(rooms) => set({ ...s, rooms })} />
      <div className="sm:col-span-2"><Area label="Besoins pour le séjour" value={s.ops} maxLength={600} hint={`Transmis à l’équipe de l’hébergement. ${NO_MEDICAL}`} onValue={(ops) => set({ ...s, ops })} /></div>
    </div>
  )
}

/** Staff can choose who asked, who follows up and the status. In the portal, the signed-in person asks. */
export function RequestForm({ request, travellers, members, managers, by, booked, note, onSave, onClose }: {
  request?: Request; travellers: Traveller[]; members?: Member[]; managers?: string[]; by?: string; booked?: boolean; note?: ReactNode; onSave: Save; onClose: () => void
}) {
  const { toast } = useUi()
  const [s, set] = useState(() => draftOf(request))
  const [errors, setErrors] = useState<ReturnType<typeof checkStay>>({})
  const [requester, setRequester] = useState(request?.requesterId ?? by ?? '')
  const [manager, setManager] = useState(request?.manager ?? '')
  const [status, setStatus] = useState<RequestStatus>(request?.status ?? 'new')
  const save = () => {
    const found = checkStay(s, !!request && request.checkIn === s.checkIn)
    setErrors(found)
    if (Object.keys(found).length) return void requestAnimationFrame(() => document.querySelector<HTMLElement>('dialog [aria-invalid="true"]')?.focus())
    let id = request?.id ?? ''
    const staff = managers ? { manager: manager || undefined, status, requesterId: requester || undefined } : {}
    const ok = onSave((d, c) => {
      if (request) Object.assign(d.requests.find((r) => r.id === id)!, stayOf(s), staff)
      else { id = nextId('DEM', d.requests); d.requests.push({ id, clientId: c.id, createdAt: new Date().toISOString(), requesterId: requester || undefined, status, ...stayOf(s), ...staff }) }
      return id
    }, id, !request)
    toast(ok ? tx('Demande {id} enregistrée.', { id }) : STORE_FULL, !ok)
    if (ok) onClose()
  }
  return (
    <Modal wide title={request ? tx('Modifier la demande {id}', { id: request.id }) : 'Nouvelle demande d’hébergement'} onClose={onClose} footer={<Foot onClose={onClose} onSave={save} label={request ? 'Enregistrer' : 'Créer la demande'} />}>
      {note && <div className="mb-5 rounded-lg bg-champagne-soft px-4 py-3 text-[0.95rem]">{note}</div>}
      <StayInputs s={s} set={set} errors={errors} travellers={travellers} />
      {managers && (
        <div className="mt-5 grid gap-5 border-t border-line pt-5 sm:grid-cols-3">
          {members && members.length > 0 && <Choice label="Demandeur" value={requester} options={[['', 'BHS (saisie interne)'], ...members.map((m) => [m.id, fullName(m)] as const)]} onValue={setRequester} />}
          <Choice label="Gestionnaire BHS" value={manager} options={[['', 'Non attribué'], ...[...new Set([...managers, ...(request?.manager ? [request.manager] : [])])].map((m) => [m, m] as const)]} onValue={setManager} />
          <Choice label="Statut" value={status} disabled={booked} hint={booked ? 'Le statut suit la réservation.' : 'Les étapes du devis et de la confirmation suivent le devis et la réservation.'} options={STATUSES.filter((x) => x === 'new' || x === 'review' || x === 'cancelled' || x === request?.status).map((x) => [x, STATUS_NAMES[x]] as const)} onValue={(x) => setStatus(x as RequestStatus)} />
        </div>
      )}
    </Modal>
  )
}
