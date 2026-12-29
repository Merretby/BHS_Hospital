import { Bell, Brush, Building2, Dumbbell, KeyRound, MapPin, Shirt, Sparkles, SquareParking, Wifi, type LucideIcon } from 'lucide-react'
import type { Detail, Place, ServiceId, Status } from '../../data/details'
import { useI18n } from '../../i18n'
import type { Kind } from '../../types'
import { ButtonLink, Img, KeyTag } from '../ui'

const MARK: Record<Exclude<Status, 'validate'>, string> = { confirmed: 'bg-navy border-navy', onsite: 'bg-navy border-navy', optional: 'bg-champagne border-champagne', condition: 'border-gold', request: 'border-gold' }
/** Same marks as the services page: full = settled, gold = paid, hollow = still depends on something. */
export function StatusMark({ status }: { status: Exclude<Status, 'validate'> }) {
  const { d } = useI18n()
  return <span className="inline-flex items-center gap-2 text-sm text-muted"><span className={`size-3 shrink-0 rounded-full border-2 ${MARK[status]}`} aria-hidden />{d.status[status]}</span>
}

/** What BHS has not validated yet never reaches the page. */
const verified = <T extends { status: Status }>(s: T): s is T & { status: Exclude<Status, 'validate'> } => s.status !== 'validate'

const SERVICE_ICON: Record<ServiceId, LucideIcon> = { internet: Wifi, housekeeping: Brush, linen: Shirt, gym: Dumbbell, keys: KeyRound, parking: SquareParking, cleaning: Sparkles }

export function ServicesSection({ services, own }: { services: NonNullable<Detail['services']>; own: boolean }) {
  const { d } = useI18n()
  const t = d.services
  const shown = services.items.filter(verified)
  const main = shown.filter((s) => s.status === 'confirmed')
  const extra = shown.filter((s) => s.status !== 'confirmed')
  return (
    <section id="services" className="wrap scroll-mt-40 py-12 sm:py-24">
      <div className={`grid items-start gap-10 lg:gap-16 ${services.photo ? 'lg:grid-cols-[1fr_1.35fr]' : ''}`}>
        {services.photo && <figure className="lg:sticky lg:top-40">
          <Img id={services.photo.id} alt={t.photoCaption} sizes="(min-width: 1024px) 560px, 100vw" className="aspect-[4/3] w-full rounded-2xl lg:aspect-[4/5]" />
          <figcaption className="mt-3 text-sm text-muted">{t.photoCaption}</figcaption>
        </figure>}
        <div>
          <h2 className="h2">{own ? t.title : d.sections.services}</h2>
          {own && <p className="mt-4 max-w-2xl">{t.lead}</p>}
          {main.length > 0 && <p className="mt-3 max-w-2xl text-[0.95rem] text-muted">{t.note}</p>}
          <ul className="mt-6 border-t border-line">
            {main.map(({ id, status }) => {
              const Icon = SERVICE_ICON[id]
              return (
                <li key={id} className="grid grid-cols-[auto_1fr] gap-x-5 border-b border-line py-5">
                  <Icon className="mt-1 size-6 text-gold" strokeWidth={1.5} aria-hidden />
                  <div><div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1"><h3 className="text-xl">{t.items[id].title}</h3><StatusMark status={status} /></div>{own && <p className="mt-1">{t.items[id].text}</p>}</div>
                </li>
              )
            })}
          </ul>
          {extra.length > 0 && <h3 className="mt-10 text-2xl">{t.extraTitle}</h3>}
          <div className="mt-4 grid gap-4 sm:grid-cols-2">{extra.map(({ id, status }) => <div key={id} className="card p-5"><StatusMark status={status} /><h4 className="mt-3 font-serif text-xl text-navy">{t.items[id].title}</h4>{own && <p className="mt-1 text-[0.95rem]">{t.items[id].text}</p>}</div>)}</div>
        </div>
      </div>
    </section>
  )
}

export function FacilitiesSection({ facilities, own, onOpen }: { own: boolean; facilities: NonNullable<Detail['facilities']>; onOpen: (id: string) => void }) {
  const { c, d } = useI18n()
  const t = d.facilities
  return (
    <section id="facilities" className="wrap scroll-mt-40 py-12 sm:py-24">
      <h2 className="h2">{own ? t.title : d.sections.facilities}</h2>
      <div className="mt-8 grid gap-x-5 gap-y-9 sm:grid-cols-2 lg:grid-cols-3">
        {facilities.filter(verified).map(({ id, status, photo }) => (
          <article key={id}>
            <button type="button" onClick={() => onOpen(photo)} aria-label={`${c.property.openPhoto}: ${t.items[id].title}`} className="group block w-full overflow-hidden rounded-2xl"><Img id={photo} alt="" sizes="(min-width: 1024px) 640px, 100vw" className="aspect-[3/2] w-full transition-transform duration-500 ease-out group-hover:scale-[1.02]" /></button>
            <div className="mt-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1"><h3 className="h3">{t.items[id].title}</h3><StatusMark status={status} /></div>
            {own && <p className="mt-1">{t.items[id].text}</p>}
          </article>
        ))}
      </div>
      {own && <><h3 className="h3 mt-16">{t.splitTitle}</h3>
      <div className="card mt-5 grid px-6 md:grid-cols-3">
        {t.split.map((s, i) => (
          <div key={s.title} className="border-line py-6 max-md:not-first:border-t md:not-first:border-s md:not-first:ps-7 md:pe-7">
            <h4 className="flex items-center gap-2.5 font-semibold text-navy"><span className={`size-3 rounded-full border-2 ${MARK[(['onsite', 'optional', 'request'] as const)[i]]}`} aria-hidden />{s.title}</h4>
            <p className="mt-1 text-[0.95rem] text-muted">{s.text}</p>
            <ul className="mt-4 space-y-1.5 text-[0.95rem] text-navy">{s.items.map((x) => <li key={x}>{x}</li>)}</ul>
          </div>
        ))}
      </div></>}
    </section>
  )
}

export function GroupSection({ photo, to }: { photo: string; to: string }) {
  const { d } = useI18n()
  const t = d.group
  return (
    <section id="groups" className="frame scroll-mt-36">
      <div className="grid overflow-hidden rounded-2xl bg-navy text-ivory/85 lg:grid-cols-[1.25fr_1fr]">
        <div className="px-6 py-12 sm:px-12 sm:py-16 xl:px-20">
          <h2 className="h2 text-ivory">{t.title}</h2>
          <p className="lead mt-4 max-w-2xl">{t.text}</p>
          <ul className="mt-8 grid gap-x-10 border-t border-ivory/20 sm:grid-cols-2">{t.items.map((x) => <li key={x} className="border-b border-ivory/20 py-3 text-ivory">{x}</li>)}</ul>
          <p className="mt-6 text-[0.95rem]">{t.note}</p>
          <ButtonLink tone="gold" to={to} className="mt-7">{d.planGroup}</ButtonLink>
        </div>
        <div className="relative min-h-56 max-lg:order-first"><Img id={photo} alt={d.rooms.meeting} sizes="(min-width: 1024px) 45vw, 100vw" className="absolute inset-0 size-full" /></div>
      </div>
    </section>
  )
}

function PlaceCard({ place, label, note, primary }: { place: Place; label: string; note?: string; primary?: boolean }) {
  const { c, d } = useI18n()
  return (
    <article className="card relative flex flex-col overflow-hidden">
      <Img id={place.photo} alt="" sizes="(min-width: 1024px) 480px, 100vw" className="aspect-[2/1] w-full" />
      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <KeyTag className={`self-start ${primary ? '' : 'bg-champagne-soft'}`}>{label}</KeyTag>
        <h3 className="mt-4 text-2xl"><bdi>{place.name}</bdi></h3>
        <address className="mt-1 not-italic">{place.address ? <bdi dir="ltr">{place.address}</bdi> : c.property.areaNote}</address>
        {note && <p className="mt-2 text-[0.95rem] text-muted">{note}</p>}
        {/* OpenStreetMap on purpose: other maps show the hotel's own booking buttons */}
        {place.address && <a href={`https://www.openstreetmap.org/search?query=${encodeURIComponent(place.address)}`} target="_blank" rel="noopener noreferrer" className="link mt-auto inline-flex min-h-11 items-center gap-2 self-start pt-3"><MapPin className="size-4" strokeWidth={1.75} aria-hidden />{d.arrival.map}<span className="sr-only">: {place.name}</span></a>}
      </div>
    </article>
  )
}

/** One card when guests check in where they stay, two linked cards when the keys are elsewhere. */
export function ArrivalSection({ arrival, kind, steps, own }: { arrival: Detail['arrival']; kind: Kind; /** Arrival instructions, one per line */ steps: string[]; own: boolean }) {
  const { c, d } = useI18n()
  const t = d.arrival
  const { place, keys } = arrival
  return (
    <section id="arrival" className="scroll-mt-36 py-12 sm:py-24">
      <div className="wrap">
        <h2 className="h2">{keys ? t.keysTitle : kind === 'hotel' ? t.hotelTitle : d.sections.arrival}</h2>
        <p className="lead mt-4 max-w-2xl">{keys ? t.keysLead : kind === 'hotel' ? t.hotelLead : c.property.keysGeneric}</p>
        <div className={`mt-10 grid gap-x-16 gap-y-10 ${keys ? 'lg:grid-cols-1' : 'lg:grid-cols-[1.2fr_1fr]'}`}>
          {keys ? (
            <div className="grid items-stretch md:grid-cols-[1fr_5rem_1fr]">
              <PlaceCard place={keys} label={t.key} note={own ? t.keyNote : undefined} primary />
              {/* The walk between the two buildings */}
              <div className="relative grid place-items-center max-md:h-20" aria-hidden><span className="absolute border-dashed border-gold max-md:h-full max-md:border-s-2 md:w-full md:border-t-2" /><span className="relative grid size-11 place-items-center rounded-full bg-navy text-champagne"><KeyRound className="size-5" strokeWidth={1.5} /></span></div>
              <PlaceCard place={place} label={t.residence} note={t.residenceNote} />
            </div>
          ) : <PlaceCard place={place} label={kind === 'hotel' ? t.hotel : t.residence} note={own ? t.keyNote : undefined} primary />}
          <div>
            {steps.length > 0 && <h3 className="h3">{t.stepsTitle}</h3>}
            <ol className={`mt-5 grid gap-6 ${keys ? 'md:grid-cols-3' : ''}`}>
              {steps.map((s, i) => { const Icon = [Bell, KeyRound, kind === 'apartment' ? Building2 : MapPin][i % 3]; return <li key={s} className="flex gap-4 border-t border-line pt-5"><Icon className="mt-0.5 size-5 shrink-0 text-gold" strokeWidth={1.5} aria-hidden /><p>{s}</p></li> })}
            </ol>
            {own && <p className="mt-6 rounded-xl bg-champagne-soft px-5 py-4 text-[0.95rem]">{t.times}</p>}
          </div>
        </div>
      </div>
    </section>
  )
}

export function RateSection({ kind, to, group }: { kind: Kind; to: string; group?: string }) {
  const { c, d } = useI18n()
  return (
    <section className="frame pb-5">
      <div className="grid items-center gap-10 rounded-2xl bg-champagne-soft px-6 py-12 sm:px-12 sm:py-16 lg:grid-cols-[1.2fr_1fr] lg:gap-20 xl:px-20">
        <div>
          <h2 className="h2">{d.cta.title}</h2>
          <p className="lead mt-4 max-w-xl">{d.cta[kind]}</p>
          <div className="mt-7 flex flex-wrap gap-3"><ButtonLink to={to}>{d.requestRate}</ButtonLink>{group && <ButtonLink tone="outline" to={group}>{d.planGroup}</ButtonLink>}</div>
          <p className="mt-5 max-w-xl text-[0.95rem]">{c.contact.terms}</p>
        </div>
        <ol className="space-y-5">{d.cta.steps.map((s, i) => <li key={s} className="flex items-center gap-4 text-navy"><span className="grid size-10 shrink-0 place-items-center rounded-full border border-gold font-serif text-lg text-gold" aria-hidden>{i + 1}</span>{s}</li>)}</ol>
      </div>
    </section>
  )
}
