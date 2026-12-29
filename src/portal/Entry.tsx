import { useRef, useState, type ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Eye, EyeOff } from 'lucide-react'
import { tx } from '../admin/i18n'
import { Avatar, IconBtn, Input, Panel } from '../admin/ui'
import { Thumb } from '../admin/photos'
import { SITE, telHref, waHref } from '../config/site'
import { canHash, emailTaken, firstLogin, MIN_PASSWORD, signIn, signUp } from '../clients/logins'
import { ACCOUNT_NAMES, CATEGORIES, CATEGORY_NAMES, isOrg, type Category } from '../clients/model'
import { STORE_FULL, useForm } from '../clients/parts'
import { accounts, accountStatus, enter, roleName } from '../clients/portal'
import { EMAIL, SECTIONS } from '../clients/schema'

import { big, colon, LangButton, optional } from './kit'

export const SIGN_UP = 'creer-un-compte'
export const FIRST = 'premiere-connexion'
export const Brand = () => <Link to="/espace-client" className="flex items-center gap-3" aria-label={tx('Espace client BHS Hospitality, accueil')}><img src="/brand/bhs-logo.png" alt="" width={285} height={119} className="h-10 w-auto" /><span className="whitespace-nowrap border-s border-champagne ps-3 text-navy">{tx('Espace client')}</span></Link>

function Shell({ narrow, children }: { narrow?: boolean; children: ReactNode }) {
  return (
    <div className="min-h-dvh bg-ivory">
      <header className="border-b border-line bg-white"><div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6"><Brand /><div className="flex items-center gap-3"><Link to="/" className="inline-flex min-h-11 items-center px-2 text-sm font-semibold text-navy hover:underline max-sm:hidden">{tx('Retour au site')}</Link><LangButton /></div></div></header>
      <main className={`mx-auto px-4 py-8 sm:px-6 ${narrow ? 'max-w-3xl' : 'max-w-6xl'}`}>{children}<p className="mt-8 sm:hidden"><Link to="/" className="link inline-flex min-h-11 items-center">{tx('Retour au site')}</Link></p></main>
    </div>
  )
}
const NO_HASH = 'Ce navigateur ne permet pas de protéger un mot de passe sur cette adresse. Ouvrez le site en https, ou utilisez un compte de démonstration.'
const FormError = ({ children }: { children?: string }) => (children ? <p role="alert" className="rounded-lg border border-error/40 bg-white px-4 py-3 text-[0.95rem] text-error">{tx(children)}</p> : null)
const Submit = ({ busy, children }: { busy: boolean; children: string }) => <button type="submit" disabled={busy} className={big('primary', 'w-full')}>{tx(busy ? 'Un instant…' : children)}</button>
const DemoNote = () => <p className="text-sm text-muted">{tx('Démonstration : le compte reste dans ce navigateur et rien n’est envoyé à BHS. N’utilisez ni un vrai mot de passe, ni des données confidentielles.')}</p>

export function PasswordInput({ label, value, onValue, error, hint, fresh }: { label: string; value: string; onValue: (v: string) => void; error?: string; hint?: string; fresh?: boolean }) {
  const [shown, setShown] = useState(false)
  return (
    <div className="relative">
      <Input label={label} hint={hint} type={shown ? 'text' : 'password'} autoComplete={fresh ? 'new-password' : 'current-password'} maxLength={128} dir="ltr" value={value} onValue={onValue} error={error} className="pe-12" />
      <IconBtn label={shown ? 'Masquer le mot de passe' : 'Afficher le mot de passe'} aria-pressed={shown} className="absolute end-1 top-[1.95rem]" onClick={() => setShown(!shown)}>{shown ? <EyeOff className="size-5" strokeWidth={1.5} /> : <Eye className="size-5" strokeWidth={1.5} />}</IconBtn>
    </div>
  )
}
/** A new password, typed twice. */
export function useNewPassword() {
  const [password, setPassword] = useState('')
  const [again, setAgain] = useState('')
  const [tried, setTried] = useState(false)
  const errors: Record<string, string> = {}
  if (password.length < MIN_PASSWORD) errors.password = 'Choisissez au moins 8 caractères.'
  else if (again !== password) errors.again = 'Les deux mots de passe sont différents.'
  return {
    password, errors, show: () => setTried(true), clear: () => { setPassword(''); setAgain(''); setTried(false) },
    inputs: <>
      <PasswordInput fresh label="Choisissez un mot de passe" hint="Au moins 8 caractères." value={password} onValue={setPassword} error={tried ? errors.password : undefined} />
      <PasswordInput fresh label="Confirmez le mot de passe" value={again} onValue={setAgain} error={tried ? errors.again : undefined} />
    </>,
  }
}
const focusError = (form: HTMLFormElement | null) => requestAnimationFrame(() => form?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus())

function SignIn() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<{ email?: string; password?: string; form?: string }>({})
  const [busy, setBusy] = useState(false)
  const form = useRef<HTMLFormElement>(null)
  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    const next: typeof errors = {}
    if (!EMAIL.test(email.trim())) next.email = 'Indiquez une adresse e-mail valide.'
    if (!password) next.password = 'Indiquez votre mot de passe.'
    if (!next.email && !next.password) {
      if (!canHash()) next.form = NO_HASH
      else {
        setBusy(true)
        const result = await signIn(email, password)
        if (result === 'ok') return
        setBusy(false)
        next.form = { wrong: 'L’adresse e-mail ou le mot de passe est incorrect.', demo: 'Ce compte de démonstration n’a pas de mot de passe. Choisissez-le plus bas sur cette page.', first: 'Aucun mot de passe n’a encore été choisi pour ce compte. Utilisez « Choisir mon mot de passe ».' }[result]
      }
    }
    setErrors(next)
    focusError(form.current)
  }
  return (
    <div>
      <form ref={form} noValidate onSubmit={(e) => void submit(e)} className="space-y-5">
        <FormError>{errors.form}</FormError>
        <Input label="E-mail" type="email" autoComplete="username" maxLength={160} value={email} onValue={setEmail} error={errors.email} />
        <PasswordInput label="Mot de passe" value={password} onValue={setPassword} error={errors.password} />
        <Submit busy={busy}>Se connecter</Submit>
      </form>
      <p className="mt-4 text-[0.95rem]">{tx('BHS ou votre organisation vous a déjà ajouté ?')} <Link to={`/espace-client/${FIRST}`} className="link">{tx('Choisir mon mot de passe')}</Link></p>
    </div>
  )
}

const TEXT: Record<Category, string> = {
  company: 'Pour gérer les séjours de vos collaborateurs',
  embassy: 'Pour organiser les séjours de votre délégation',
  patient: 'Pour un séjour proche d’un hôpital',
  family: 'Pour vos séjours personnels à Bruxelles',
}
function Profiles() {
  return <ul className="grid gap-3">{CATEGORIES.map((c) => <li key={c}><Link to={`/espace-client/${SIGN_UP}?profil=${c}`} className="flex min-h-16 items-center justify-between gap-4 rounded-xl border border-line bg-white px-4 py-2.5 transition-colors hover:border-champagne hover:bg-ivory/60"><span className="leading-snug"><span className="block font-semibold text-navy">{tx(CATEGORY_NAMES[c])}</span><span className="text-sm text-muted">{tx(TEXT[c])}</span></span><ArrowRight className="size-4 shrink-0 text-gold" strokeWidth={1.75} aria-hidden /></Link></li>)}</ul>
}

const ASK = 'Bonjour BHS, je n’arrive pas à me connecter à mon espace client.'
/** Without a server no password can be reset here, so this leads to people who can help. */
const Stuck = () => <p className="text-[0.95rem]">{tx('Mot de passe oublié ou problème de connexion ?')} <a href={waHref(tx(ASK))} target="_blank" rel="noopener noreferrer" className="link">{tx('Écrire à BHS')}</a> {tx('ou appelez le')} <a href={telHref(SITE.officePhone)} className="link whitespace-nowrap"><bdi dir="ltr">{SITE.officePhone}</bdi></a></p>

export function Entry() {
  return (
    <Shell>
      <div className="overflow-clip rounded-xl border border-line bg-white lg:grid lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <div className="p-5 sm:p-9">
          <h1 className="text-[2rem] sm:text-[2.4rem]">{tx('Votre espace client')}</h1>
          <p className="mb-7 mt-2 text-[1.05rem]">{tx('Demandez un hébergement, répondez à vos devis et retrouvez vos informations d’arrivée.')}</p>
          <SignIn />
          <div className="mt-7 border-t border-line pt-6"><h2 className="text-[1.35rem]">{tx('Première visite ?')}</h2><p className="mb-4 mt-1">{tx('Créez votre compte en deux étapes, avec votre e-mail et un mot de passe.')}</p><Link to={`/espace-client/${SIGN_UP}`} className={big('outline', 'w-full')}>{tx('Créer un compte')}</Link></div>
          <div className="mt-6"><Stuck /></div>
        </div>
        <Thumb id="brussels-grand-place" className="hidden h-full w-full lg:block" />
      </div>
      <DemoAccounts />
    </Shell>
  )
}

/** Samples, opened without a password. Accounts created by clients are never listed here. */
function DemoAccounts() {
  const [category, setCategory] = useState<Category>('company')
  const all = accounts().filter((a) => !a.client.own && a.client.category === category)
  return (
    <section className="mt-12" aria-labelledby="demo-title">
      <h2 id="demo-title" className="text-[1.5rem]">{tx('Comptes de démonstration')}</h2>
      <p className="mb-4 mt-1.5 max-w-3xl">{tx('Pour découvrir l’espace client sans créer de compte ni saisir de mot de passe. Ces clients sont fictifs.')}</p>
      <div role="group" aria-label={tx('Profil des comptes de démonstration')} className="grid grid-cols-2 gap-2 lg:grid-cols-4">{CATEGORIES.map((c) => <button key={c} type="button" aria-pressed={c === category} onClick={() => setCategory(c)} className={`min-h-16 rounded-xl border px-4 py-3 text-start text-[0.95rem] font-semibold leading-snug text-navy transition-colors ${c === category ? 'border-navy bg-champagne-soft' : 'border-line bg-white hover:border-champagne'}`}>{tx(CATEGORY_NAMES[c])}</button>)}</div>
      <div className="mt-5 grid items-start gap-4 md:grid-cols-2 lg:grid-cols-3">{[...new Map(all.map((a) => [a.client.id, a.client])).values()].map((client) => (
        <div key={client.id} className="overflow-clip rounded-xl border border-line bg-white">
          {isOrg(category) && <p className="border-b border-line bg-ivory/70 px-4 py-2.5 font-semibold text-navy">{client.fields.orgName}</p>}
          <ul className="p-1.5">{all.filter((a) => a.client.id === client.id).map((a) => {
            const s = accountStatus(a)
            return <li key={a.id}><button type="button" disabled={s !== 'active'} onClick={() => enter(a.id)} className="flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-start transition-colors enabled:hover:bg-champagne-soft disabled:opacity-60"><Avatar name={a.name} /><span className="min-w-0 leading-snug"><span className="block text-[0.95rem] font-semibold text-navy">{a.name}</span><span className="text-sm text-muted">{tx(roleName(a))}{s !== 'active' && `${tx(', ')}${tx(ACCOUNT_NAMES[s]).toLowerCase()}`}</span></span></button></li>
          })}</ul>
        </div>
      ))}</div>
    </section>
  )
}

const Back = ({ to, children }: { to: string; children: string }) => <Link to={to} className="mb-4 inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-navy hover:underline"><ArrowLeft className="size-4" strokeWidth={1.75} aria-hidden />{tx(children)}</Link>

export function CreateAccount() {
  const [params] = useSearchParams()
  const category = CATEGORIES.find((c) => c === params.get('profil'))
  return (
    <Shell narrow>
      <Back to={category ? `/espace-client/${SIGN_UP}` : '/espace-client'}>{category ? 'Changer de profil' : 'Retour à la connexion'}</Back>
      <h1 className="text-[2rem]">{tx('Créer un compte')}</h1>
      <p className="mt-2 text-sm text-muted">{tx(category ? 'Étape 2 sur 2' : 'Étape 1 sur 2')}</p>
      <p className="mb-6 mt-1 text-[1.05rem]">{category ? <>{tx('Profil')}{colon()}<strong className="font-semibold text-navy">{tx(CATEGORY_NAMES[category])}</strong></> : tx('Pour qui organisez-vous des séjours ?')}</p>
      {category ? <SignUpForm key={category} category={category} /> : <Profiles />}
    </Shell>
  )
}

const ORG_KEYS = ['orgName', 'orgType', 'country', 'language']
function SignUpForm({ category }: { category: Category }) {
  const org = isOrg(category)
  const about = org ? SECTIONS.org.fields.filter((f) => ORG_KEYS.includes(f.key)) : SECTIONS.person.fields
  const reach = org ? SECTIONS.contact.fields : SECTIONS.reach.fields
  const form = useForm([...about, ...reach].map((f) => (f.required || f.type === 'select' ? f : { ...f, label: optional(f.label) })), { language: 'Français', contactWay: 'E-mail', ...(category === 'embassy' && { orgType: 'Ambassade' }), ...(category === 'company' && { orgType: 'Entreprise' }) })
  const secret = useNewPassword()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string>()
  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    secret.show()
    setError(undefined)
    const v = form.validate({ ...secret.errors, ...(emailTaken(form.values.email ?? '') && { email: 'Un compte utilise déjà cette adresse. Connectez-vous, ou choisissez-en une autre.' }) })
    if (!v) return
    if (!canHash()) return setError(NO_HASH)
    setBusy(true)
    const result = await signUp(category, v, secret.password)
    if (result === 'ok') return
    setBusy(false)
    setError(result === 'taken' ? 'Un compte utilise déjà cette adresse. Connectez-vous, ou choisissez-en une autre.' : STORE_FULL)
  }
  const grid = 'grid gap-5 sm:grid-cols-2'
  return (
    <form noValidate onSubmit={(e) => void submit(e)} className="grid gap-5">
      <Panel title={org ? 'Votre organisation' : 'Vos informations'}><div className={grid}>{form.inputs.slice(0, about.length)}</div></Panel>
      <Panel title={org ? 'Vous' : 'Vos coordonnées'} note={org ? 'Vous serez l’administrateur du compte. Vous pourrez ensuite ajouter vos collègues.' : undefined}><div className={grid}>{form.inputs.slice(about.length)}</div></Panel>
      <Panel title="Votre mot de passe" note="Vous vous connecterez avec votre e-mail et ce mot de passe."><div className={grid}>{secret.inputs}</div></Panel>
      <FormError>{error}</FormError>
      <Submit busy={busy}>Créer mon compte</Submit>
      <DemoNote />
    </form>
  )
}

export function FirstLogin() {
  const [email, setEmail] = useState('')
  const [errors, setErrors] = useState<{ email?: string; form?: string }>({})
  const [busy, setBusy] = useState(false)
  const secret = useNewPassword()
  const form = useRef<HTMLFormElement>(null)
  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    secret.show()
    const next: typeof errors = EMAIL.test(email.trim()) ? {} : { email: 'Indiquez une adresse e-mail valide.' }
    if (!next.email && !Object.keys(secret.errors).length) {
      if (!canHash()) next.form = NO_HASH
      else {
        setBusy(true)
        const result = await firstLogin(email, secret.password)
        if (result === 'ok') return
        setBusy(false)
        next.form = result === 'full' ? STORE_FULL : 'Aucun accès n’attend de mot de passe pour cette adresse. Vérifiez l’adresse, ou connectez-vous si vous avez déjà un mot de passe.'
      }
    }
    setErrors(next)
    focusError(form.current)
  }
  return (
    <Shell narrow>
      <Back to="/espace-client">Retour à la connexion</Back>
      <h1 className="text-[2rem]">{tx('Choisir mon mot de passe')}</h1>
      <p className="mb-6 mt-2">{tx('Indiquez l’adresse e-mail donnée à BHS ou à votre organisation, puis choisissez votre mot de passe.')}</p>
      <form ref={form} noValidate onSubmit={(e) => void submit(e)} className="grid gap-5">
        <FormError>{errors.form}</FormError>
        <Panel><div className="grid gap-5"><Input label="E-mail" type="email" autoComplete="username" maxLength={160} value={email} onValue={setEmail} error={errors.email} />{secret.inputs}</div></Panel>
        <Submit busy={busy}>Activer mon accès</Submit>
        <DemoNote />
      </form>
    </Shell>
  )
}
