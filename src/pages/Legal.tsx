import { useI18n } from '../i18n'
import { Seo } from '../components/Seo'
import { PageHead } from '../components/ui'

export default function Legal({ doc }: { doc: 'privacy' | 'cookies' | 'notice' }) {
  const { c } = useI18n()
  const d = c.legal[doc]
  return (
    <>
      <Seo title={`${d.title} | BHS Hospitality`} description={c.meta.legal.description} />
      <PageHead title={d.title}><p className="mt-5 inline-block rounded-md border border-dashed border-[#b9a67f] px-3 py-1 text-sm">{c.legal.pending}</p></PageHead>
      <div className="wrap pb-16 sm:pb-24"><div className="max-w-2xl space-y-8">{d.body.map((s) => <section key={s.h}><h2 className="h3">{s.h}</h2><p className="mt-2">{s.p}</p></section>)}</div></div>
    </>
  )
}
