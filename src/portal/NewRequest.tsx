import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowLeft, Check, CircleAlert, CircleCheck, MessagesSquare, Minus, Plus } from 'lucide-react'
import { count, tx } from '../admin/i18n'
import { Thumb } from '../admin/photos'
import { Area, Tick, useUi } from '../admin/ui'
import type { Tier } from '../cms/model'
import { checkStay, draftOf, stayOf, tiersFor, TravellerForm, type StayDraft } from '../clients/forms'
import { propertyName, propertyOptions, propertyPhoto, isHotel, STORE_FULL } from '../clients/parts'
import { allowed, portalDo } from '../clients/portal'
import { day, fullName, NO_MEDICAL, TIER_FR } from '../clients/schema'
import { nextId } from '../clients/store'
import { Calendar } from '../components/Calendar'
import { useMediaQuery } from '../hooks/useMediaQuery'
import { nightsBetween } from '../utils/dates'
import { big, colon, list, optional, Title, type Screen } from './kit'
import { STEPS as PROGRESS } from './stays'

const STEPS = ['Le logement', 'Les dates', 'Les voyageurs', 'Vérification'] as const
const FIELDS: (keyof StayDraft)[][] = [['property', 'tier'], ['checkIn', 'checkOut'], ['guests', 'rooms'], []]
const KEY = 'bhs.portal-draft'
/** An unfinished request survives a visit to another page of this tab. */
const saved = (id: string): StayDraft | undefined => { try { const d = JSON.parse(sessionStorage.getItem(KEY) ?? 'null') as { id: string; s: StayDraft } | null; return d?.id === id ? d.s : undefined } catch { return undefined } }
const ADVICE = '?'

const Problem = ({ children }: { children?: string }) => (children ? <p role="alert" className="mt-3 flex items-center gap-2 font-semibold text-error"><CircleAlert className="size-5 shrink-0" strokeWidth={1.75} aria-hidden />{tx(children)}</p> : null)
function Count({ label, hint, value, min = 1, onValue }: { label: string; hint?: string; value: number; min?: number; onValue: (n: number) => void }) {
  const btn = 'grid size-12 place-items-center rounded-lg border border-edge bg-white text-navy transition-colors enabled:hover:border-navy disabled:opacity-35'
  return (
    <div role="group" aria-label={tx(label)} className="flex items-center justify-between gap-4 rounded-xl border border-line px-4 py-3">
      <span><span className="block font-semibold text-navy">{tx(label)}</span>{hint && <span className="text-sm text-muted">{tx(hint)}</span>}</span>
      <span className="flex items-center gap-1"><button type="button" className={btn} disabled={value <= min} aria-label={tx('Moins')} onClick={() => onValue(value - 1)}><Minus className="size-5" strokeWidth={1.75} /></button><output className="w-10 text-center text-xl font-semibold tabular-nums text-navy">{value}</output><button type="button" className={btn} disabled={value >= 99} aria-label={tx('Plus')} onClick={() => onValue(value + 1)}><Plus className="size-5" strokeWidth={1.75} /></button></span>
    </div>
  )
}

/** One question per screen. It asks for the same things as the form of the BHS team, never for a payment or a passport. */
export function NewRequest({ a, v }: Screen) {
  const { toast } = useUi()
  const go = useNavigate()
  const [params] = useSearchParams()
  const edit = params.get('modifier')
  const request = v.requests?.find((r) => r.id === edit && (r.status === 'new' || r.status === 'review'))
  const [s, set] = useState<StayDraft>(() => {
    if (request) return { ...draftOf(request), property: request.property || ADVICE }
    const self = v.travellers?.find((t) => t.self)
    return saved(a.id) ?? { ...draftOf(), ...(self && { travellerIds: [self.id] }), tier: (v.fields.tier as Tier) || 'one' }
  })
  const [step, setStep] = useState(0)
  const [tried, setTried] = useState(false)
  const [adding, setAdding] = useState(false)
  const [done, setDone] = useState('')
  const top = useRef<HTMLHeadingElement>(null)
  const first = useRef(true)
  const kind = useRef<HTMLFieldSetElement>(null)
  const wide = useMediaQuery('(min-width: 768px)')
  useEffect(() => { if (!request && !done) sessionStorage.setItem(KEY, JSON.stringify({ id: a.id, s })) }, [s, request, done, a.id])
  useEffect(() => { if (first.current) { first.current = false; return } window.scrollTo({ top: 0, behavior: 'instant' }); top.current?.focus({ preventScroll: true }) }, [step, done])

  const errors = checkStay(s, !!request && request.checkIn === s.checkIn)
  const wrong = (n: number) => FIELDS[n].map((k) => errors[k]).find(Boolean)
  const to = (n: number) => { setTried(false); setStep(n) }
  const next = () => (wrong(step) ? setTried(true) : to(step + 1))
  const save = () => {
    const bad = FIELDS.findIndex((_, n) => wrong(n))
    if (bad >= 0) { setStep(bad); return setTried(true) }
    let id = request?.id ?? ''
    const stay = { ...stayOf(s), property: s.property === ADVICE ? '' : s.property }
    const ok = portalDo(a, 'requests', request ? 'requestUpdated' : 'requestCreated', id, (d, c) => {
      if (request) Object.assign(d.requests.find((r) => r.id === id)!, stay)
      else { id = nextId('DEM', d.requests); d.requests.push({ id, clientId: c.id, createdAt: new Date().toISOString(), requesterId: a.member?.id, status: 'new', ...stay }) }
      return id
    })
    if (!ok) return toast(STORE_FULL, true)
    if (request) { toast('Demande modifiée.'); return go('/espace-client/sejours') }
    sessionStorage.removeItem(KEY)
    setDone(id)
  }
  if (edit && !request) return <Navigate to="/espace-client/sejours" replace />

  if (done) return (
    <div className="mx-auto max-w-2xl rounded-xl border border-line bg-white p-6 sm:p-9">
      <CircleCheck className="size-12 text-[#2f7a4f]" strokeWidth={1.25} aria-hidden />
      <h1 ref={top} tabIndex={-1} className="mt-4 text-[1.9rem] outline-none">{tx('Votre demande est enregistrée')}</h1>
      <p className="mt-2 text-[1.05rem]">{tx('Référence : {id}. Votre logement n’est pas encore réservé.', { id: done })}</p>
      <h2 className="mt-7 text-[1.25rem]">{tx('Et maintenant ?')}</h2>
      <NextSteps />
      <div className="mt-7 flex flex-wrap gap-2"><Link to="/espace-client/sejours" className={big('primary')}>{tx('Suivre ma demande')}</Link><Link to="/espace-client" className={big()}>{tx('Retour à l’accueil')}</Link></div>
    </div>
  )

  const travellers = v.travellers ?? []
  const nights = nightsBetween(s.checkIn, s.checkOut)
  const people = travellers.filter((t) => s.travellerIds.includes(t.id))
  const options = propertyOptions()
  const place = s.property === ADVICE ? tx('BHS me conseille un logement') : s.property ? propertyName(s.property) : ''
  const choose = (property: string) => { const list = tiersFor(property === ADVICE ? '' : property); set({ ...s, property, tier: list.includes(s.tier) ? s.tier : list[0] }); /* On a phone the next question is far below */ if (!wide) requestAnimationFrame(() => kind.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })) }
  const card = (on: boolean) => `flex min-h-20 cursor-pointer items-center gap-3.5 rounded-xl border p-2.5 pe-4 transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-gold ${on ? 'border-navy bg-champagne-soft/60 ring-1 ring-navy' : 'border-line bg-white hover:border-champagne'}`
  const radio = (value: string, name: string, sub: string, photo: ReactNode) => <label key={value} className={card(s.property === value)}><input type="radio" name="property" className="sr-only" checked={s.property === value} onChange={() => choose(value)} />{photo}<span className="min-w-0 flex-1 leading-snug"><span className="block font-semibold text-navy">{name}</span><span className="text-sm text-muted">{sub}</span></span>{s.property === value && <Check className="size-5 shrink-0 text-navy" strokeWidth={2} aria-hidden />}</label>
  const problem = tried ? wrong(step) : undefined
  const line = (label: string, value: ReactNode, n: number) => <div className="flex items-start justify-between gap-4 border-t border-line py-4"><div className="min-w-0"><dt className="text-sm text-muted">{tx(label)}</dt><dd className="mt-0.5 text-[1.05rem] text-navy">{value}</dd></div><button type="button" className="link min-h-11 shrink-0" aria-label={`${tx('Modifier')}${colon()}${tx(label)}`} onClick={() => to(n)}>{tx('Modifier')}</button></div>

  return (
    <div className="mx-auto max-w-3xl">
      <Title title={request ? tx('Modifier la demande {id}', { id: request.id }) : 'Demander un hébergement'} />
      <ol className="mb-5 grid grid-cols-4 gap-1.5" aria-label={tx('Étapes')}>{STEPS.map((t, i) => <li key={t} aria-current={i === step ? 'step' : undefined}><span className={`block h-1.5 rounded-full ${i <= step ? 'bg-navy' : 'bg-line'}`} /><span className={`mt-1.5 block text-sm leading-snug max-sm:sr-only ${i === step ? 'font-semibold text-navy' : 'text-muted'}`}>{i + 1}. {tx(t)}</span></li>)}</ol>
      <div className="rounded-xl border border-line bg-white p-5 sm:p-7">
        <p className="text-sm text-muted sm:hidden">{tx('Étape {n} sur 4', { n: step + 1 })}</p>
        <h2 ref={top} tabIndex={-1} className="text-[1.55rem] outline-none">{tx(['Où souhaitez-vous séjourner ?', 'Quand souhaitez-vous venir ?', 'Qui va voyager ?', 'Vérifiez votre demande'][step])}</h2>
        {step === 0 && <>
          <p className="mt-1">{tx('Choisissez un logement. Si vous hésitez, laissez BHS vous conseiller.')}</p>
          <Problem>{problem}</Problem>
          <fieldset className="mt-5"><legend className="sr-only">{tx('Logement')}</legend><div className="grid gap-3 sm:grid-cols-2">
            {radio(ADVICE, tx('Je ne sais pas encore'), tx('BHS me conseille un logement'), <span className="grid h-16 w-20 shrink-0 place-items-center rounded-lg bg-champagne-soft"><MessagesSquare className="size-6 text-gold" strokeWidth={1.5} aria-hidden /></span>)}
            {options.map(([slug, name]) => radio(slug, name, tx(isHotel(slug) ? 'Hôtel' : 'Appartement avec services'), <Thumb id={propertyPhoto(slug)} className="h-16 w-20 shrink-0 rounded-lg" />))}
          </div></fieldset>
          {s.property && <fieldset ref={kind} className="mt-7"><legend className="label !text-base">{tx('Quel type de logement ?')}</legend><div className="flex flex-wrap gap-2">{tiersFor(s.property === ADVICE ? '' : s.property).map((t) => <label key={t} className={`inline-flex min-h-12 cursor-pointer items-center rounded-lg border px-4 font-semibold text-navy transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-gold ${s.tier === t ? 'border-navy bg-champagne-soft/60 ring-1 ring-navy' : 'border-edge hover:border-navy'}`}><input type="radio" name="tier" className="sr-only" checked={s.tier === t} onChange={() => set({ ...s, tier: t })} />{tx(TIER_FR[t])}</label>)}</div></fieldset>}
        </>}
        {step === 1 && <>
          <p className="mt-1">{tx('Touchez le jour d’arrivée, puis le jour de départ. BHS vérifie ensuite si le logement est libre.')}</p>
          <p className="mt-4 rounded-lg bg-ivory px-4 py-3 text-navy" aria-live="polite">{s.checkIn ? <><strong className="font-semibold">{s.checkOut ? tx('Du {from} au {to}', { from: day(s.checkIn), to: day(s.checkOut) }) : tx('Arrivée le {date}', { date: day(s.checkIn) })}</strong>{s.checkOut ? ` (${count('night', nights)})` : `. ${tx('Choisissez maintenant le jour de départ.')}`}</> : tx('Aucune date choisie')}</p>
          <Problem>{problem}</Problem>
          <div className="mt-7"><Calendar quiet checkIn={s.checkIn} checkOut={s.checkOut} months={wide ? 2 : 1} onChange={(checkIn, checkOut) => set({ ...s, checkIn, checkOut })} /></div>
        </>}
        {step === 2 && <>
          <p className="mt-1">{tx('Cochez les personnes déjà enregistrées. Vous pouvez aussi indiquer seulement leur nombre et donner les noms plus tard.')}</p>
          <Problem>{problem}</Problem>
          {travellers.length > 0 && <fieldset className="mt-5"><legend className="label !text-base">{tx('Voyageurs enregistrés')}</legend><div className="grid gap-x-6 rounded-xl border border-line px-4 py-2 sm:grid-cols-2">{travellers.map((t) => <Tick key={t.id} label={<span className="py-1.5 text-base">{fullName(t)}{t.self || (t.memberId && t.memberId === a.member?.id) ? ` ${tx('(vous)')}` : ''}</span>} checked={s.travellerIds.includes(t.id)} onChange={(on) => { const ids = travellers.map((x) => x.id).filter((id) => (id === t.id ? on : s.travellerIds.includes(id))); set({ ...s, travellerIds: ids, guests: String(Math.max(+s.guests || 1, ids.length)) }) }} />)}</div></fieldset>}
          {allowed(a, 'travellers') && <button type="button" className="link mt-2 inline-flex min-h-11 items-center gap-2" onClick={() => setAdding(true)}><Plus className="size-4" strokeWidth={2} aria-hidden />{tx('Ajouter une personne')}</button>}
          <div className="mt-4 grid gap-3 sm:grid-cols-2"><Count label="Nombre de voyageurs" value={+s.guests || 1} min={Math.max(1, s.travellerIds.length)} onValue={(n) => set({ ...s, guests: String(n) })} /><Count label={isHotel(s.property) ? 'Nombre de chambres' : 'Nombre de logements'} value={+s.rooms || 1} onValue={(n) => set({ ...s, rooms: String(n) })} /></div>
          <div className="mt-6"><Area label={optional('Un besoin particulier ?')} value={s.ops} maxLength={600} hint={`${tx('Par exemple : ascenseur, lits séparés, arrivée tardive.')} ${tx(NO_MEDICAL)}`} onValue={(ops) => set({ ...s, ops })} /></div>
        </>}
        {step === 3 && <>
          <p className="mt-1">{tx('Relisez, puis envoyez votre demande. Vous pouvez encore tout modifier.')}</p>
          <dl className="mt-5 border-b border-line">
            {line('Logement', <>{place}<span className="block text-base text-muted">{tx(TIER_FR[s.tier])}{+s.rooms > 1 && ` × ${s.rooms}`}</span></>, 0)}
            {line('Dates', <>{tx('Du {from} au {to}', { from: day(s.checkIn), to: day(s.checkOut) })}<span className="block text-base text-muted">{count('night', nights)}</span></>, 1)}
            {line('Voyageurs', <>{count('person', +s.guests)}<span className="block text-base text-muted">{list(people.map(fullName)) || tx('Noms à compléter plus tard')}</span></>, 2)}
            {s.ops.trim() && line('Besoin particulier', <span className="whitespace-pre-line break-words" dir="auto">{s.ops}</span>, 2)}
          </dl>
          <p className="mt-5 rounded-lg bg-champagne-soft px-4 py-3 text-navy">{tx('Cette demande ne réserve pas le logement et ne vous engage pas. Votre réservation est confirmée lorsque vous recevez la confirmation écrite de BHS.')}</p>
        </>}
        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5">
          {step ? <button type="button" className={big()} onClick={() => to(step - 1)}><ArrowLeft className="size-5" strokeWidth={1.75} aria-hidden />{tx('Retour')}</button> : <Link to="/espace-client/sejours" className={big()} onClick={() => sessionStorage.removeItem(KEY)}>{tx('Annuler')}</Link>}
          <button type="button" className={big('primary', 'max-sm:flex-1')} onClick={step < 3 ? next : save}>{tx(step < 3 ? 'Continuer' : request ? 'Enregistrer les modifications' : 'Envoyer la demande')}</button>
        </div>
      </div>
      {adding && <TravellerForm org={!!a.member} onClose={() => setAdding(false)} onSave={(change, name) => {
        const before = new Set(travellers.map((t) => t.id))
        let id = ''
        const ok = portalDo(a, 'travellers', 'travellerAdded', name, (d, c) => { const out = change(d, c); id = d.travellers.find((t) => t.clientId === c.id && !before.has(t.id))?.id ?? ''; return out })
        if (ok && id) set((x) => ({ ...x, travellerIds: [...x.travellerIds, id], guests: String(Math.max(+x.guests || 1, x.travellerIds.length + 1)) }))
        return ok
      }} />}
    </div>
  )
}

/** The way to a confirmed stay, said the same way everywhere. */
export function NextSteps({ from = 1 }: { from?: number }) {
  const text = ['Vous envoyez une demande : le logement, les dates et les voyageurs.', 'BHS étudie votre demande et prépare un devis.', 'Vous recevez le devis dans cet espace.', 'Vous acceptez ou refusez le devis.', 'BHS confirme par écrit. Votre séjour est alors réservé.']
  return <ol className="mt-3 space-y-3">{text.slice(from).map((t, i) => <li key={t} className="flex gap-3.5"><span className="grid size-8 shrink-0 place-items-center rounded-full bg-champagne-soft font-semibold text-navy" aria-hidden>{i + 1}</span><span className="pt-0.5"><span className="sr-only">{tx(PROGRESS[i + from])}{colon()}</span>{tx(t)}</span></li>)}</ol>
}
