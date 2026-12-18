import { Heart } from 'lucide-react'
import { useI18n } from '../../i18n'
import { useStore } from '../../context/StoreContext'
import { useToast } from '../../context/ToastContext'

export function FavouriteButton({ id, className = '', withLabel = false }: { id: string; className?: string; withLabel?: boolean }) {
  const { t } = useI18n()
  const { isFavourite, toggleFavourite } = useStore()
  const toast = useToast()
  const fav = isFavourite(id)
  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault()
        e.stopPropagation()
        const added = toggleFavourite(id)
        toast(added ? t('toast.favAdded') : t('toast.favRemoved'))
      }}
      aria-pressed={fav}
      aria-label={fav ? t('card.removeFav') : t('card.addFav')}
      className={
        withLabel
          ? `inline-flex items-center gap-2 rounded-full border border-line bg-white px-3.5 py-2 text-sm font-semibold text-ink transition hover:bg-mist ${className}`
          : `flex size-9 items-center justify-center rounded-full bg-white text-ink shadow-md ring-1 ring-black/5 transition hover:scale-105 active:scale-95 ${className}`
      }
    >
      <Heart className={`size-[18px] shrink-0 transition-colors ${fav ? 'fill-red-500 text-red-500' : 'text-ink'}`} strokeWidth={2.2} aria-hidden />
      {withLabel && (fav ? t('common.saved') : t('common.save'))}
    </button>
  )
}
