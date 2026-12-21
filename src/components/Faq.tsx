/** Native disclosure: keyboard and screen-reader support without extra code. */
export function Faq({ items }: { items: { q: string; a: string }[] }) {
  return (
    <div className="border-t border-line">
      {items.map(({ q, a }, i) => (
        <details key={i} name="faq" open={i === 0} className="group border-b border-line">
          <summary className="flex list-none items-center justify-between gap-6 py-5 font-serif text-lg text-navy sm:text-xl [&::-webkit-details-marker]:hidden">
            {q}
            <span className="relative size-4 shrink-0 before:absolute before:inset-x-0 before:top-1/2 before:h-0.5 before:bg-gold after:absolute after:inset-y-0 after:start-1/2 after:-ms-px after:w-0.5 after:bg-gold after:transition-transform group-open:after:scale-y-0" aria-hidden />
          </summary>
          <p className="max-w-2xl pb-6">{a}</p>
        </details>
      ))}
    </div>
  )
}
