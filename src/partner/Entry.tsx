import { useRef, useState, type ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowRight, Building2, Trash2, UserRound } from 'lucide-react'
import { tx } from '../admin/i18n'
import { Avatar, Choice, IconBtn, Input, Panel } from '../admin/ui'
import { canHash } from '../clients/logins'
import { useForm } from '../clients/parts'
import { EMAIL } from '../clients/schema'
import { SITE, telHref } from '../config/site'
import { FULL } from '../partners/files'
import { DOC_KIND_NAMES, DOC_KINDS, TYPE_NAMES, type DocKind, type FileRef, type PartnerType } from '../partners/model'
import { FileButton, FileLink, Hint, PartnerTag } from '../partners/parts'
import { emailTaken, enter, register, samplePartners, signIn } from '../partners/portal'
import { BASIC, CONTACT, IDENTITY } from '../partners/schema'
import { PasswordInput, useNewPassword } from '../portal/Entry'
import { big, LangButton } from '../portal/kit'
import { P } from './kit'

export const JOIN = 'inscription'
export const Brand = ({ light }: { light?: boolean }) => <Link to={P} className="flex items-center gap-3" aria-label={tx('BHS Hospitality partner portal, home')}><img src={light ? '/brand/bhs-logo-white.png' : '/brand/bhs-logo.png'} alt="" className="h-10 w-auto" /><span className={`border-s border-champagne ps-3 leading-tight ${light ? 'text-ivory' : 'text-navy'}`}>{tx('Partner portal')}</span></Link>
export const NO_HASH = 'This browser cannot protect a password on this address. Open the site with https, or use a sample account.'
export const FormError = ({ children }: { children?: string }) => (children ? <p role="alert" className="rounded-lg border border-error/40 bg-white px-4 py-3 text-[0.95rem] text-error">{tx(children)}</p> : null)

function Shell({ narrow, children }: { narrow?: boolean; children: ReactNode }) {
  return (
    <div className="min-h-dvh bg-ivory">
      <header className="border-b border-line bg-white"><div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6"><Brand /><div className="flex items-center gap-3"><Link to="/" className="inline-flex min-h-11 items-center px-2 text-sm font-semibold text-navy hover:underline max-sm:hidden">{tx('Back to the website')}</Link><LangButton short /></div></div></header>
      <main className={`mx-auto px-4 py-8 sm:px-6 ${narrow ? 'max-w-3xl' : 'max-w-6xl'}`}>{children}<p className="mt-10 border-t border-line pt-4 text-sm text-muted">{tx('Demonstration. Your account and your files stay in this browser, and nothing is sent to BHS. Do not use a real password or confidential documents.')}</p></main>
    </div>
  )
}
const Submit = ({ busy, children }: { busy: boolean; children: string }) => <button type="submit" disabled={busy} className={big('primary', 'w-full')}>{tx(busy ? 'One moment…' : children)}</button>

function SignIn() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<{ email?: string; password?: string; form?: string }>({})
  const [busy, setBusy] = useState(false)
  const form = useRef<HTMLFormElement>(null)
  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    const next: typeof errors = {}
    if (!EMAIL.test(email.trim())) next.email = 'Enter a valid email address.'
    if (!password) next.password = 'Enter your password.'
    if (!next.email && !next.password) {
      if (!canHash()) next.form = NO_HASH
      else {
        setBusy(true)
        const r = await signIn(email, password)
        if (r === 'ok') return
        setBusy(false)
        next.form = r === 'demo' ? 'This sample account has no password. Open it from the list on this page.' : 'The email address or the password is wrong.'
      }
    }
    setErrors(next)
    requestAnimationFrame(() => form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus())
  }
  return (
    <form ref={form} noValidate onSubmit={(e) => void submit(e)} className="space-y-5">
      <FormError>{errors.form}</FormError>
      <Input label="Email address" type="email" autoComplete="username" maxLength={160} value={email} onValue={setEmail} error={errors.email} />
      <PasswordInput label="Password" value={password} onValue={setPassword} error={errors.password} />
      <Submit busy={busy}>Sign in</Submit>
    </form>
  )
}

export function Entry() {
  return (
    <Shell>
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <section className="rounded-xl border border-line bg-white p-5 sm:p-8">
          <h1 className="text-[2rem]">{tx('Partner portal')}</h1>
          <p className="mb-6 mt-2">{tx('For the owners and companies that provide accommodation to BHS.')}</p>
          <SignIn />
          <p className="mt-5 text-[0.95rem]">{tx('Trouble signing in? Call BHS:')} <a href={telHref(SITE.officePhone)} className="link whitespace-nowrap"><bdi dir="ltr">{SITE.officePhone}</bdi></a></p>
        </section>
        <div className="grid gap-6">
          <section className="rounded-xl bg-navy p-5 text-ivory/90 sm:p-8">
            <h2 className="text-[1.6rem] text-ivory!">{tx('Offer your accommodation to BHS')}</h2>
            <ol className="mt-4 space-y-2.5 text-[0.95rem]">{['Create your account and send your documents.', 'BHS reviews your registration.', 'Add your properties, prices and availability. BHS approves each one.', 'BHS contacts you when a stay suits your accommodation.'].map((t, i) => <li key={t} className="flex gap-3"><span className="grid size-7 shrink-0 place-items-center rounded-full border border-champagne text-sm text-champagne" aria-hidden>{i + 1}</span><span className="pt-0.5">{tx(t)}</span></li>)}</ol>
            <p className="mt-5 border-t border-ivory/20 pt-4 text-sm">{tx('BHS manages the relationship with clients, the quotations and the booking confirmations. Partners never contact clients directly.')}</p>
            <Link to={`${P}/${JOIN}`} className="mt-5 inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-champagne px-5 font-semibold text-navy hover:brightness-105">{tx('Become a partner')}<ArrowRight className="size-4 rtl:-scale-x-100" strokeWidth={2} aria-hidden /></Link>
          </section>
          <section className="rounded-xl border border-line bg-white p-5 sm:p-6" aria-labelledby="samples">
            <h2 id="samples" className="text-[1.25rem]">{tx('Sample accounts')}</h2>
            <p className="mb-3 mt-1 text-sm">{tx('Fictional partners, opened without a password.')}</p>
            <ul>{samplePartners().map((p) => <li key={p.id}><button type="button" onClick={() => enter(p.id)} className="flex w-full flex-wrap items-center gap-x-3 gap-y-1 rounded-lg px-2 py-2 text-start hover:bg-champagne-soft"><Avatar name={p.name} /><span className="min-w-0 flex-1 leading-snug"><span className="block font-semibold text-navy"><bdi>{p.name}</bdi></span><span className="text-sm text-muted">{tx(TYPE_NAMES[p.type])}</span></span><PartnerTag status={p.status} /></button></li>)}</ul>
          </section>
        </div>
      </div>
    </Shell>
  )
}

const TYPES: [PartnerType, string, typeof UserRound][] = [['individual', 'You own or manage an apartment, a studio or a furnished home in your own name.', UserRound], ['company', 'Hotel, aparthotel, residence or property management company.', Building2]]
export function Join() {
  const [params] = useSearchParams()
  const type = TYPES.find(([t]) => t === params.get('type'))?.[0]
  return (
    <Shell narrow>
      <h1 className="text-[2rem]">{tx('Become a partner')}</h1>
      <p className="mb-6 mt-2">{type ? <>{tx('You register as:')} <strong className="font-semibold text-navy">{tx(TYPE_NAMES[type])}</strong>. <Link to={`${P}/${JOIN}`} className="link">{tx('Change')}</Link></> : tx('Who provides the accommodation? You choose the type of each property later.')}</p>
      {type ? <Form key={type} type={type} /> : <ul className="grid gap-4 sm:grid-cols-2">{TYPES.map(([t, text, Icon]) => <li key={t}><Link to={`${P}/${JOIN}?type=${t}`} className="flex h-full flex-col gap-2 rounded-xl border border-line bg-white p-5 transition-colors hover:border-navy"><Icon className="size-6 text-gold" strokeWidth={1.5} aria-hidden /><span className="text-lg font-semibold text-navy">{tx(TYPE_NAMES[t])}</span><span className="text-[0.95rem]">{tx(text)}</span></Link></li>)}</ul>}
      <p className="mt-6"><Link to={P} className="link">{tx('I already have an account')}</Link></p>
    </Shell>
  )
}
export function DocPicker({ docs, onChange }: { docs: { kind: DocKind; file: FileRef }[]; onChange: (d: { kind: DocKind; file: FileRef }[]) => void }) {
  const [kind, setKind] = useState<DocKind>('ownership')
  return (
    <div>
      <div className="flex flex-wrap items-end gap-3"><div className="min-w-56 flex-1"><Choice label="Type of document" value={kind} options={DOC_KINDS.map((k) => [k, DOC_KIND_NAMES[k]] as const)} onValue={(k) => setKind(k as DocKind)} /></div><FileButton label="Add a file" onDone={(f) => onChange([...docs, ...f.map((file) => ({ kind, file }))])} /></div>
      {docs.length > 0 && <ul className="mt-4 space-y-2">{docs.map((d) => <li key={d.file.id} className="flex flex-wrap items-center gap-2"><span className="text-sm text-navy">{tx(DOC_KIND_NAMES[d.kind])}</span><FileLink f={d.file} /><IconBtn label={tx('Remove {name}', { name: d.file.name })} className="text-error" onClick={() => onChange(docs.filter((x) => x !== d))}><Trash2 className="size-4" strokeWidth={1.75} /></IconBtn></li>)}</ul>}
    </div>
  )
}
const TAKEN = 'An account already uses this address. Sign in, or use another one.'
function Form({ type }: { type: PartnerType }) {
  const groups = [BASIC, [...IDENTITY[type], ...CONTACT[type]]]
  const form = useForm(groups.flat(), { country: 'BE', language: 'fr' })
  const secret = useNewPassword()
  const [docs, setDocs] = useState<{ kind: DocKind; file: FileRef }[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string>()
  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    secret.show()
    setError(undefined)
    const v = form.validate({ ...secret.errors, ...(emailTaken(form.values.email ?? '') && { email: TAKEN }) })
    if (!v) return
    if (!canHash()) return setError(NO_HASH)
    setBusy(true)
    const r = await register(type, v, secret.password, docs)
    if (r === 'ok') return
    setBusy(false)
    setError(r === 'taken' ? TAKEN : FULL)
  }
  const grid = 'grid gap-5 sm:grid-cols-2'
  return (
    <form noValidate onSubmit={(e) => void submit(e)} className="grid gap-5">
      <Panel title="Your contact details"><div className={grid}>{form.inputs.slice(0, BASIC.length)}</div></Panel>
      <Panel title={type === 'company' ? 'Your company' : 'Your legal details'}><div className={grid}>{form.inputs.slice(BASIC.length)}</div></Panel>
      <Panel title="Verification documents" note={type === 'company' ? 'For example the business registration.' : 'For example proof of ownership, or the authorisation of the owner.'}>
        <DocPicker docs={docs} onChange={setDocs} />
        <p className="mt-4 text-sm">{tx('The documents needed depend on your country and your situation. You can also add them later: BHS tells you what is missing. Do not send identity documents or bank details here.')}</p>
      </Panel>
      <Panel title="Your password"><div className={grid}>{secret.inputs}</div></Panel>
      <FormError>{error}</FormError>
      <Hint>After you register, BHS reviews your request. You can add properties once it is approved.</Hint>
      <Submit busy={busy}>Send my registration</Submit>
    </form>
  )
}
