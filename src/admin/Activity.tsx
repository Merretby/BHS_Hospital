import { useState } from 'react'
import { locale, tx } from './i18n'
import { logTarget, useCms, visibleLog } from './core'
import { Btn, Empty, Page, Panel, SearchBox, Table, td, th, tr, Toolbar } from './ui'

const day = () => new Intl.DateTimeFormat(locale(), { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
const hour = () => new Intl.DateTimeFormat(locale(), { hour: '2-digit', minute: '2-digit' })

export default function Activity() {
  useCms()
  const log = visibleLog()
  const [days, hours] = [day(), hour()]
  const [q, setQ] = useState('')
  const [module, setModule] = useState('')
  const [user, setUser] = useState('')
  const [size, setSize] = useState(25)
  const shown = log.filter((l) => (!module || l.module === module) && (!user || l.user === user) && `${tx(l.action)} ${logTarget(l)} ${l.user}`.toLowerCase().includes(q.trim().toLowerCase()))
  const pick = (label: string, value: string, set: (v: string) => void, list: string[]) => <select aria-label={tx(label)} className="field h-10 text-[0.95rem] sm:w-56" value={value} onChange={(e) => set(e.target.value)}><option value="">{tx(`${label}: all`)}</option>{[...new Set(list)].sort().map((x) => <option key={x} value={x}>{tx(x)}</option>)}</select>
  return (
    <Page title="Activity log" lead="Who changed what, and when, in the sections you can open. The latest 400 actions are kept in this browser.">
      <Panel flush>
        <Toolbar>
          <SearchBox label="Search the log" value={q} onValue={setQ} />{pick('Module', module, setModule, log.map((l) => l.module))}{pick('User', user, setUser, log.map((l) => l.user))}
        </Toolbar>
        <Table head={['Date', 'Time', 'User', 'Action', 'Module', 'Content'].map((h) => <th key={h} className={th}>{tx(h)}</th>)}>
          {shown.slice(0, size).map((l) => <tr key={l.id} className={tr}><td className={`${td} whitespace-nowrap`}>{days.format(new Date(l.at))}</td><td className={`${td} tabular-nums`}>{hours.format(new Date(l.at))}</td><td className={td}>{l.user}</td><td className={`${td} font-semibold text-navy`}>{tx(l.action)}</td><td className={td}>{tx(l.module)}</td><td className={td}><bdi>{logTarget(l)}</bdi>{l.demo && <span className="text-sm text-muted"> {tx('(sample)')}</span>}</td></tr>)}
        </Table>
        {!shown.length && <Empty>{tx('No activity matches.')}</Empty>}
      </Panel>
      {shown.length > size && <Btn className="mt-4" onClick={() => setSize(size + 25)}>{tx('Show more')}</Btn>}
    </Page>
  )
}
