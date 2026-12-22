import { useLocation } from 'react-router-dom'
import { SITE } from '../config/site'

/** React 19 hoists these tags into <head>. One address per language, linked with hreflang. */
export function Seo({ title, description }: { title: string; description: string }) {
  const { pathname } = useLocation()
  const rest = pathname.replace(/^\/[^/]+/, '')
  return (
    <>
      <title>{title}</title>
      <meta name="description" content={description} />
      {SITE.languages.map((l) => <link key={l} rel="alternate" hrefLang={l} href={`${location.origin}/${l}${rest}`} />)}
    </>
  )
}
