/** The official BHS logo, retrieved from bhsagency.com (see docs/BRAND.md). Never redrawn. */
export function Logo({ variant = 'color', className = 'h-10 w-auto' }: { variant?: 'color' | 'white'; className?: string }) {
  return (
    <span className="inline-flex items-center gap-2.5" dir="ltr">
      <img src={variant === 'white' ? '/brand/bhs-logo-white.png' : '/brand/bhs-logo.png'} alt="BHS" className={className} width={variant === 'white' ? 84 : 285} height={variant === 'white' ? 36 : 119} />
      <span className={`border-s ps-2.5 text-[11px] font-semibold uppercase leading-tight tracking-[0.18em] ${variant === 'white' ? 'border-white/30 text-white/85' : 'border-line text-brand-700'}`}>
        Hospitality
      </span>
    </span>
  )
}
