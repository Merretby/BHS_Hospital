import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ExternalLink, Plus, ShieldCheck } from 'lucide-react'
import { canSeeClients, createClient, level, may, searchText, staffViews } from '../clients/access'
import { Foot } from '../clients/forms'
import { ACCOUNT_NAMES, ACCOUNT_STATUSES, CATEGORIES, CATEGORY_NAMES, isOrg, KIND_NAMES, kindOf, type Category } from '../clients/model'
import { AccountTag, DataTable, Email, PersonCell, STORE_FULL, Sub, useForm } from '../clients/parts'
import { countryName, day, fullName, SECTIONS, today, type Field } from '../clients/schema'
import { emailTaken } from '../clients/logins'
import { isUpcoming } from '../clients/store'
import { tx } from './i18n'
import { useCms } from './core'
import Denied from './Denied'
import { abtn, Btn, Choice, Modal, Page, Panel, SearchBox, Toolbar, useUi } from './ui'

export const NO_CLIENTS = 'Ce rôle ne donne pas accès aux fiches clients : ni coordonnées, ni voyageurs, ni demandes, ni factures, ni notes internes.'
export default function Clients() {
  useCms()
  const [q, setQ] = useState('')
  const [f, setF] = useState({ kind: '', category: '', country: '', status: '' })
  const [adding, setAdding] = useState(false)
  if (!canSeeClients()) return <Denied text={NO_CLIENTS} />
  const all = staffViews()
  const full = level('personal') === 'full'
  const words = q.trim().toLowerCase()
  const shown = all.filter((v) => (!f.kind || kindOf(v.category) === f.kind) && (!f.category || v.category === f.category) && (!full || ((!f.country || v.fields.country === f.country) && (!f.status || v.status === f.status))) && (!words || searchText(v).includes(words)))
  const pick = (key: keyof typeof f, label: string, options: (readonly [string, string])[]) => <select aria-label={tx(label)} className="field h-10 text-[0.95rem] sm:w-auto sm:max-w-60" value={f[key]} onChange={(e) => setF({ ...f, [key]: e.target.value })}><option value="">{tx(label)}</option>{options.map(([v, l]) => <option key={v} value={v}>{tx(l)}</option>)}</select>
  const next = (v: (typeof all)[number]) => (v.bookings ?? []).filter((b) => isUpcoming(b, today()) || b.status === 'staying').sort((a, b) => a.checkIn.localeCompare(b.checkIn))[0]
  const link = (v: (typeof all)[number]) => <Link to={`/admin/clients/${v.id}`} className="group block @4xl:min-w-40"><PersonCell name={v.name} sub={v.id} /></Link>
  const filtered = !!words || Object.values(f).some(Boolean)
  return (
    <Page title="Clients & organisations" lead={full ? 'Fiches des clients de BHS. Tous les clients, montants et contacts de cette démonstration sont fictifs.' : 'Clients liés à une demande ou à un séjour. Les coordonnées et la facturation ne sont pas accessibles avec ce rôle.'}
      actions={<>{may('matrix') && <Link to="/admin/clients/acces" className={abtn('outline')}><ShieldCheck className="size-4" strokeWidth={1.75} aria-hidden />{tx('Gestion des accès')}</Link>}{full && <a href="/espace-client" target="_blank" rel="noopener" className={abtn('outline')}><ExternalLink className="size-4" strokeWidth={1.75} aria-hidden />{tx('Espace client')}</a>}{may('create') && <Btn tone="primary" onClick={() => setAdding(true)}><Plus className="size-4" aria-hidden />{tx('Créer une fiche')}</Btn>}</>}>
      <Panel flush>
        <Toolbar>
          <SearchBox label={full ? 'Nom, organisation, e-mail ou référence' : 'Nom ou référence'} value={q} onValue={setQ} />
          {pick('kind', 'Tous les types', Object.entries(KIND_NAMES))}
          {pick('category', 'Toutes les catégories', CATEGORIES.map((c) => [c, CATEGORY_NAMES[c]]))}
          {full && pick('country', 'Tous les pays', [...new Set(all.map((v) => v.fields.country).filter(Boolean))].map((c) => [c, countryName(c)] as const).sort((a, b) => a[1].localeCompare(b[1], 'fr')))}
          {full && pick('status', 'Tous les statuts', ACCOUNT_STATUSES.map((s) => [s, ACCOUNT_NAMES[s]]))}
          {filtered && <Btn tone="quiet" onClick={() => { setQ(''); setF({ kind: '', category: '', country: '', status: '' }) }}>{tx('Effacer les filtres')}</Btn>}
        </Toolbar>
        <DataTable key={`${words}${Object.values(f)}`} rows={shown} size={8} initial={{ by: 'Client', down: false }} empty="Aucun client ne correspond. Modifiez la recherche ou les filtres." columns={full ? [
          { label: 'Client', wrap: true, sort: (v) => v.name, cell: link },
          { label: 'Type et catégorie', wrap: true, sort: (v) => CATEGORIES.indexOf(v.category), cell: (v) => <span className="@4xl:block @4xl:min-w-36">{tx(KIND_NAMES[kindOf(v.category)])}<Sub>{tx(CATEGORY_NAMES[v.category])}</Sub></span> },
          { label: 'Pays', wrap: true, sort: (v) => countryName(v.fields.country), cell: (v) => countryName(v.fields.country) },
          { label: 'Contact principal', wrap: true, sort: (v) => v.main?.lastName ?? '', cell: (v) => v.main && <>{fullName(v.main)}<span className="block text-sm text-muted @4xl:min-w-36"><Email value={v.main.email} /></span></> },
          { label: 'Demandes', sort: (v) => v.requests!.length, cell: (v) => <span className="tabular-nums">{v.requests!.length}</span> },
          { label: 'Statut', sort: (v) => v.status!, cell: (v) => <AccountTag status={v.status!} /> },
          { label: 'Inscription', sort: (v) => v.createdAt!, cell: (v) => <span className="text-sm">{day(v.createdAt)}</span> },
          open,
        ] : [
          { label: 'Client', wrap: true, sort: (v) => v.name, cell: link },
          { label: 'Catégorie', wrap: true, sort: (v) => CATEGORIES.indexOf(v.category), cell: (v) => tx(CATEGORY_NAMES[v.category]) },
          { label: 'Demandes', sort: (v) => v.requests!.length, cell: (v) => <span className="tabular-nums">{v.requests!.length}</span> },
          { label: 'Réservations', sort: (v) => v.bookings!.length, cell: (v) => <span className="tabular-nums">{v.bookings!.length}</span> },
          { label: 'Prochain séjour', sort: (v) => next(v)?.checkIn ?? '9', cell: (v) => { const b = next(v); return b ? <>{day(b.checkIn)}<Sub>{b.id}</Sub></> : <span className="text-muted">{tx('Aucun')}</span> } },
          open,
        ]} />
      </Panel>
      {adding && <AddClient onClose={() => setAdding(false)} />}
    </Page>
  )
}
const open = { label: 'Actions', cell: (v: { id: string; name: string }) => <Link to={`/admin/clients/${v.id}`} aria-label={tx('Ouvrir la fiche de {name}', { name: v.name })} className={abtn('quiet')}>{tx('Ouvrir')}</Link> }

function AddClient({ onClose }: { onClose: () => void }) {
  const [category, setCategory] = useState<Category>('company')
  return <AddForm key={isOrg(category) ? 'org' : 'person'} category={category} setCategory={setCategory} onClose={onClose} />
}
function AddForm({ category, setCategory, onClose }: { category: Category; setCategory: (c: Category) => void; onClose: () => void }) {
  const { toast } = useUi()
  const navigate = useNavigate()
  const org = isOrg(category)
  const some = (list: Field[], ...keys: string[]) => keys.map((k) => list.find((x) => x.key === k)!)
  const form = useForm(org ? [...some(SECTIONS.org.fields, 'orgName', 'orgType', 'country', 'language'), ...SECTIONS.contact.fields] : [...SECTIONS.person.fields, ...SECTIONS.reach.fields], { language: 'Français', contactWay: 'E-mail' })
  const save = () => {
    const v = form.validate(emailTaken(form.values.email ?? '') ? { email: 'Un autre compte utilise cette adresse.' } : {})
    if (!v) return
    const id = createClient(category, v)
    toast(id ? 'Fiche créée. Complétez les informations.' : STORE_FULL, !id)
    if (id) navigate(`/admin/clients/${id}/informations`)
  }
  return (
    <Modal wide title="Créer une fiche client" onClose={onClose} footer={<Foot onClose={onClose} onSave={save} label="Créer la fiche" />}>
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="sm:col-span-2"><Choice label="Catégorie de client" value={category} options={CATEGORIES.map((c) => [c, CATEGORY_NAMES[c]] as const)} onValue={(c) => setCategory(c as Category)} hint={org ? 'Le contact principal devient l’administrateur de l’organisation. Il choisit son mot de passe dans l’espace client, avec « Choisir mon mot de passe ».' : 'Le client est aussi ajouté à ses voyageurs. Il choisit son mot de passe dans l’espace client, avec « Première connexion ».'} /></div>
        {form.inputs}
      </div>
    </Modal>
  )
}
