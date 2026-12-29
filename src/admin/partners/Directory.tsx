import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { tx } from '../i18n'
import { abtn, Chips, Page, Panel, SearchBox } from '../ui'
import { DataTable, Email, Sub } from '../../clients/parts'
import { countryName, day } from '../../clients/schema'
import { may, staffDb } from '../../partners/access'
import { PARTNER_STATUS_NAMES, PARTNER_STATUSES, TYPE_NAMES, type Partner, type PartnerStatus, type PartnerType } from '../../partners/model'
import { PartnerTag } from '../../partners/parts'
import { partnerName } from '../../partners/store'
import { A, HOME } from './kit'

export default function Directory() {
  const d = staffDb()
  const [params, setParams] = useSearchParams()
  const status = (PARTNER_STATUSES.find((s) => s === params.get('status')) ?? '') as PartnerStatus | ''
  const [type, setType] = useState<PartnerType | ''>('')
  const [q, setQ] = useState('')
  const words = q.trim().toLowerCase()
  const shown = d.partners.filter((p) => (!status || p.status === status) && (!type || p.type === type) && (!words || [p.id, partnerName(p), p.fields.fullName, p.fields.email, p.fields.businessEmail, p.fields.phone].join(' ').toLowerCase().includes(words)))
  const number = (p: Partner) => d.properties.filter((x) => x.partnerId === p.id).length
  const moment = (p: Partner) => d.audit.find((a) => a.partnerId === p.id && !a.bhs)?.at ?? ''
  const used = PARTNER_STATUSES.filter((s) => d.partners.some((p) => p.status === s))
  return (
    <Page title="Partner directory" crumbs={[HOME]} lead="Partners register in the partner portal. BHS then approves each account.">
      <Panel flush>
        <div className="flex flex-wrap items-center gap-3 px-5 pb-3 pt-1"><SearchBox label="Search a partner" value={q} onValue={setQ} /><Chips label="Type" value={type} onChange={setType} options={[['', 'All types'], ['individual', 'Individual'], ['company', 'Company']]} /><Chips label="Status" value={status} onChange={(s) => setParams(s ? { status: s } : {}, { replace: true })} options={[['', 'All', d.partners.length], ...used.map((s) => [s, PARTNER_STATUS_NAMES[s], d.partners.filter((p) => p.status === s).length] as const)]} /></div>
        <DataTable<Partner> rows={shown} size={10} initial={{ by: 'Registered', down: true }} empty="No partner matches." columns={[
          { label: 'Partner', wrap: true, sort: (p) => p.fields.fullName, cell: (p) => <Link to={`${A}/directory/${p.id}`} className="font-semibold text-navy hover:underline"><bdi>{p.fields.fullName}</bdi><Sub>{p.id}{p.fields.country && `, ${countryName(p.fields.country)}`}</Sub></Link> },
          { label: 'Type', sort: (p) => p.type, cell: (p) => tx(TYPE_NAMES[p.type]) },
          { label: 'Company', wrap: true, sort: (p) => p.fields.companyName ?? '', cell: (p) => (p.fields.companyName ? <bdi>{p.fields.companyName}</bdi> : <span className="text-muted">–</span>) },
          { label: 'Contact', wrap: true, cell: (p) => <><Email value={p.fields.email} /><Sub><bdi dir="ltr">{p.fields.phone}</bdi></Sub></> },
          { label: 'Properties', sort: number, cell: number },
          { label: 'Status', sort: (p) => p.status, cell: (p) => <PartnerTag status={p.status} /> },
          { label: 'Registered', sort: (p) => p.createdAt, cell: (p) => day(p.createdAt) },
          may('history') && { label: 'Last activity', sort: moment, cell: (p) => day(moment(p)) },
          { label: 'Actions', cell: (p) => <Link to={`${A}/directory/${p.id}`} aria-label={tx('Open {name}', { name: partnerName(p) })} className={abtn()}>{tx('Open the file')}</Link> },
        ]} />
      </Panel>
    </Page>
  )
}
