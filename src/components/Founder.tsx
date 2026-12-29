import type { Lang } from '../types'
import { useI18n } from '../i18n'
import { Img } from './ui'

/**
 * Not published. The page about BHS renders it only when FOUNDER_APPROVED is true (config/site.ts).
 * Before that, Fouad El Mheddeb must approve the portrait and this biography.
 */
const TEXT: Record<Lang, { role: string; bio: string }> = {
  fr: { role: 'Fondateur', bio: 'Après avoir dirigé un hôtel en Belgique, Fouad El Mheddeb a fondé BHS Hospitality pour accompagner une clientèle internationale à Bruxelles. Son expérience de la gestion hôtelière et des relations clients guide le travail de l’équipe, de la préparation des arrivées au suivi des séjours.' },
  en: { role: 'Founder', bio: 'After managing a hotel in Belgium, Fouad El Mheddeb founded BHS Hospitality to support international guests in Brussels. His background in hotel operations and guest relations shapes the way the team prepares for each arrival and supports guests throughout their stay.' },
  ar: { role: 'المؤسس', bio: 'بعد أن أدار فندقًا في بلجيكا، أسس Fouad El Mheddeb شركة BHS Hospitality لمرافقة الضيوف الدوليين في بروكسل. توجّه خبرته في إدارة الفنادق والعلاقة مع الضيوف عمل الفريق، من التحضير للوصول إلى متابعة الإقامات.' },
}

export function Founder() {
  const { lang, img } = useI18n()
  const portrait = img('about.founder', '')
  const t = TEXT[lang]
  return (
    <section className="frame"><div className="grid items-center gap-10 rounded-2xl bg-navy px-6 py-10 text-ivory/85 sm:px-12 sm:py-20 lg:grid-cols-[1fr_1.4fr] lg:gap-20 xl:px-20">
      {portrait && <Img id={portrait} alt="Fouad El Mheddeb" sizes="320px" className="aspect-[4/5] w-full max-w-72 rounded-2xl" />}
      <div><h2 className="h2 text-ivory">Fouad El Mheddeb</h2><p className="mt-2 text-champagne">{t.role}</p><p className="lead mt-6">{t.bio}</p></div>
    </div></section>
  )
}
