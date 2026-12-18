import { useRef, useState } from 'react'
import { Check, ChevronDown, Globe } from 'lucide-react'
import { LANGS, useI18n } from '../../i18n'
import { useClickOutside } from '../../hooks/useClickOutside'

export function LanguageSwitcher({ inline = false }: { inline?: boolean }) {
  const { lang, setLang, t } = useI18n()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useClickOutside(ref, () => setOpen(false), open)

  if (inline) {
    return (
      <div role="radiogroup" aria-label={t('lang.label')} className="grid grid-cols-3 gap-2">
        {LANGS.map((l) => (
          <button key={l} role="radio" aria-checked={lang === l} onClick={() => setLang(l)} lang={l} className={`rounded-lg border px-3 py-2.5 text-sm font-semibold ${lang === l ? 'border-brand-600 bg-brand-50 text-brand-800' : 'border-line text-ink-soft'}`}>
            {t(`lang.${l}`)}
          </button>
        ))}
      </div>
    )
  }
  return (
    <div ref={ref} className="relative">
      <button onClick={() => setOpen((o) => !o)} aria-haspopup="listbox" aria-expanded={open} aria-label={`${t('lang.label')}: ${t(`lang.${lang}`)}`} className="flex h-10 items-center gap-1.5 rounded-lg px-2.5 text-sm font-semibold text-ink hover:bg-mist">
        <Globe className="size-[18px] text-brand-600" aria-hidden />
        <span className="uppercase">{lang}</span>
        <ChevronDown className={`size-4 text-muted transition ${open ? 'rotate-180' : ''}`} aria-hidden />
      </button>
      {open && (
        <ul role="listbox" aria-label={t('lang.label')} className="animate-fade-in absolute end-0 top-full z-50 mt-2 w-44 rounded-xl border border-line bg-white p-1.5 shadow-lift">
          {LANGS.map((l) => (
            <li key={l} role="option" aria-selected={lang === l}>
              <button
                lang={l}
                onClick={() => {
                  setLang(l)
                  setOpen(false)
                }}
                className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-start text-sm ${lang === l ? 'bg-brand-50 font-semibold text-brand-800' : 'text-ink hover:bg-mist'}`}
              >
                <span>{t(`lang.${l}`)} <span className="text-xs uppercase text-muted">({l})</span></span>
                {lang === l && <Check className="size-4" aria-hidden />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
