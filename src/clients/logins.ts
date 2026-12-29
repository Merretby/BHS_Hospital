import { accountEmail, accounts, accountStatus, currentAccount, enter, type Account } from './portal'
import { isOrg, type Category, type Login } from './model'
import { addEvent, mutate, newClient, rawDb } from './store'

/**
 * Accounts that clients create themselves. Demo only: the check runs in this browser and protects nothing.
 * The password is never stored, only a salted hash, and no View contains it.
 */
export const MIN_PASSWORD = 8
/** Browsers offer the hash function only on https and localhost. */
export const canHash = () => !!globalThis.crypto?.subtle
const hex = (b: Uint8Array) => [...b].map((x) => x.toString(16).padStart(2, '0')).join('')
async function hash(password: string, salt: string) {
  const enc = new TextEncoder()
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits'])
  return hex(new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(salt), iterations: 210_000 }, key, 256)))
}
export async function makeLogin(password: string): Promise<Login> {
  const salt = hex(crypto.getRandomValues(new Uint8Array(16)))
  return { salt, hash: await hash(password, salt) }
}
export const fits = async (l: Login | undefined, password: string) => !!l && (await hash(password, l.salt)) === l.hash
const matches = (id: string, password: string) => fits(rawDb().logins?.[id], password)

const byEmail = (email: string) => accounts().filter((a) => accountEmail(a).toLowerCase() === email.trim().toLowerCase())
export const emailTaken = (email: string, except?: string) => byEmail(email).some((a) => a.id !== except)
const hasLogin = (a: Account) => !!rawDb().logins?.[a.id]

export type SignIn = 'ok' | 'wrong' | 'demo' | 'first'
export async function signIn(email: string, password: string): Promise<SignIn> {
  const found = byEmail(email)
  for (const a of found) if (await matches(a.id, password)) { enter(a.id); return 'ok' }
  if (found.some(hasLogin) || !found.length) return 'wrong'
  return found.some((a) => a.client.own) ? 'first' : 'demo'
}

export async function signUp(category: Category, values: Record<string, string>, password: string): Promise<'ok' | 'taken' | 'full'> {
  const login = await makeLogin(password)
  if (emailTaken(values.email)) return 'taken'
  let id = ''
  const ok = mutate((d) => {
    const { client } = newClient(d, category, values)
    id = isOrg(category) ? client.mainId! : client.id
    d.logins = { ...d.logins, [id]: login }
    addEvent(d, client.id, 'signedUp', `${values.firstName} ${values.lastName}`)
  })
  if (ok) enter(id)
  return ok ? 'ok' : 'full'
}

/** For someone added by BHS or by their organisation. Without a server, no e-mail can prove who is asking. */
export async function firstLogin(email: string, password: string): Promise<'ok' | 'none' | 'full'> {
  const a = byEmail(email).find((x) => x.client.own && !hasLogin(x) && accountStatus(x) !== 'suspended')
  if (!a) return 'none'
  const login = await makeLogin(password)
  const ok = mutate((d) => {
    d.logins = { ...d.logins, [a.id]: login }
    const m = d.members.find((x) => x.id === a.id)
    if (m?.status === 'invited') m.status = 'active'
  })
  if (ok) enter(a.id)
  return ok ? 'ok' : 'full'
}

export async function changePassword(old: string, next: string): Promise<'ok' | 'wrong' | 'full'> {
  const a = currentAccount()
  if (!a || !(await matches(a.id, old))) return 'wrong'
  const login = await makeLogin(next)
  return mutate((d) => { d.logins = { ...d.logins, [a.id]: login } }) ? 'ok' : 'full'
}
