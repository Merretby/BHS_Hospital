import { COUNTRIES } from '../data/countries'
import { locale } from '../admin/i18n'
import type { Category, View } from './model'
import { isOrg } from './model'

export type Section = 'org' | 'mission' | 'person' | 'contact' | 'reach' | 'billing' | 'orgPrefs' | 'personPrefs' | 'hospital'
export type Options = readonly (readonly [string, string])[]
export interface Field {
  key: string
  label: string
  type?: 'email' | 'tel' | 'url' | 'number' | 'area' | 'select' | 'multi' | 'bool' | 'country'
  options?: Options
  required?: boolean
  hint?: string
  /** Shown only when another tick box is on */
  when?: string
}
const pairs = (...list: string[]): Options => list.map((x) => [x, x])
export const LANGUAGES = pairs('Français', 'Anglais', 'Néerlandais', 'Arabe', 'Autre')
export const AREAS_FR: Options = [['louise', 'Louise'], ['european-quarter', 'Quartier européen'], ['city-centre', 'Centre-ville'], ['ixelles', 'Ixelles'], ['sablon', 'Sablon'], ['saint-gilles', 'Saint-Gilles']]
export const TIER_OPTIONS: Options = [['studio', 'Studio'], ['one', 'Appartement 1 chambre'], ['two', 'Appartement 2 chambres'], ['three', 'Appartement 3 chambres'], ['double', 'Chambre double'], ['superior', 'Chambre supérieure'], ['suite', 'Suite']]
export const TIER_FR = Object.fromEntries(TIER_OPTIONS)
const STAY_TYPES = pairs('Appartement avec services', 'Hôtel', 'Sans préférence')
const CONTACT_WAYS = pairs('E-mail', 'Téléphone', 'WhatsApp')
export const NO_MEDICAL = 'N’indiquez aucun diagnostic ni autre information médicale.'

export const SECTIONS: Record<Section, { title: string; note?: string; fields: Field[] }> = {
  org: { title: 'Informations de l’organisation', fields: [
    { key: 'orgName', label: 'Nom de l’organisation', required: true },
    { key: 'orgType', label: 'Type d’organisation', type: 'select', options: pairs('Entreprise', 'Organisation internationale', 'Association', 'Ambassade', 'Mission diplomatique', 'Autre'), required: true },
    { key: 'country', label: 'Pays', type: 'country', required: true },
    { key: 'sector', label: 'Secteur d’activité' },
    { key: 'regNo', label: 'Numéro d’enregistrement (facultatif)' },
    { key: 'website', label: 'Site web (facultatif)', type: 'url' },
    { key: 'address', label: 'Adresse' },
    { key: 'postcode', label: 'Code postal' },
    { key: 'city', label: 'Ville' },
    { key: 'language', label: 'Langue préférée', type: 'select', options: LANGUAGES },
  ] },
  mission: { title: 'Mission diplomatique', fields: [
    { key: 'missionName', label: 'Nom de l’ambassade ou de la mission' },
    { key: 'delegationType', label: 'Type de délégation', type: 'select', options: pairs('Délégation officielle', 'Délégation technique', 'Personnel en rotation', 'Visite ministérielle', 'Autre') },
    { key: 'officialContact', label: 'Personne de contact officielle' },
    { key: 'missionDept', label: 'Département ou mission' },
  ] },
  person: { title: 'Informations personnelles', fields: [
    { key: 'firstName', label: 'Prénom', required: true },
    { key: 'lastName', label: 'Nom', required: true },
    { key: 'country', label: 'Pays de résidence', type: 'country', required: true },
    { key: 'language', label: 'Langue préférée', type: 'select', options: LANGUAGES },
  ] },
  contact: { title: 'Contact principal', fields: [
    { key: 'firstName', label: 'Prénom', required: true },
    { key: 'lastName', label: 'Nom', required: true },
    { key: 'jobTitle', label: 'Fonction' },
    { key: 'email', label: 'E-mail', type: 'email', required: true },
    { key: 'phone', label: 'Téléphone', type: 'tel' },
    { key: 'contactWay', label: 'Moyen de contact préféré', type: 'select', options: CONTACT_WAYS },
  ] },
  reach: { title: 'Coordonnées', fields: [
    { key: 'email', label: 'E-mail', type: 'email', required: true },
    { key: 'phone', label: 'Téléphone', type: 'tel' },
    { key: 'contactWay', label: 'Moyen de contact préféré', type: 'select', options: CONTACT_WAYS },
  ] },
  billing: { title: 'Informations de facturation', note: 'Aucune donnée de carte bancaire n’est demandée.', fields: [
    { key: 'billingName', label: 'Société à facturer' },
    { key: 'billingAddress', label: 'Adresse de facturation' },
    { key: 'vat', label: 'Numéro de TVA (facultatif)' },
    { key: 'billingContact', label: 'Contact de facturation' },
    { key: 'billingEmail', label: 'E-mail de facturation', type: 'email' },
    { key: 'po', label: 'Exigences de bon de commande (facultatif)', type: 'area' },
  ] },
  orgPrefs: { title: 'Préférences d’hébergement', fields: [
    { key: 'areas', label: 'Quartiers préférés', type: 'multi', options: AREAS_FR },
    { key: 'stayType', label: 'Type d’hébergement préféré', type: 'select', options: STAY_TYPES },
    { key: 'tier', label: 'Catégorie préférée', type: 'select', options: TIER_OPTIONS },
    { key: 'usualTravellers', label: 'Nombre habituel de voyageurs', type: 'number' },
    { key: 'usualStay', label: 'Durée habituelle du séjour', type: 'select', options: pairs('Moins d’une semaine', '1 à 4 semaines', '1 à 3 mois', 'Plus de 3 mois') },
    { key: 'ops', label: 'Besoins opérationnels particuliers', type: 'area', hint: 'Par exemple : arrivées échelonnées, chambres au même étage.' },
  ] },
  personPrefs: { title: 'Préférences de séjour', fields: [
    { key: 'areas', label: 'Quartiers préférés', type: 'multi', options: AREAS_FR },
    { key: 'stayType', label: 'Type d’hébergement', type: 'select', options: STAY_TYPES },
    { key: 'adults', label: 'Nombre d’adultes', type: 'number' },
    { key: 'children', label: 'Nombre d’enfants', type: 'number' },
    { key: 'bedrooms', label: 'Configuration des chambres', type: 'select', options: pairs('Studio', '1 chambre', '2 chambres', '3 chambres', 'Lits séparés') },
    { key: 'ops', label: 'Besoins d’accessibilité (facultatif)', type: 'area', hint: `Par exemple : ascenseur, douche de plain-pied. ${NO_MEDICAL}` },
  ] },
  hospital: { title: 'Séjour lié à une visite hospitalière', note: `Ces informations servent uniquement à choisir un hébergement proche. ${NO_MEDICAL}`, fields: [
    { key: 'hospitalStay', label: 'Le séjour est lié à une visite dans un hôpital ou un établissement médical', type: 'bool' },
    { key: 'hospital', label: 'Nom de l’hôpital ou de l’établissement', when: 'hospitalStay' },
    { key: 'hospitalNear', label: 'Proximité souhaitée', type: 'select', options: pairs('À pied (moins de 15 minutes)', 'Moins de 15 minutes en voiture', 'Moins de 30 minutes en voiture', 'Sans préférence'), when: 'hospitalStay' },
    { key: 'hospitalFamily', label: 'Des membres de la famille accompagnent le séjour', type: 'bool', when: 'hospitalStay' },
  ] },
}
export const infoSections = (c: Category): Section[] => (isOrg(c) ? (c === 'embassy' ? ['org', 'mission', 'contact'] : ['org', 'contact']) : ['person', 'reach'])
export const prefSections = (c: Category): Section[] => (isOrg(c) ? ['orgPrefs'] : c === 'patient' ? ['personPrefs', 'hospital'] : ['personPrefs'])
export const keysOf = (...list: Section[]) => list.flatMap((s) => SECTIONS[s].fields.map((f) => f.key))
/** The main contact is a member, so those values come from the member's own record. */
export const valuesOf = (v: Pick<View, 'fields' | 'main'>, s: Section): Record<string, string> => (s === 'contact' && v.main ? { ...v.fields, ...v.main } : v.fields)

const names: Record<string, Intl.DisplayNames> = {}
export const countryName = (iso?: string) => (iso ? ((names[locale()] ??= new Intl.DisplayNames([locale()], { type: 'region' })).of(iso) ?? iso) : '')
const countries: Record<string, Options> = {}
export const countryOptions = () => (countries[locale()] ??= [...new Set(COUNTRIES.map((c) => c.iso))].map((iso) => [iso, countryName(iso)] as const).sort((a, b) => a[1].localeCompare(b[1], locale())))

export const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
export function check(fields: Field[], values: Record<string, string>) {
  const errors: Record<string, string> = {}
  for (const f of fields) {
    if (f.when && !values[f.when]) continue
    const v = (values[f.key] ?? '').trim()
    if (!v) { if (f.required) errors[f.key] = 'Ce champ est obligatoire.' }
    else if (f.type === 'email' && !EMAIL.test(v)) errors[f.key] = 'Indiquez une adresse e-mail valide.'
    else if (f.type === 'tel' && !/^\+?[\d\s().-]{6,20}$/.test(v)) errors[f.key] = 'Indiquez un numéro valide, par exemple +32 2 000 00 00.'
    else if (f.type === 'url' && !/^https?:\/\/[^\s.]+\.\S+$/.test(v)) errors[f.key] = 'L’adresse doit commencer par https://'
    else if (f.type === 'number' && !/^\d{1,3}$/.test(v)) errors[f.key] = 'Indiquez un nombre entier.'
  }
  return errors
}

export const day = (iso?: string) => (iso ? new Intl.DateTimeFormat(locale(), { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(iso.length === 10 ? `${iso}T12:00` : iso)) : '')
export const money = (n: number) => new Intl.NumberFormat(locale(), { style: 'currency', currency: 'EUR' }).format(n)
export const fullName = (p: { firstName: string; lastName: string }) => `${p.firstName} ${p.lastName}`.trim()
export const today = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 10) }
