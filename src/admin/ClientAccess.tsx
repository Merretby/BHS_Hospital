import { Check, Minus } from 'lucide-react'
import { levelFor, may } from '../clients/access'
import { AREA_NAMES, AREAS, LEVEL_NOTES } from '../clients/model'
import { ROLES } from '../cms/model'
import { tx } from './i18n'
import { useCms } from './core'
import Denied from './Denied'
import { ROLE_INFO } from './roles'
import { Page, Panel, th } from './ui'

const order = [...ROLES].sort((a, b) => ['super', 'reservations', 'property', 'content'].indexOf(a) - ['super', 'reservations', 'property', 'content'].indexOf(b))
export default function ClientAccess() {
  useCms()
  if (!may('matrix')) return <Denied text="Seul un super administrateur peut consulter la gestion des accès." />
  return (
    <Page title="Gestion des accès" crumbs={[['Clients & organisations', '/admin/clients']]} lead="Ce que chaque rôle BHS peut voir dans les fiches clients. Pour comparer, changez de rôle dans la barre du haut.">
      <p className="mb-4 rounded-xl bg-champagne-soft px-5 py-3 text-[0.95rem]">{tx('Démonstration : ces règles fonctionnent dans le navigateur et ne protègent pas de vraies données. La version finale doit les appliquer sur un serveur.')}</p>
      <Panel flush><div className="relative overflow-x-auto"><table className="-mt-3 w-full min-w-[52rem] text-[0.95rem]">
        <thead className="border-b border-line bg-ivory/70"><tr><th className={th}>{tx('Information')}</th>{order.map((r) => <th key={r} className={th}>{tx(ROLE_INFO[r].name)}</th>)}</tr></thead>
        <tbody>{AREAS.map((a) => <tr key={a} className="border-t border-line first:border-t-0"><th scope="row" className="py-2.5 pe-4 ps-5 text-start font-normal text-navy">{tx(AREA_NAMES[a])}</th>{order.map((r) => {
          const l = levelFor(r, a)
          return <td key={r} className="px-4 py-2.5"><span className="flex items-start gap-2">{l === 'none' ? <Minus className="mt-1 size-4 shrink-0 text-[#b8ae98]" strokeWidth={1.75} aria-hidden /> : <Check className={`mt-0.5 size-[1.15rem] shrink-0 ${l === 'full' ? 'text-[#2f7a4f]' : 'text-gold'}`} strokeWidth={2} aria-hidden />}<span className={l === 'none' ? 'text-muted' : 'text-navy'}>{tx({ full: 'Complet', limited: 'Limité', none: 'Aucun' }[l])}{LEVEL_NOTES[a]?.[r] && <span className="block text-sm text-muted">{tx(LEVEL_NOTES[a]![r]!)}</span>}</span></span></td>
        })}</tr>)}</tbody>
      </table></div></Panel>
    </Page>
  )
}
