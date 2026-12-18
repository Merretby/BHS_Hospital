import { lazy } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { I18nProvider } from './i18n'
import { StoreProvider } from './context/StoreContext'
import { ToastProvider } from './context/ToastContext'
import { Layout } from './components/layout/Layout'
const Home = lazy(() => import('./pages/Home'))
const Apartments = lazy(() => import('./pages/Apartments'))
const SearchResults = lazy(() => import('./pages/SearchResults'))
const PropertyDetails = lazy(() => import('./pages/PropertyDetails'))
const Booking = lazy(() => import('./pages/Booking'))
const Confirmation = lazy(() => import('./pages/Confirmation'))
const MyBookings = lazy(() => import('./pages/MyBookings'))
const Corporate = lazy(() => import('./pages/Corporate'))
const Services = lazy(() => import('./pages/Services'))
const About = lazy(() => import('./pages/About'))
const Contact = lazy(() => import('./pages/Contact'))
const NotFound = lazy(() => import('./pages/NotFound'))

export default function App() {
  return (
    <I18nProvider>
      <StoreProvider>
        <ToastProvider>
          <BrowserRouter>
            <Routes>
              <Route element={<Layout />}>
                <Route index element={<Home />} />
                <Route path="apartments" element={<Apartments />} />
                <Route path="apartments/:slug" element={<PropertyDetails />} />
                <Route path="search" element={<SearchResults />} />
                <Route path="booking/:slug" element={<Booking />} />
                <Route path="confirmation/:ref" element={<Confirmation />} />
                <Route path="my-bookings" element={<MyBookings />} />
                <Route path="corporate" element={<Corporate />} />
                <Route path="services" element={<Services />} />
                <Route path="about" element={<About />} />
                <Route path="contact" element={<Contact />} />
                <Route path="*" element={<NotFound />} />
              </Route>
            </Routes>
          </BrowserRouter>
        </ToastProvider>
      </StoreProvider>
    </I18nProvider>
  )
}
