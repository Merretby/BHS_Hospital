import type { Localized } from '../types'

/** ILLUSTRATIVE testimonials for the prototype — not real guest reviews. */
export interface Testimonial {
  id: string
  name: string
  role: Localized
  quote: Localized
  rating: number
}

export const TESTIMONIALS: Testimonial[] = [
  {
    id: 't1', name: 'Claire M.', rating: 5,
    role: { fr: 'Consultante, séjour de 3 semaines', en: 'Consultant, 3-week stay', ar: 'مستشارة، إقامة لمدة 3 أسابيع' },
    quote: {
      fr: 'L’appartement était prêt à vivre dès l’arrivée : un vrai bureau, une cuisine équipée et un accueil attentif.',
      en: 'The apartment was ready to live in from day one: a real desk, a well-equipped kitchen and attentive hosts.',
      ar: 'كانت الشقة جاهزة للسكن منذ اليوم الأول: مكتب حقيقي ومطبخ مجهز ومضيفون منتبهون.',
    },
  },
  {
    id: 't2', name: 'Youssef A.', rating: 5,
    role: { fr: 'Relocation familiale', en: 'Family relocation', ar: 'انتقال عائلي' },
    quote: {
      fr: 'Nous cherchions un logement temporaire pour notre installation à Bruxelles. Tout a été simple et rassurant.',
      en: 'We needed a temporary home while settling in Brussels. Everything felt simple and reassuring.',
      ar: 'كنا بحاجة إلى سكن مؤقت أثناء استقرارنا في بروكسل. كان كل شيء بسيطًا ومطمئنًا.',
    },
  },
  {
    id: 't3', name: 'Daniel K.', rating: 4,
    role: { fr: 'Voyage d’affaires, quartier européen', en: 'Business trip, European Quarter', ar: 'رحلة عمل، الحي الأوروبي' },
    quote: {
      fr: 'À quelques minutes de mes réunions, calme le soir et une facturation claire pour mon entreprise.',
      en: 'Minutes from my meetings, quiet in the evening and clear invoicing for my company.',
      ar: 'على بُعد دقائق من اجتماعاتي، هادئ في المساء، وفوترة واضحة لشركتي.',
    },
  },
]
