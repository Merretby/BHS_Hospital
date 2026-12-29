import { Link } from 'react-router-dom'
import { resetContent } from '../cms/store'
import { contentChanged } from '../cms/signal'
import { resetClients } from '../clients/store'
import { resetPartners } from '../partners/store'
import { resetRequests } from '../utils/requests'
import { tx } from './i18n'
import { currentUser, logout } from './core'
import { PageEditor } from './PageEditor'
import { abtn, Btn, Page, Panel, useUi } from './ui'
import { useState } from 'react'

export default function Settings() {
  const { ask, toast } = useUi()
  const [round, setRound] = useState(0)
  const reset = async () => {
    if (!(await ask({ title: 'Reset the whole demonstration?', text: 'All drafts, published changes, uploaded images, users, enquiries, clients and the activity log of this browser go back to their starting state. This cannot be undone.', confirm: 'Reset everything', danger: true }))) return
    resetContent()
    resetRequests()
    resetClients()
    resetPartners()
    if (!currentUser()) logout()
    contentChanged()
    setRound(round + 1)
    toast('The demonstration is back to its starting state.')
  }
  return (
    <Page title="Settings" lead="General information of the public website." actions={<Link to="/admin/content/contact" className={abtn('outline')}>{tx('Contact details')}</Link>}>
      <PageEditor key={round} id="settings" />
      <Panel title="Demo data" className="mt-8"><div className="flex flex-wrap items-center justify-between gap-4"><p className="max-w-2xl text-[0.95rem]">{tx('Everything you change is stored in this browser only. Reset it before a new presentation.')}</p><Btn tone="danger" onClick={reset}>{tx('Reset the demonstration')}</Btn></div></Panel>
    </Page>
  )
}
