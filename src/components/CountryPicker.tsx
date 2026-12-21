import { useMemo } from 'react'
import { ALIASES, COUNTRIES, dialOf, FREQUENT } from '../data/countries'
import { LANGS, useI18n } from '../i18n'
import { Picker, type Option } from './Picker'

export function Flag({ iso, className = 'h-4 w-6' }: { iso: string; className?: string }) {
  return <img src={`/flags/${iso}.svg`} alt="" width={24} height={16} loading="lazy" className={`shrink-0 rounded-[3px] object-cover outline outline-navy/15 ${className}`} />
}

/** Dialling code field. Finds a country by its name in any of the site's languages, or by its code. */
export function CountryPicker({ id, value, onChange }: { id: string; value: string; onChange: (iso: string) => void }) {
  const { c, lang, dir } = useI18n()
  const t = c.contact
  const options = useMemo(() => {
    const names = LANGS.map((l) => new Intl.DisplayNames(l, { type: 'region' }))
    const own = new Intl.DisplayNames(lang, { type: 'region' })
    const all: Option[] = COUNTRIES.map(({ iso, dial }) => ({ value: iso, label: own.of(iso) ?? iso, hint: `+${dial}`, icon: <Flag iso={iso} />, words: [iso, ALIASES[iso], ...names.map((x) => x.of(iso))].join(' ') }))
    const { compare } = new Intl.Collator(lang)
    return [...FREQUENT.map((iso) => all.find((o) => o.value === iso)!), ...all.filter((o) => !FREQUENT.includes(o.value)).sort((a, b) => compare(a.label, b.label))]
  }, [lang])
  return (
    <Picker id={id} label={t.phoneCode} value={value} options={options} onChange={onChange} search={{ placeholder: t.countrySearch, empty: t.countryNone }} groups={{ count: FREQUENT.length, first: t.countryFrequent, rest: t.countryAll }} menuClass={`left-0 w-[min(23rem,calc(100vw-5.1rem))] ${dir === 'rtl' ? '[direction:rtl]' : ''}`}>
      <Flag iso={value} /><span className="tabular-nums">{dialOf(value)}</span>
    </Picker>
  )
}
