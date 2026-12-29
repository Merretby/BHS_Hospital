import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Check, Minus, Pencil, Plus } from 'lucide-react'
import { PERMS, ROLE_PERMS, ROLES, type Role, type User } from '../cms/model'
import { tx } from './i18n'
import { change, currentUser, newId, useCms } from './core'
import { PERM_NAMES, ROLE_INFO } from './roles'
import { Avatar, Btn, Chips, Dot, Empty, FULL, IconBtn, Input, Modal, Page, Panel, SearchBox, Switch, Table, td, th, Tick, time, tr, useUi, Toolbar } from './ui'

const BLANK: User = { id: '', name: '', email: '', role: 'content', active: true, perms: [...ROLE_PERMS.content] }
/** Someone must always be able to manage accounts. */
const managers = (users: User[]) => users.filter((u) => u.active && u.perms.includes('users')).length

export default function Users() {
  const { users } = useCms()
  const { ask, toast } = useUi()
  const [params, setParams] = useSearchParams()
  const [q, setQ] = useState('')
  const [role, setRole] = useState<'all' | Role>('all')
  const [edited, setEdited] = useState<User | null>(params.has('add') ? BLANK : null)
  const me = currentUser()!
  const shown = users.filter((u) => (role === 'all' || u.role === role) && `${u.name} ${u.email}`.toLowerCase().includes(q.trim().toLowerCase()))
  const toggle = async (u: User, active: boolean) => {
    if (!active && !(await ask({ title: tx('Deactivate {name}?', { name: u.name }), text: 'This person can no longer sign in.', confirm: 'Deactivate' }))) return
    const ok = change(active ? 'Account activated' : 'Account deactivated', 'Users', u.name, (s) => ({ ...s, users: s.users.map((x) => (x.id === u.id ? { ...x, active } : x)) }))
    toast(ok ? tx(active ? '{name} is now active.' : '{name} is now inactive.', { name: u.name }) : FULL, !ok)
  }
  const close = () => { setEdited(null); if (params.has('add')) setParams({}, { replace: true }) }
  return (
    <Page title="Users & permissions" lead="Who can sign in, and what each person can change." actions={<Btn tone="primary" onClick={() => setEdited(BLANK)}><Plus className="size-4" aria-hidden />{tx('Add a user')}</Btn>}>
      <p className="mb-4 rounded-xl bg-champagne-soft px-5 py-3 text-[0.95rem]">{tx('These roles show how the tool will work. In this demonstration they run in the browser and give no real security. The final version needs accounts checked by a server.')}</p>
      <Panel flush>
        <Toolbar>
          <SearchBox label="Search users" value={q} onValue={setQ} /><Chips label="Role" value={role} onChange={setRole} options={[['all', 'All roles'], ...ROLES.map((r) => [r, tx(ROLE_INFO[r].name)] as const)]} />
        </Toolbar>
        <Table head={<><th className={th}>{tx('Name')}</th><th className={th}>{tx('Role')}</th><th className={th}>{tx('Permissions')}</th><th className={th}>{tx('Last sign-in')}</th><th className={th}>{tx('Active')}</th><th className={th}><span className="sr-only">{tx('Actions')}</span></th></>}>
          {shown.map((u) => (
            <tr key={u.id} className={tr}>
              <td className={td}><span className="flex items-center gap-3"><Avatar name={u.name} /><span className="min-w-0"><span className="font-semibold text-navy">{u.name}</span>{u.id === me.id && <span className="text-sm text-muted"> {tx('(you)')}</span>}<span className="block text-sm text-muted">{u.email}</span></span></span></td>
              <td className={td}>{tx(ROLE_INFO[u.role].name)}</td>
              <td className={`${td} text-sm`}>{u.perms.length === PERMS.length ? tx('Full access') : tx('{n} of {total}', { n: u.perms.length, total: PERMS.length })}{u.perms.length !== ROLE_PERMS[u.role].length && <span className="block text-muted">{tx('Adjusted for this person')}</span>}</td>
              <td className={`${td} text-sm`}>{time(u.lastLogin) || tx('Never')}</td>
              <td className={td}><span className="flex items-center gap-3"><Switch label={tx('{name} is active', { name: u.name })} checked={u.active} disabled={u.id === me.id} onChange={(v) => toggle(u, v)} /><Dot tone={u.active ? 'good' : 'off'}>{u.active ? tx('Active') : tx('Inactive')}</Dot></span></td>
              <td className={td}><IconBtn label={tx('Edit {name}', { name: u.name })} onClick={() => setEdited(u)}><Pencil className="size-4" strokeWidth={1.75} /></IconBtn></td>
            </tr>
          ))}
        </Table>
        {!shown.length && <Empty>{tx('No user matches.')}</Empty>}
      </Panel>
      <Panel title="What each role includes" className="mt-5" flush><div className="relative overflow-x-auto"><table className="w-full min-w-[44rem] text-[0.95rem]"><thead className="border-y border-line bg-ivory/70"><tr><th className={th}>{tx('Permission')}</th>{ROLES.map((r) => <th key={r} className={th}>{tx(ROLE_INFO[r].name)}</th>)}</tr></thead><tbody>{PERMS.map((p) => <tr key={p} className="border-t border-line"><td className="py-2.5 pe-4 ps-5 text-navy">{tx(PERM_NAMES[p])}</td>{ROLES.map((r) => <td key={r} className="px-4 py-2.5">{ROLE_PERMS[r].includes(p) ? <><Check className="size-[1.15rem] text-[#2f7a4f]" strokeWidth={2} aria-hidden /><span className="sr-only">{tx('Yes')}</span></> : <><Minus className="size-4 text-[#b8ae98]" strokeWidth={1.75} aria-hidden /><span className="sr-only">{tx('No')}</span></>}</td>)}</tr>)}</tbody></table></div></Panel>
      {edited && <Edit user={edited} onClose={close} />}
    </Page>
  )
}

function Edit({ user, onClose }: { user: User; onClose: () => void }) {
  const { users } = useCms()
  const { toast } = useUi()
  const [u, setU] = useState(user)
  const [errors, setErrors] = useState<{ name?: string; email?: string; perms?: string }>({})
  const save = () => {
    const found: typeof errors = {}
    const email = u.email.trim().toLowerCase()
    if (!u.name.trim()) found.name = 'Enter the name.'
    if (!/^\S+@\S+\.\S+$/.test(email)) found.email = 'Enter a valid email address.'
    else if (users.some((x) => x.id !== u.id && x.email.toLowerCase() === email)) found.email = 'Another account uses this address.'
    if (!u.perms.length) found.perms = 'Choose at least one permission.'
    const next = { ...u, id: u.id || newId(), name: u.name.trim(), email }
    const list = u.id ? users.map((x) => (x.id === u.id ? { ...next, active: x.active, lastLogin: x.lastLogin } : x)) : [...users, next]
    if (!managers(list)) found.perms = 'At least one active account must keep “Users & permissions”.'
    setErrors(found)
    if (Object.keys(found).length) return
    const ok = change(u.id ? 'Account updated' : 'Account added', 'Users', next.name, (s) => ({ ...s, users: list }))
    toast(ok ? tx('{name} saved.', { name: next.name }) : FULL, !ok)
    if (ok) onClose()
  }
  return (
    <Modal title={u.id ? tx('Edit {name}', { name: user.name }) : 'Add a user'} onClose={onClose} footer={<><Btn onClick={onClose}>{tx('Cancel')}</Btn><Btn tone="primary" onClick={save}>{tx('Save')}</Btn></>}>
      <div className="space-y-5">
        <Input label="Name" value={u.name} onValue={(name) => setU({ ...u, name })} error={errors.name} />
        <Input label="Email" type="email" value={u.email} onValue={(email) => setU({ ...u, email })} error={errors.email} hint={u.id ? undefined : 'No invitation is sent. The person signs in with the shared demo password.'} />
        <fieldset><legend className="label">{tx('Role')}</legend><div className="grid gap-2">{ROLES.map((r) => <label key={r} className={`flex cursor-pointer items-start gap-3 rounded-lg border px-3.5 py-2.5 ${u.role === r ? 'border-navy bg-champagne-soft/50' : 'border-line hover:border-navy'}`}><input type="radio" name="role" className="mt-1.5 size-4 accent-navy" checked={u.role === r} onChange={() => setU({ ...u, role: r, perms: [...ROLE_PERMS[r]] })} /><span><span className="block font-semibold text-navy">{tx(ROLE_INFO[r].name)}</span><span className="text-sm">{tx(ROLE_INFO[r].text)}</span></span></label>)}</div></fieldset>
        <fieldset><legend className="label">{tx('Permissions')}</legend><div className="grid sm:grid-cols-2">{PERMS.map((p) => <Tick key={p} label={tx(PERM_NAMES[p])} checked={u.perms.includes(p)} disabled={(p === 'clients' || p === 'partnerReview') && u.role === 'content'} onChange={(on) => setU({ ...u, perms: PERMS.filter((x) => (x === p ? on : u.perms.includes(x))) })} />)}</div>{errors.perms && <p className="text-sm text-error">{tx(errors.perms)}</p>}</fieldset>
      </div>
    </Modal>
  )
}
