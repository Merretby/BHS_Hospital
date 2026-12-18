import { Link } from 'react-router-dom'
import { Bath, BedDouble, CheckCircle2, MapPin, Maximize2, Users, XCircle } from 'lucide-react'
import type { Property } from '../../types'
import { useI18n } from '../../i18n'
import { AMENITY_ICONS } from '../../data/amenities'
import { computePrice } from '../../utils/pricing'
import { RatingBadge } from '../common/Badges'
import { ButtonLink } from '../ui/Button'
import { FavouriteButton } from './FavouriteButton'
import { ImageCarousel } from './ImageCarousel'

interface Props {
  property: Property
  query?: string
  checkIn?: string
  checkOut?: string
  available?: boolean
  layout?: 'grid' | 'list'
  highlighted?: boolean
}

const KEY_AMENITIES = ['wifi', 'kitchen', 'workspace', 'washer', 'ac', 'parking', 'gym', 'pool', 'balcony'] as const

export function PropertyCard({ property: p, query = '', checkIn, checkOut, available = true, layout = 'grid', highlighted }: Props) {
  const { t, tn, L, price } = useI18n()
  const href = `/apartments/${p.slug}${query ? `?${query}` : ''}`
  const bookHref = `/booking/${p.slug}${query ? `?${query}` : ''}`
  const hasDates = !!checkIn && !!checkOut
  const est = hasDates ? computePrice(p, checkIn!, checkOut!) : null
  const amen = KEY_AMENITIES.filter((a) => p.amenities.includes(a)).slice(0, layout === 'list' ? 5 : 4)
  const list = layout === 'list'

  return (
    <article id={`card-${p.id}`} className={`card group/card flex overflow-hidden transition hover:shadow-lift ${list ? 'flex-col md:flex-row' : 'flex-col'} ${highlighted ? 'ring-2 ring-brand-400' : ''}`}>
      <div className={`relative shrink-0 ${list ? 'md:w-[19rem]' : ''}`}>
        <Link to={href} className="block h-full" aria-label={p.name}>
          <ImageCarousel images={p.images} alt={p.name} className={list ? 'aspect-[4/3] md:aspect-auto md:h-full' : 'aspect-[4/3]'} />
        </Link>
        <span className="pointer-events-none absolute start-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-xs font-semibold text-brand-800 shadow-sm">{t(`ptype.${p.type}`)}</span>
        <FavouriteButton id={p.id} className="absolute end-3 top-3 z-10" />
      </div>

      <div className={`flex flex-1 flex-col p-5 ${list ? 'md:flex-row md:gap-6' : ''}`}>
        <div className="flex-1">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h3 className="text-lg font-semibold leading-snug text-ink">
                <Link to={href} className="hover:text-brand-700">{p.name}</Link>
              </h3>
              <p className="mt-1 flex items-center gap-1.5 text-sm text-brand-700">
                <MapPin className="size-3.5 shrink-0" aria-hidden /> {t(`loc.${p.neighbourhood}.name` as 'loc.ixelles.name')}
              </p>
            </div>
            <RatingBadge rating={p.rating} compact={!list} reviews={list ? p.reviews : undefined} />
          </div>
          <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-ink-soft">{L(p.short)}</p>
          <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-[13px] text-ink-soft">
            <li className="flex items-center gap-1.5"><BedDouble className="size-4 text-muted" aria-hidden />{p.bedrooms === 0 ? t('card.studio') : tn('bedrooms', p.bedrooms)}</li>
            <li className="flex items-center gap-1.5"><Bath className="size-4 text-muted" aria-hidden />{tn('bathrooms', p.bathrooms)}</li>
            <li className="flex items-center gap-1.5"><Users className="size-4 text-muted" aria-hidden />{t('card.maxGuests', { n: p.maxGuests })}</li>
            <li className="flex items-center gap-1.5"><Maximize2 className="size-4 text-muted" aria-hidden />{t('card.sqm', { n: p.size })}</li>
          </ul>
          <ul className="mt-3 flex flex-wrap gap-1.5">
            {amen.map((a) => {
              const Icon = AMENITY_ICONS[a]
              return (
                <li key={a} className="inline-flex items-center gap-1 rounded-md bg-mist px-2 py-1 text-xs text-ink-soft">
                  <Icon className="size-3.5 text-brand-600" aria-hidden /> {t(`amenity.${a}`)}
                </li>
              )
            })}
          </ul>
        </div>

        <div className={`mt-5 flex flex-col justify-end border-line ${list ? 'md:mt-0 md:w-56 md:border-s md:ps-6' : 'border-t pt-4'}`}>
          {hasDates && (
            <p className={`mb-2 flex items-center gap-1.5 text-xs font-semibold ${available ? 'text-leaf-700' : 'text-red-600'}`}>
              {available ? <CheckCircle2 className="size-4" aria-hidden /> : <XCircle className="size-4" aria-hidden />}
              {available ? t('card.available') : t('card.unavailable')}
            </p>
          )}
          <div className={list ? 'md:text-end' : ''}>
            <p className="text-sm text-ink-soft">
              <span className="text-2xl font-bold text-ink">{price(p.price)}</span> {t('common.perNight')}
            </p>
            <p className="mt-0.5 text-xs text-muted">
              {est ? `${t('card.totalFor', { nights: tn('nights', est.nights) })}: ${price(est.total)}` : t('card.selectDates')}
            </p>
          </div>
          <div className={`mt-4 grid gap-2 ${list ? 'grid-cols-2 md:grid-cols-1' : 'grid-cols-2'}`}>
            <ButtonLink to={href} variant="outline" size="sm">{t('common.viewDetails')}</ButtonLink>
            {available ? (
              <ButtonLink to={bookHref} size="sm">{hasDates ? t('common.reserveNow') : t('common.bookNow')}</ButtonLink>
            ) : (
              <ButtonLink to={href} size="sm" variant="ghost" className="bg-mist">{t('search.editSearch')}</ButtonLink>
            )}
          </div>
        </div>
      </div>
    </article>
  )
}
