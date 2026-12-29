import { lazy, Suspense, type ReactNode } from 'react'
import { Link, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { I18nProvider } from '../i18n'
import type { Perm } from '../cms/model'
import { adminLang, frenchOnly, tx } from './i18n'
import { can, currentUser, useCms } from './core'
import Dashboard from './Dashboard'
import { Layout } from './Layout'
import Login from './Login'
import { abtn, Page, Panel, UiProvider } from './ui'

const Properties = lazy(() => import('./Properties'))
const PropertyEdit = lazy(() => import('./PropertyEdit'))
const Categories = lazy(() => import('./Categories'))
const CategoryEdit = lazy(() => import('./CategoryEdit'))
const Enquiries = lazy(() => import('./Enquiries'))
const EnquiryDetail = lazy(() => import('./EnquiryDetail'))
const Partners = lazy(() => import('./partners'))
const Media = lazy(() => import('./Media'))
const Content = lazy(() => import('./Content'))
const ContentEdit = lazy(() => import('./ContentEdit'))
const Translations = lazy(() => import('./Translations'))
const TranslationEdit = lazy(() => import('./TranslationEdit'))
const Clients = lazy(() => import('./Clients'))
const ClientDetail = lazy(() => import('./ClientDetail'))
const ClientAccess = lazy(() => import('./ClientAccess'))
const Users = lazy(() => import('./Users'))
const Activity = lazy(() => import('./Activity'))
const Settings = lazy(() => import('./Settings'))

function Need({ perm, children }: { perm: Perm; children: ReactNode }) {
  if (can(perm)) return children
  return <Page title="No access"><Panel><p>{tx('Your role does not include this section. A Super Admin can change your permissions.')}</p><Link to="/admin" className={abtn('primary', 'mt-4')}>{tx('Back to the dashboard')}</Link></Panel></Page>
}

/**
 * Demo admin. The sign-in and the roles run in the browser, so they show how the tool will work
 * but give no security. A real launch needs a server that checks every request.
 */
export default function AdminApp() {
  useCms()
  const { pathname } = useLocation()
  const user = currentUser()
  const here = pathname.replace(/^\/admin\/?/i, '').replace(/\/$/, '')
  frenchOnly(/^clients(\/|$)/i.test(here))
  let page: ReactNode
  if (!user) page = here === 'login' ? <Login /> : <Navigate to="/admin/login" replace />
  else if (here === 'login') page = <Navigate to="/admin" replace />
  else {
    page = (
      <Layout key={user.id}>
        <Suspense fallback={<div className="min-h-[60vh]" />}>
          <Routes>
            <Route index element={<Dashboard />} />
            <Route path="properties" element={<Need perm="properties"><Properties /></Need>} />
            <Route path="properties/:id" element={<Need perm="properties"><PropertyEdit /></Need>} />
            <Route path="categories" element={<Need perm="categories"><Categories /></Need>} />
            <Route path="categories/:id" element={<Need perm="categories"><CategoryEdit /></Need>} />
            <Route path="enquiries" element={<Need perm="enquiries"><Enquiries /></Need>} />
            <Route path="enquiries/:reference" element={<Need perm="enquiries"><EnquiryDetail /></Need>} />
            <Route path="clients" element={<Clients />} />
            <Route path="clients/acces" element={<ClientAccess />} />
            <Route path="clients/:id/:tab?" element={<ClientDetail />} />
            <Route path="partners/*" element={<Need perm="partners"><Partners /></Need>} />
            <Route path="media" element={<Need perm="media"><Media /></Need>} />
            <Route path="content" element={<Need perm="content"><Content /></Need>} />
            <Route path="content/:id" element={<Need perm="content"><ContentEdit /></Need>} />
            <Route path="translations" element={<Need perm="translations"><Translations /></Need>} />
            <Route path="translations/:id" element={<Need perm="translations"><TranslationEdit /></Need>} />
            <Route path="users" element={<Need perm="users"><Users /></Need>} />
            <Route path="activity" element={<Need perm="activity"><Activity /></Need>} />
            <Route path="settings" element={<Need perm="settings"><Settings /></Need>} />
            <Route path="*" element={<Navigate to="/admin" replace />} />
          </Routes>
        </Suspense>
      </Layout>
    )
  }
  return <I18nProvider lang={adminLang()} fixed><meta name="robots" content="noindex" /><div className="admin"><UiProvider>{page}</UiProvider></div></I18nProvider>
}
