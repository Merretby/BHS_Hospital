import { useI18n } from '../i18n'

type Item = { q: string; a: string; category?: string }

/** Native disclosure: keyboard and screen-reader support without extra code. Grouped when questions have several categories. */
export function Faq({ items }: { items: Item[] }) {
  const { c } = useI18n()
  const groups = [...new Set(items.map((i) => i.category))].map((k) => ({ k, items: items.filter((i) => i.category === k) }))
  return (
    <div className="space-y-10">
      {groups.map(({ k, items: list }, g) => (
        <div key={k ?? g}>
          {groups.length > 1 && <h3 className="mb-3 font-sans font-semibold">{c.about.faqCategories[k as keyof typeof c.about.faqCategories]}</h3>}
          <div className="border-t border-line">
            {list.map(({ q, a }, i) => (
              <details key={q} name="faq" open={g === 0 && i === 0} className="group border-b border-line">
                <summary className="flex list-none items-center justify-between gap-6 py-5 font-serif text-lg text-navy sm:text-xl [&::-webkit-details-marker]:hidden">
                  {q}
                  <span className="relative size-4 shrink-0 before:absolute before:inset-x-0 before:top-1/2 before:h-0.5 before:bg-gold after:absolute after:inset-y-0 after:start-1/2 after:-ms-px after:w-0.5 after:bg-gold after:transition-transform group-open:after:scale-y-0" aria-hidden />
                </summary>
                <p className="max-w-2xl whitespace-pre-line pb-6">{a}</p>
              </details>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}
