import { Mail, Phone, type LucideIcon } from 'lucide-react'
import { tx } from '../admin/i18n'
import { Panel } from '../admin/ui'
import { WhatsAppIcon } from '../components/ui'
import { SITE, telHref, waHref } from '../config/site'
import { allowed } from '../clients/portal'
import { big, Title, type Screen } from './kit'
import { NextSteps } from './NewRequest'

const HELLO = 'Bonjour BHS, j’ai une question sur mon espace client.'
const Way = ({ href, icon: Icon, label, value }: { href: string; icon: LucideIcon; label: string; value: string }) => <a href={href} className="flex min-h-16 min-w-0 items-center gap-3.5 rounded-xl border border-line px-4 py-3 transition-colors hover:border-champagne hover:bg-ivory/60"><Icon className="size-5 shrink-0 text-gold" strokeWidth={1.5} aria-hidden /><span className="min-w-0 leading-snug"><span className="block font-semibold text-navy">{tx(label)}</span><span dir="ltr" className="block text-sm rtl:text-right text-muted [overflow-wrap:anywhere]">{value}</span></span></a>

/** The real contact details of BHS. The WhatsApp text holds no personal data, because it travels in a link. */
export function ContactWays() {
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      <a href={waHref(tx(HELLO))} target="_blank" rel="noopener noreferrer" className={big('primary', 'min-h-16')}><WhatsAppIcon className="size-5" />{tx('Écrire sur WhatsApp')}</a>
      <Way href={telHref(SITE.officePhone)} icon={Phone} label="Téléphoner" value={SITE.officePhone} />
      <Way href={`mailto:${SITE.email}`} icon={Mail} label="Envoyer un e-mail" value={SITE.email} />
    </div>
  )
}

const QUESTIONS: [string, string, boolean?][] = [
  ['Ma demande est envoyée. Mon logement est-il réservé ?', 'Non. BHS vous prépare d’abord un devis. Votre séjour est réservé lorsque BHS vous envoie sa confirmation écrite, après votre accord sur le devis.'],
  ['Où se trouve mon devis ?', 'Il apparaît sur la page d’accueil dès que BHS l’envoie, avec les boutons « Accepter le devis » et « Refuser ».', true],
  ['Puis-je modifier ou annuler ma demande ?', 'Oui. Ouvrez « Demandes & séjours », puis utilisez « Modifier la demande » ou « Annuler la demande » sur la carte du séjour. Quand le devis est en préparation, écrivez à BHS pour toute modification.', true],
  ['Où récupérer les clés ?', 'La réception et le logement peuvent se trouver à des adresses différentes. Une fois votre réservation confirmée, ouvrez « Arrivée, clés et assistance » sur la carte de votre séjour.'],
  ['Comment prolonger mon séjour ou signaler un problème ?', 'Ouvrez la carte de votre séjour confirmé, puis « Arrivée, clés et assistance ». Les boutons ouvrent une conversation WhatsApp avec BHS.'],
  ['Puis-je payer ici ?', 'Non. Cet espace ne demande jamais de carte bancaire, de passeport ou d’information médicale.'],
]
export function Help({ a, title }: Screen) {
  const can = allowed(a, 'requests')
  return (
    <>
      <Title title={title} lead="Une question ? Contactez BHS, ou lisez les réponses ci-dessous." />
      <div className="space-y-5">
        <Panel title="Parler à BHS"><ContactWays /></Panel>
        <Panel title="Comment se passe une réservation"><NextSteps from={0} /></Panel>
        <Panel title="Questions fréquentes" flush><div>{QUESTIONS.filter(([, , own]) => can || !own).map(([q, answer]) => <details key={q} className="group border-t border-line"><summary className="flex min-h-13 cursor-pointer list-none items-center justify-between gap-4 px-5 py-3 font-semibold text-navy hover:bg-ivory/70 focus-visible:-outline-offset-2 [&::-webkit-details-marker]:hidden">{tx(q)}<span className="text-xl leading-none text-gold transition-transform group-open:rotate-45" aria-hidden>+</span></summary><p className="max-w-3xl px-5 pb-5">{tx(answer)}</p></details>)}</div></Panel>
      </div>
    </>
  )
}
