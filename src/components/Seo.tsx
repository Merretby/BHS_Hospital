import { useLocation } from 'react-router-dom'
import { LANGS } from '../i18n'

/** React 19 hoists these tags into <head>. One address per language, linked with hreflang. */
export function Seo({ title, description }: { title: string; description: string }) {
  const { pathname } = useLocation()
  const rest = pathname.replace(/^\/[^/]+/, '')
  return (
    <>
      <title>{title}</title>
      <meta name="description" content={description} />
      {LANGS.map((l) => <link key={l} rel="alternate" hrefLang={l} href={`${location.origin}/${l}${rest}`} />)}
    </>
  )
}
