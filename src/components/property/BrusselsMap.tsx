import { Link } from 'react-router-dom'
import type { Property } from '../../types'
import { useI18n } from '../../i18n'
import { LOCATIONS } from '../../data/locations'

interface Pin { property: Property; available: boolean }

/**
 * Illustrative, hand-drawn map of central Brussels — NOT a geographic map.
 * Positions are approximate and only meant to show relative neighbourhoods.
 * The map itself is never mirrored in RTL (geography does not flip).
 */
export function BrusselsMap({ pins = [], focus, query = '', onHover, height = 'h-[520px]', office }: { pins?: Pin[]; focus?: string; query?: string; onHover?: (id: string | null) => void; height?: string; office?: { x: number; y: number; label: string } }) {
  const { t, price } = useI18n()
  return (
    <div className={`relative overflow-hidden rounded-2xl border border-line bg-[#eef3f1] ${height}`} dir="ltr">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full" aria-hidden>
        {/* pentagon "small ring" + parks + canal, stylised */}
        <path d="M30 18 L62 16 L74 40 L60 74 L30 70 L22 44 Z" fill="none" stroke="#c9d6d3" strokeWidth="1.6" />
        <path d="M8 6 C 20 30, 24 50, 18 98" fill="none" stroke="#b9d9e6" strokeWidth="2.4" />
        <ellipse cx="76" cy="48" rx="7" ry="4" fill="#d5e8c4" />
        <ellipse cx="56" cy="82" rx="5" ry="3" fill="#d5e8c4" />
        <ellipse cx="52" cy="36" rx="4" ry="2.4" fill="#d5e8c4" />
        <path d="M0 52 L100 46 M46 0 L48 100 M20 90 L80 20" stroke="#ffffff" strokeWidth="1.2" fill="none" />
        <path d="M47 50 L50 100" stroke="#ffffff" strokeWidth="2" fill="none" />
      </svg>
      {LOCATIONS.map((l) => (
        <span key={l.id} className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap text-[11px] font-semibold uppercase tracking-wide text-brand-900/45" style={{ left: `${l.map.x}%`, top: `${l.map.y - 7}%` }}>
          {t(`loc.${l.id}.name` as 'loc.ixelles.name')}
        </span>
      ))}
      {pins.map(({ property: p, available }) => {
        const active = focus === p.id
        return (
          <Link
            key={p.id}
            to={`/apartments/${p.slug}${query ? `?${query}` : ''}`}
            onMouseEnter={() => onHover?.(p.id)}
            onMouseLeave={() => onHover?.(null)}
            onFocus={() => onHover?.(p.id)}
            onBlur={() => onHover?.(null)}
            className={`absolute -translate-x-1/2 -translate-y-full rounded-full px-2.5 py-1 text-xs font-bold shadow-md ring-1 transition ${active ? 'z-20 scale-110 bg-brand-950 text-white ring-brand-950' : available ? 'z-10 bg-white text-ink ring-black/10 hover:bg-brand-600 hover:text-white' : 'bg-white/70 text-muted line-through ring-black/5'}`}
            style={{ left: `${p.map.x}%`, top: `${p.map.y}%` }}
            title={p.name}
          >
            {price(p.price)}
          </Link>
        )
      })}
      {office && (
        <span className="absolute z-20 flex -translate-x-1/2 -translate-y-full flex-col items-center" style={{ left: `${office.x}%`, top: `${office.y}%` }}>
          <span className="rounded-lg bg-brand-600 px-2.5 py-1 text-xs font-bold text-white shadow-md">{office.label}</span>
          <span className="size-0 border-x-[6px] border-t-[7px] border-x-transparent border-t-brand-600" />
        </span>
      )}
      <p className="absolute bottom-2 start-3 rounded bg-white/80 px-2 py-1 text-[11px] text-ink-soft">{t('results.mapNote')}</p>
    </div>
  )
}
