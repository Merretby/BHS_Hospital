import { Compass } from 'lucide-react'
import { useI18n } from '../i18n'
import { EmptyState } from '../components/common/Section'
import { ButtonLink } from '../components/ui/Button'

export default function NotFound() {
  const { t } = useI18n()
  return (
    <div className="container-x py-24">
      <EmptyState icon={<Compass className="size-6" />} title={t('notFound.title')} text={t('notFound.text')} action={<ButtonLink to="/">{t('common.returnHome')}</ButtonLink>} />
    </div>
  )
}
