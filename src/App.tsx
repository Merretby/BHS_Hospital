import { lazy, Suspense, useEffect, useRef } from 'react'
import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation, useParams } from 'react-router-dom'
import { I18nProvider, isLang, savedLang } from './i18n'
import { EnquiryProvider } from './context/EnquiryContext'
import { Header } from './components/Header'
import { Footer } from './components/Footer'
import Home from './pages/Home'

const Accommodation = lazy(() => import('./pages/Accommodation'))
const PropertyPage = lazy(() => import('./pages/PropertyPage'))
const WhoWeServe = lazy(() => import('./pages/WhoWeServe'))
const Services = lazy(() => import('./pages/Services'))
const About = lazy(() => import('./pages/About'))
const Contact = lazy(() => import('./pages/Contact'))
const Legal = lazy(() => import('./pages/Legal'))
const NotFound = lazy(() => import('./pages/NotFound'))

/** New page: go to the top. Language change or in-page filter: stay where you are. */
function useScroll() {
  const { pathname, hash, state } = useLocation()
  const page = pathname.replace(/^\/[^/]+/, '')
  const previous = useRef(page)
  useEffect(() => {
    if (hash) {
      const id = decodeURIComponent(hash.slice(1))
      const t = setTimeout(() => document.getElementById(id)?.scrollIntoView(), 80)
      return () => clearTimeout(t)
    }
    if (previous.current !== page && !(state as { keepScroll?: boolean } | null)?.keepScroll) window.scrollTo({ top: 0, behavior: 'instant' })
    previous.current = page
  }, [page, hash, state])
}

function Shell() {
  const { lang } = useParams()
  useScroll()
  if (!isLang(lang)) return <Navigate to={`/${savedLang()}`} replace />
  return (
    <I18nProvider lang={lang}>
      <div className="flex min-h-dvh flex-col">
        <Header />
        <main id="main" tabIndex={-1} className="flex-1 outline-none"><Suspense fallback={<div className="min-h-[80vh]" />}><Outlet /></Suspense></main>
        <Footer />
      </div>
    </I18nProvider>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <EnquiryProvider>
        <Routes>
          <Route path="/" element={<Navigate to={`/${savedLang()}`} replace />} />
          <Route path="/:lang" element={<Shell />}>
            <Route index element={<Home />} />
            <Route path="accommodation" element={<Accommodation />} />
            <Route path="accommodation/:slug" element={<PropertyPage />} />
            <Route path="who-we-serve" element={<WhoWeServe />} />
            <Route path="our-services" element={<Services />} />
            <Route path="about-us" element={<About />} />
            <Route path="contact" element={<Contact />} />
            <Route path="privacy-policy" element={<Legal doc="privacy" />} />
            <Route path="cookie-policy" element={<Legal doc="cookies" />} />
            <Route path="legal-notice" element={<Legal doc="notice" />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </EnquiryProvider>
    </BrowserRouter>
  )
}
