import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Eye, EyeOff } from 'lucide-react'
import { DEMO_PASSWORD, DEMO_USERS } from '../cms/demo'
import { tx } from './i18n'
import { login } from './core'
import { LangMenu } from './Layout'
import { ROLE_INFO } from './roles'
import { Img } from '../components/ui'
import { abtn, IconBtn, Input, Tick } from './ui'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [remember, setRemember] = useState(false)
  const [errors, setErrors] = useState<{ email?: string; password?: string; form?: string }>({})
  const form = useRef<HTMLFormElement>(null)

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const next: typeof errors = {}
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) next.email = 'Enter your email address, such as name@example.com.'
    if (!password) next.password = 'Enter your password.'
    if (!next.email && !next.password) {
      const result = login(email, password, remember)
      if (result === 'ok') return
      next.form = result === 'inactive' ? 'This account is inactive. Ask a Super Admin to activate it.' : 'The email address or the password is not correct.'
    }
    setErrors(next)
    requestAnimationFrame(() => form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus())
  }

  return (
    <main data-admin className="relative grid min-h-dvh lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <title>{tx('Sign in | BHS admin')}</title>
      <div className="absolute end-4 top-4 z-10 rounded-lg lg:end-auto lg:start-4"><LangMenu className="end-0 lg:end-auto lg:start-0" /></div>
      <div className="flex flex-col justify-center px-5 pb-10 pt-20 sm:px-12 xl:px-24">
        <div className="mx-auto w-full max-w-md">
          <img src="/brand/bhs-logo.png" alt="BHS Hospitality" width={285} height={119} className="h-14 w-auto" />
          <h1 className="mt-8 text-[2rem]">{tx('Website administration')}</h1>
          <p className="mt-2">{tx('Sign in to manage the BHS Hospitality website.')}</p>
          <form ref={form} onSubmit={submit} noValidate className="mt-7 space-y-5">
            {errors.form && <p role="alert" className="rounded-lg border border-error/40 bg-white px-4 py-3 text-[0.95rem] text-error">{tx(errors.form)}</p>}
            <Input label="Email" type="email" name="email" autoComplete="username" value={email} onValue={setEmail} error={errors.email} />
            <div className="relative">
              <Input label="Password" type={show ? 'text' : 'password'} name="password" autoComplete="current-password" value={password} onValue={setPassword} error={errors.password} className="pe-12" />
              <IconBtn label={show ? 'Hide password' : 'Show password'} aria-pressed={show} className="absolute end-1 top-[1.95rem]" onClick={() => setShow(!show)}>{show ? <EyeOff className="size-5" strokeWidth={1.5} /> : <Eye className="size-5" strokeWidth={1.5} />}</IconBtn>
            </div>
            <Tick label="Remember me on this device" checked={remember} onChange={setRemember} />
            <button type="submit" className={abtn('primary', 'min-h-12 w-full text-base')}>{tx('Sign in')}</button>
          </form>
          <section className="mt-8 border-t border-line pt-6 text-[0.95rem]">
            <h2 className="font-sans text-base font-semibold">{tx('Demo accounts')}</h2>
            <p className="mt-1">{tx('Password for all of them:')} <code className="rounded bg-champagne-soft px-1.5 py-0.5 text-navy">{DEMO_PASSWORD}</code></p>
            <ul className="mt-3 grid gap-2 sm:grid-cols-2">{DEMO_USERS.map((u) => <li key={u.id}><button type="button" className="h-full w-full rounded-lg border border-line bg-white px-3 py-2 text-start leading-snug text-navy transition-colors hover:border-navy" onClick={() => { setEmail(u.email); setPassword(DEMO_PASSWORD); setErrors({}) }}><span className="block text-sm font-semibold">{tx(ROLE_INFO[u.role].name)}</span><span className="block truncate text-[0.8rem] text-muted">{u.email}</span></button></li>)}</ul>
            <p className="mt-3 text-sm text-muted">{tx('Choose an account to fill in the form. This sign-in is a simulation in your browser. It does not protect real data.')}</p>
          </section>
          <p className="mt-6 text-sm"><Link to="/" className="link">{tx('Back to the website')}</Link></p>
        </div>
      </div>
      <div className="sticky top-0 h-dvh p-4 ps-0 max-lg:hidden"><div className="relative size-full overflow-hidden rounded-2xl"><Img id="living-kitchen" alt="" eager sizes="55vw" className="absolute inset-0 size-full" /></div></div>
    </main>
  )
}
