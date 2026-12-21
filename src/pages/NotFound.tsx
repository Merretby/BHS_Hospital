import { useI18n } from '../i18n'
import { Seo } from '../components/Seo'
import { ButtonLink, PageHead } from '../components/ui'

export default function NotFound() {
  const { c } = useI18n()
  return (
    <>
      <Seo {...c.meta.notFound} />
      <PageHead title={c.notFound.title} lead={c.notFound.text}>
        <div className="mt-8 flex flex-wrap gap-4"><ButtonLink to="/accommodation">{c.nav.cta}</ButtonLink><ButtonLink tone="outline" to="/">{c.nav.home}</ButtonLink></div>
      </PageHead>
    </>
  )
}
