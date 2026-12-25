import { Link } from 'react-router-dom'
import { LockKeyhole } from 'lucide-react'
import { tx } from './i18n'
import { currentUser } from './core'
import { ROLE_INFO } from './roles'
import { abtn, Page, Panel } from './ui'

/** Same message whether the record is missing or closed to the role, so nothing is revealed. */
export default function Denied({ text, back, crumbs }: { text: string; back?: [string, string]; crumbs?: [string, string][] }) {
  const [to, label] = back ?? ['/admin', 'Retour au tableau de bord']
  return (
    <Page title="Accès refusé" crumbs={crumbs}>
      <Panel>
        <div className="flex items-start gap-4">
          <LockKeyhole className="mt-0.5 size-6 shrink-0 text-gold" strokeWidth={1.5} aria-hidden />
          <div><p className="font-semibold text-navy">{tx('Rôle actuel : {role}', { role: tx(ROLE_INFO[currentUser()!.role].name) })}</p><p className="mt-1 max-w-2xl text-[0.95rem]">{tx(text)}</p><Link to={to} className={abtn('primary', 'mt-4')}>{tx(label)}</Link></div>
        </div>
      </Panel>
    </Page>
  )
}
