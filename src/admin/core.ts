import { useSyncExternalStore } from 'react'
import { DEMO_PASSWORD } from '../cms/demo'
import type { DocId, DocValue, LogEntry, Perm, Role, User } from '../cms/model'
import { getDoc, getState, SESSION, update, type Doc } from '../cms/store'
import { contentChanged, contentVersion, subscribeContent } from '../cms/signal'
import { LANGS } from '../i18n/dicts'
import { docTitle as title } from './fields'
import { inEnglish, tx } from './i18n'
import { STATUS_NAMES } from './roles'

/** Re-renders after any change to content, users, media or log. */
export const useCms = () => {
  useSyncExternalStore(subscribeContent, contentVersion)
  return getState()
}

/* ---------- session (a simulation: it protects nothing) ---------- */
export function currentUser(): User | undefined {
  try {
    const id = sessionStorage.getItem(SESSION) ?? localStorage.getItem(SESSION)
    return getState().users.find((u) => u.id === id && u.active)
  } catch {
    return undefined
  }
}
export function login(email: string, password: string, remember: boolean): 'ok' | 'wrong' | 'inactive' {
  const user = getState().users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase())
  if (!user || password !== DEMO_PASSWORD) return 'wrong'
  if (!user.active) return 'inactive'
  ;(remember ? localStorage : sessionStorage).setItem(SESSION, user.id)
  update((s) => ({ ...s, users: s.users.map((u) => (u.id === user.id ? { ...u, lastLogin: new Date().toISOString() } : u)) }))
  contentChanged()
  return 'ok'
}
export function logout() {
  sessionStorage.removeItem(SESSION)
  localStorage.removeItem(SESSION)
  contentChanged()
}
/** Demo: continue as the first active account with this role. The page stays open, so its access can be compared. */
export const accountFor = (role: Role) => getState().users.find((u) => u.role === role && u.active)
export function switchRole(role: Role) {
  const user = accountFor(role)
  if (!user) return
  ;(localStorage.getItem(SESSION) ? localStorage : sessionStorage).setItem(SESSION, user.id)
  contentChanged()
}
export const can = (perm?: Perm, user = currentUser()) => !perm || !!user?.perms.includes(perm)

/** People see the log of the sections they can open. Enquiry entries contain guest names. */
const LOG_PERM: Record<string, Perm> = { Properties: 'properties', Categories: 'categories', Enquiries: 'enquiries', Clients: 'clients', 'Media library': 'media', 'Website content': 'content', Translations: 'translations', Users: 'users', Settings: 'settings', Partners: 'partners' }
export function visibleLog() {
  const me = currentUser()
  // Client entries name members, quotes and invoices: only roles with full access to the profiles read them all
  return getState().log.filter((l) => can(LOG_PERM[l.module]) && (l.module !== 'Clients' || me?.role === 'super' || me?.role === 'reservations' || l.user === me?.name) && (l.module !== 'Partners' || me?.role === 'super' || me?.role === 'property' || (me?.role === 'reservations' && l.user === me.name)))
}

const docTitle = (id: DocId, value?: DocValue) => inEnglish(() => title(id, value))
/** What an entry is about, in the language of the reader. Names stay as they are. */
export function logTarget({ target }: LogEntry) {
  const draft = target.endsWith(' (draft)')
  const [, name, status] = target.replace(/ \(draft\)$/, '').match(/^(.*?)(?:: ([^:]+))?$/)!
  const text = status && Object.values(STATUS_NAMES).includes(status) ? tx('{name}: {status}', { name: tx(name), status: tx(status) }) : tx(target.replace(/ \(draft\)$/, ''))
  return draft ? tx('{name} (draft)', { name: text }) : text
}

/* ---------- actions: each one is logged ---------- */
export const newId = () => Math.random().toString(36).slice(2, 9)
export const entry = (action: string, module: string, target: string): LogEntry => ({ id: newId(), user: currentUser()?.name ?? '', action, module, target, at: new Date().toISOString() })
type State = ReturnType<typeof getState>
const logged = (s: State, e: LogEntry): State => ({ ...s, log: [e, ...s.log].slice(0, 400) })
export const addLog = (action: string, module: string, target: string) => update((s) => logged(s, entry(action, module, target)))
export const change = (action: string, module: string, target: string, fn: (s: State) => State) => update((s) => logged(fn(s), entry(action, module, target)))

export const moduleOf = (id: DocId) => (id.startsWith('property:') ? 'Properties' : id.startsWith('category:') ? 'Categories' : id === 'settings' ? 'Settings' : 'Website content')
const KIND: Record<string, string> = { Properties: 'Property', Categories: 'Category', Settings: 'Settings', 'Website content': 'Page' }

/** A text changed in one language is flagged for a check in the others, unless they changed too. */
function withReview(before: DocValue | undefined, next: DocValue): DocValue {
  const review = structuredClone(next.review ?? {})
  const changed = LANGS.map((l) => new Set([...Object.keys(next.texts[l] ?? {}), ...Object.keys(before?.texts[l] ?? {})].filter((k) => next.texts[l]?.[k] !== before?.texts[l]?.[k])))
  LANGS.forEach((_, i) => changed[i].forEach((key) => LANGS.forEach((other, j) => {
    const list = new Set(review[other])
    if (changed[j].has(key)) list.delete(key)
    else if (before) list.add(key)
    review[other] = [...list]
  })))
  return { ...next, review }
}
const put = (s: State, id: DocId, patch: object): State => ({ ...s, docs: { ...s.docs, [id]: { ...s.docs[id], deleted: false, ...patch, updatedAt: new Date().toISOString(), updatedBy: currentUser()?.name } } })

export function saveDraft(id: DocId, value: DocValue, translation = false) {
  const doc = getDoc(id)
  const next = withReview(doc?.value, value)
  const module = translation ? 'Translations' : moduleOf(id)
  return change(translation ? 'Translation edited' : doc ? `${KIND[moduleOf(id)]} updated` : `${KIND[moduleOf(id)]} added`, module, `${docTitle(id, next)} (draft)`, (s) => put(s, id, { draft: next }))
}
export function publish(id: DocId, value?: DocValue) {
  const doc = getDoc(id)
  const next = value ? withReview(doc?.value, value) : doc?.value
  return !!next && change(`${KIND[moduleOf(id)]} published`, moduleOf(id), docTitle(id, next), (s) => put(s, id, { published: next, draft: undefined, publishedAt: new Date().toISOString() }))
}
export const discardDraft = (id: DocId) => change('Draft discarded', moduleOf(id), docTitle(id), (s) => put(s, id, { draft: undefined }))
export const removeDocs = (ids: DocId[]) => change(`${KIND[moduleOf(ids[0])]} deleted`, moduleOf(ids[0]), docTitle(ids[0]), (s) => ids.reduce((x, id) => put(x, id, { deleted: true, draft: undefined }), s))
/** Takes effect at once. The rest of a waiting draft stays a draft. */
export function setActive(doc: Doc<{ active: boolean }>, active: boolean) {
  const set = (v?: DocValue<{ active: boolean }>) => v && { ...v, data: { ...v.data, active } }
  return change(active ? 'Activated' : 'Deactivated', moduleOf(doc.id), docTitle(doc.id), (s) => put(s, doc.id, { draft: set(doc.draft), published: set(doc.published) }))
}
