import { Suspense, useEffect } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { FlaskConical } from 'lucide-react'
import { useI18n } from '../../i18n'
import { Header } from './Header'
import { Footer } from './Footer'

export function Layout() {
  const { t } = useI18n()
  const { pathname, hash } = useLocation()
  useEffect(() => {
    if (hash) {
      const el = document.getElementById(hash.slice(1))
      if (el) return el.scrollIntoView({ behavior: 'smooth' })
    }
    window.scrollTo({ top: 0 })
  }, [pathname, hash])

  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main" className="sr-only z-[100] rounded bg-white px-4 py-2 focus:not-sr-only focus:fixed focus:start-4 focus:top-4">{t('nav.skip')}</a>
      <div className="no-print bg-brand-950 text-white">
        <p className="container-x flex items-center justify-center gap-2 py-1.5 text-center text-xs text-white/85">
          <FlaskConical className="size-3.5 shrink-0 text-leaf-500" aria-hidden />
          {t('demo.banner')}
        </p>
      </div>
      <Header />
      <main id="main" className="flex-1">
        <Suspense fallback={<div className="container-x py-24 text-center text-sm text-muted" role="status">{t('common.loading')}</div>}>
          <Outlet />
        </Suspense>
      </main>
      <Footer />
    </div>
  )
}
