import type { ReactNode } from 'react'

export function SectionHeading({ eyebrow, title, text, align = 'start', action }: { eyebrow?: string; title: string; text?: string; align?: 'start' | 'center'; action?: ReactNode }) {
  return (
    <div className={`mb-8 flex flex-col gap-4 md:mb-10 ${align === 'center' ? 'items-center text-center' : 'md:flex-row md:items-end md:justify-between'}`}>
      <div className={align === 'center' ? 'max-w-2xl' : 'max-w-2xl'}>
        {eyebrow && <p className="eyebrow mb-2">{eyebrow}</p>}
        <h2 className="font-display text-3xl leading-tight text-ink md:text-[2.5rem]">{title}</h2>
        {text && <p className="mt-3 text-[15px] leading-relaxed text-ink-soft md:text-base">{text}</p>}
      </div>
      {action}
    </div>
  )
}

export function PageHero({ eyebrow, title, text, image, children }: { eyebrow: string; title: string; text: string; image: string; children?: ReactNode }) {
  return (
    <section className="relative isolate overflow-hidden bg-brand-950">
      <img src={image} alt="" className="absolute inset-0 -z-10 size-full object-cover opacity-45" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-brand-950/90 via-brand-950/40 to-brand-950/20" />
      <div className="container-x py-20 md:py-28">
        <p className="mb-3 text-sm font-semibold text-brand-200">{eyebrow}</p>
        <h1 className="max-w-3xl font-display text-4xl leading-[1.08] text-white md:text-6xl">{title}</h1>
        <p className="mt-5 max-w-2xl text-base leading-relaxed text-white/85 md:text-lg">{text}</p>
        {children}
      </div>
    </section>
  )
}

export function EmptyState({ icon, title, text, action }: { icon: ReactNode; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-line bg-mist/60 px-6 py-14 text-center">
      <div className="mb-4 grid size-14 place-items-center rounded-full bg-white text-brand-600 shadow-card">{icon}</div>
      <h3 className="text-lg font-semibold text-ink">{title}</h3>
      {text && <p className="mt-1.5 max-w-md text-sm text-ink-soft">{text}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  )
}
