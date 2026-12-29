import { useState, type ReactNode } from 'react'
import { Pencil, Plus, Star, Trash2 } from 'lucide-react'
import { tx } from '../admin/i18n'
import { Avatar, Btn, Empty, IconBtn, Panel, SearchBox, Toolbar, useUi } from '../admin/ui'
import { ORG_ROLE_INFO, ORG_ROLES, type Client, type Db, type EventType, type Member, type Traveller, type View } from './model'
import { isLastAdmin, MemberForm, TravellerForm } from './forms'
import { AccountTag, BookingTag, DataTable, Email, PersonCell, propertyName, STORE_FULL, Sub } from './parts'
import { day, fullName } from './schema'

/** The caller decides who may act: the BHS team or the signed-in client. */
export type Act = (right: 'members' | 'travellers', type: EventType, detail: string, change: (d: Db, c: Client) => string | void) => boolean
const icon = 'size-4'

/** The client area: one block per person, with actions in words instead of icons and codes. */
const People = ({ children }: { children: ReactNode }) => <ul className="mt-1">{children}</ul>
const PersonRow = ({ name, badge, lines, actions }: { name: string; badge?: ReactNode; lines: ReactNode[]; actions?: ReactNode }) => (
  <li className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3 border-t border-line px-5 py-4">
    <div className="flex min-w-0 gap-3.5"><Avatar name={name} className="mt-0.5 size-11!" /><div className="min-w-0"><p className="flex flex-wrap items-center gap-x-2.5 text-[1.05rem] font-semibold text-navy">{name}{badge}</p>{lines.filter(Boolean).map((l, i) => <div key={i} className="text-[0.95rem]">{l}</div>)}</div></div>
    {actions && <div className="flex flex-wrap gap-2 max-sm:w-full max-sm:ps-[3.65rem]">{actions}</div>}
  </li>
)
const contact = (p: { email: string; phone: string }) => (p.email || p.phone) && <span className="text-muted">{p.email && <span className="block"><Email value={p.email} /></span>}{p.phone && <span className="block"><bdi>{p.phone}</bdi></span>}</span>

export function MembersPanel({ v, act, me, simple }: { v: View; act?: Act; me?: string; simple?: boolean }) {
  const { ask, toast } = useUi()
  const [form, setForm] = useState<{ member?: Member }>()
  const [q, setQ] = useState('')
  const [role, setRole] = useState('')
  const members = v.members ?? []
  const shown = members.filter((m) => (!role || m.role === role) && `${fullName(m)} ${m.email} ${m.jobTitle} ${m.department}`.toLowerCase().includes(q.trim().toLowerCase()))
  const makeMain = (m: Member) => {
    const ok = act!('members', 'memberUpdated', fullName(m), (_, c) => { c.mainId = m.id })
    toast(ok ? tx('{name} est maintenant le contact principal.', { name: fullName(m) }) : STORE_FULL, !ok)
  }
  const remove = async (m: Member) => {
    if (!(await ask({ title: tx('Retirer {name} ?', { name: fullName(m) }), text: 'Cette personne perd l’accès à l’espace client. Ses demandes, sa fiche de voyageur et ses séjours sont conservés.', confirm: 'Retirer le membre', danger: true }))) return
    const ok = act!('members', 'memberRemoved', fullName(m), (d) => {
      d.members = d.members.filter((x) => x.id !== m.id)
      for (const t of d.travellers) if (t.memberId === m.id) delete t.memberId
    })
    toast(ok ? tx('{name} ne fait plus partie des membres.', { name: fullName(m) }) : STORE_FULL, !ok)
  }
  const relations = (m: Member) => {
    const asked = (v.requests ?? []).filter((r) => r.requesterId === m.id).length
    const traveller = v.travellers?.find((t) => t.memberId === m.id)
    return [asked && tx(asked > 1 ? '{n} demandes créées' : '{n} demande créée', { n: asked }), traveller && tx('Voyage aussi')].filter(Boolean).join(', ')
  }
  return (
    <Panel title="Contacts & Membres" note="Un membre peut créer une demande sans voyager lui-même." flush action={act && <Btn tone="primary" onClick={() => setForm({})}><Plus className={icon} aria-hidden />{tx('Ajouter un membre')}</Btn>}>
      {members.length > 4 && <Toolbar><SearchBox label="Nom, e-mail ou fonction" value={q} onValue={setQ} /><select aria-label={tx('Rôle dans l’organisation')} className="field h-10 text-[0.95rem] sm:w-64" value={role} onChange={(e) => setRole(e.target.value)}><option value="">{tx('Tous les rôles')}</option>{ORG_ROLES.map((r) => <option key={r} value={r}>{tx(ORG_ROLE_INFO[r].name)}</option>)}</select></Toolbar>}
      {simple ? shown.length ? <People>{shown.map((m) => { const name = fullName(m); return <PersonRow key={m.id} name={m.id === me ? `${name} ${tx('(vous)')}` : name} badge={<AccountTag status={m.status} />}
        lines={[<>{tx(ORG_ROLE_INFO[m.role].name)}{m.id === v.mainId && <span className="font-semibold text-gold">{tx(', ')}{tx('contact principal')}</span>}</>, <span className="text-muted">{tx(ORG_ROLE_INFO[m.role].text)}</span>, contact(m)]}
        actions={act && <><Btn aria-label={tx('Modifier {name}', { name })} onClick={() => setForm({ member: m })}>{tx('Modifier')}</Btn>{m.id !== v.mainId && m.status === 'active' && <Btn aria-label={tx('Définir {name} comme contact principal', { name })} onClick={() => makeMain(m)}>{tx('Nommer contact principal')}</Btn>}{m.id !== v.mainId && m.id !== me && !isLastAdmin(m, members) && <Btn tone="danger" aria-label={tx('Retirer {name}', { name })} onClick={() => void remove(m)}>{tx('Retirer')}</Btn>}</>} /> })}</People> : <Empty>Aucun membre ne correspond.</Empty> : <DataTable rows={shown} empty="Aucun membre ne correspond." columns={[
        { label: 'Nom', sort: (m) => m.lastName, wrap: true, cell: (m) => <PersonCell name={fullName(m)} sub={<>{m.jobTitle}{m.id === v.mainId && <span className="block font-semibold text-gold">{tx('Contact principal')}</span>}{m.id === me && ` ${tx('(vous)')}`}</>} /> },
        { label: 'Rôle', wrap: true, sort: (m) => ORG_ROLES.indexOf(m.role), cell: (m) => <span className="@4xl:block @4xl:min-w-32">{tx(ORG_ROLE_INFO[m.role].name)}<Sub>{m.department}</Sub></span> },
        { label: 'Coordonnées', wrap: true, cell: (m) => <span className="text-sm @4xl:block @4xl:min-w-40"><Email value={m.email} /><span className="block whitespace-nowrap"><bdi>{m.phone}</bdi></span></span> },
        { label: 'Demandes et voyages', wrap: true, cell: (m) => <span className="text-sm @4xl:block @4xl:min-w-32">{relations(m) || <span className="text-muted">{tx('Aucun')}</span>}</span> },
        { label: 'Compte', sort: (m) => m.status, cell: (m) => <AccountTag status={m.status} /> },
        act && { label: 'Actions', cell: (m) => <span className="flex @4xl:justify-end">
          {m.id !== v.mainId && m.status === 'active' && <IconBtn label={tx('Définir {name} comme contact principal', { name: fullName(m) })} onClick={() => makeMain(m)}><Star className={icon} strokeWidth={1.75} /></IconBtn>}
          <IconBtn label={tx('Modifier {name}', { name: fullName(m) })} onClick={() => setForm({ member: m })}><Pencil className={icon} strokeWidth={1.75} /></IconBtn>
          {m.id !== v.mainId && m.id !== me && !isLastAdmin(m, members) && <IconBtn label={tx('Retirer {name}', { name: fullName(m) })} className="text-error" onClick={() => void remove(m)}><Trash2 className={icon} strokeWidth={1.75} /></IconBtn>}
        </span> },
      ]} />}
      {act && <p className="border-t border-line px-5 py-3 text-sm text-muted">{tx('Pour retirer le contact principal, désignez d’abord une autre personne. L’organisation garde toujours un administrateur.')}</p>}
      {form && act && <MemberForm member={form.member} members={members} onClose={() => setForm(undefined)} onSave={(change, name, added) => act('members', added ? 'memberAdded' : 'memberUpdated', name, change)} />}
    </Panel>
  )
}

export function TravellersPanel({ v, act, limited, simple }: { v: View; act?: Act; limited?: boolean; simple?: boolean }) {
  const [form, setForm] = useState<{ traveller?: Traveller }>()
  const org = v.category === 'company' || v.category === 'embassy'
  const link = (t: Traveller) => {
    if (t.self) return tx('Client principal')
    const m = v.members?.find((x) => x.id === t.memberId)
    return m ? tx('Membre : {role}', { role: tx(ORG_ROLE_INFO[m.role].name) }) : org ? tx('Sans compte') : tx(t.relation)
  }
  const staysOf = (t: Traveller) => (v.bookings ?? []).filter((b) => b.travellerIds.includes(t.id)).sort((a, b) => b.checkIn.localeCompare(a.checkIn))
  const requestsOf = (t: Traveller) => (v.requests ?? []).filter((r) => r.travellerIds.includes(t.id))
  return (
    <Panel title="Voyageurs" note={limited ? 'Personnes liées à une demande ou à un séjour.' : org ? 'Un voyageur n’a pas besoin de compte. Un membre peut faire la demande pour lui.' : 'Les personnes qui peuvent être ajoutées à une demande.'} flush action={act && <Btn tone="primary" onClick={() => setForm({})}><Plus className={icon} aria-hidden />{tx('Ajouter un voyageur')}</Btn>}>
      {simple ? v.travellers?.length ? <People>{v.travellers.map((t) => { const name = fullName(t); const now = staysOf(t).filter((b) => b.status === 'confirmed' || b.status === 'staying'); return <PersonRow key={t.id} name={name} lines={[[t.jobTitle, org ? '' : link(t)].filter(Boolean).join(tx(', ')), contact(t), ...now.map((b) => <span className="text-navy">{tx('{place}, du {from} au {to}', { place: propertyName(b.property), from: day(b.checkIn), to: day(b.checkOut) })}</span>)]}
        actions={act && <Btn aria-label={tx('Modifier {name}', { name })} onClick={() => setForm({ traveller: t })}>{tx('Modifier')}</Btn>} /> })}</People> : <Empty>Aucun voyageur enregistré. Ajoutez la première personne avec le bouton ci-dessus.</Empty> : <DataTable rows={v.travellers ?? []} empty="Aucun voyageur enregistré." columns={[
        { label: 'Nom', wrap: true, sort: (t) => t.lastName, cell: (t) => <PersonCell name={fullName(t)} sub={!limited && t.jobTitle} /> },
        !limited && { label: org ? 'Organisation' : 'Lien', wrap: true, sort: link, cell: (t) => <span className="@4xl:block @4xl:min-w-36">{org ? v.name : link(t)}{org && <Sub>{link(t)}</Sub>}</span> },
        !limited && { label: 'Coordonnées', wrap: true, cell: (t) => <span className="text-sm">{t.email || t.phone ? <><Email value={t.email} /><span className="block whitespace-nowrap"><bdi>{t.phone}</bdi></span></> : <span className="text-muted">{tx('Non renseigné')}</span>}</span> },
        { label: 'Demandes liées', wrap: true, cell: (t) => requestsOf(t).map((r) => <span key={r.id} className="block whitespace-nowrap text-sm">{r.id}</span>).concat(requestsOf(t).length ? [] : [<span key="0" className="text-sm text-muted">{tx('Aucune')}</span>]) },
        { label: 'Séjours', wrap: true, cell: (t) => staysOf(t).length ? staysOf(t).map((b) => <span key={b.id} className="block py-0.5 text-sm @4xl:min-w-52"><span className="text-navy">{b.id}</span>, {propertyName(b.property)}<span className="flex flex-wrap items-center gap-2 text-muted">{tx('{from} au {to}', { from: day(b.checkIn), to: day(b.checkOut) })} <BookingTag status={b.status} /></span></span>) : <span className="text-sm text-muted">{tx('Aucun séjour')}</span> },
        act && { label: 'Actions', cell: (t) => <IconBtn label={tx('Modifier {name}', { name: fullName(t) })} onClick={() => setForm({ traveller: t })}><Pencil className={icon} strokeWidth={1.75} /></IconBtn> },
      ]} />}
      {form && act && <TravellerForm traveller={form.traveller} org={org} onClose={() => setForm(undefined)} onSave={(change, name, added) => act('travellers', added ? 'travellerAdded' : 'travellerUpdated', name, change)} />}
    </Panel>
  )
}
