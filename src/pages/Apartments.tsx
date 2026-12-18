import { useSearchParams } from 'react-router-dom'
import { useI18n } from '../i18n'
import { APARTMENTS } from '../data/apartments'
import type { Category } from '../types'
import { PageHero } from '../components/common/Section'
import { PropertyCard } from '../components/property/PropertyCard'
import { SearchBar } from '../components/search/SearchBar'
import { DemoBadge } from '../components/common/Badges'

const CATEGORIES: { id: Category; image: string }[] = [
  { id: 'studio', image: '/images/u1586023492125-27b2c045efd7.jpg' },
  { id: 'oneBed', image: '/images/u1493809842364-78817add7ffb.jpg' },
  { id: 'twoBed', image: '/images/u1536376072261-38c75010e6c9.jpg' },
  { id: 'family', image: '/images/u1560185007-cde436f6a4d0.jpg' },
  { id: 'executive', image: '/images/u1600607687939-ce8a6c25118c.jpg' },
  { id: 'luxury', image: '/images/u1631679706909-1844bbd07221.jpg' },
]

export default function Apartments() {
  const { t } = useI18n()
  const [sp, setSp] = useSearchParams()
  const cat = sp.get('category') as Category | null
  const active = CATEGORIES.some((c) => c.id === cat) ? cat : null
  const list = APARTMENTS.filter((p) => !active || p.category === active).sort((a, b) => Number(b.featured) - Number(a.featured))
  const count = (c: Category) => APARTMENTS.filter((p) => p.category === c).length
  const select = (c: Category | null) => {
    const next = new URLSearchParams(sp)
    if (c) next.set('category', c)
    else next.delete('category')
    setSp(next, { replace: true, preventScrollReset: true })
  }

  return (
    <>
      <PageHero eyebrow={t('apartmentsPage.eyebrow')} title={t('apartmentsPage.title')} text={t('apartmentsPage.intro')} image="/images/u1598928506311-c55ded91a20c.jpg" />
      <div className="container-x relative z-10 -mt-10">
        <div className="rounded-2xl bg-white p-4 shadow-lift ring-1 ring-black/5">
          <h2 className="mb-3 px-1 text-sm font-semibold text-ink">{t('apartmentsPage.searchTitle')}</h2>
          <SearchBar variant="bar" initial={{ destination: 'brussels', checkIn: '', checkOut: '', adults: 2, children: 0, rooms: 1, work: false }} />
        </div>
      </div>

      <section className="container-x py-14">
        <h2 className="mb-6 font-display text-3xl">{t('apartmentsPage.categories')}</h2>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
          {CATEGORIES.map((c) => {
            const on = active === c.id
            return (
              <button key={c.id} onClick={() => select(on ? null : c.id)} aria-pressed={on} className={`group overflow-hidden rounded-2xl border text-start transition ${on ? 'border-brand-600 ring-2 ring-brand-200' : 'border-line hover:border-brand-300 hover:shadow-card'}`}>
                <img src={c.image} alt="" loading="lazy" className="aspect-[4/3] w-full object-cover" />
                <div className="p-3">
                  <span className={`block text-sm font-semibold leading-snug ${on ? 'text-brand-700' : 'text-ink'}`}>{t(`category.${c.id}.name`)}</span>
                  <span className="mt-1 line-clamp-2 block text-xs text-muted">{t(`category.${c.id}.text`)}</span>
                  <span className="mt-2 block text-xs font-semibold text-brand-700">{count(c.id)}</span>
                </div>
              </button>
            )
          })}
        </div>
      </section>

      <section className="container-x pb-20" aria-live="polite">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <h2 className="font-display text-3xl">{active ? t(`category.${active}.name`) : t('apartmentsPage.all')}</h2>
            <DemoBadge label={t('demo.data')} />
          </div>
          <div className="flex items-center gap-4 text-sm">
            <span className="text-muted">{t('apartmentsPage.showing', { n: list.length, total: APARTMENTS.length })}</span>
            {active && <button onClick={() => select(null)} className="font-semibold text-brand-700 hover:underline">{t('apartmentsPage.clearCategory')}</button>}
          </div>
        </div>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((p) => <PropertyCard key={p.id} property={p} />)}
        </div>
      </section>
    </>
  )
}
