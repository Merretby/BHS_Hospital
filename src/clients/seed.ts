import type { Tier } from '../cms/model'
import type { RequestStatus } from '../utils/requests'
import type { AccountStatus, BookingStatus, Category, Client, Db, Event, InvoiceStatus, Member, OrgRole, QuoteStatus, Traveller } from './model'
import { fullName } from './schema'

/**
 * Invented clients for the demonstration. None exists. Addresses use example.com, phone numbers come from
 * ranges reserved for fiction, amounts are not BHS prices. Dates follow today's date, so stays are always current.
 */
const shift = (days: number) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + days); return d }
const date = (days: number) => shift(days).toISOString().slice(0, 10)
const stamp = (days: number, hour = 10) => { const d = shift(days); d.setHours(hour, 15); return d.toISOString() }
const RITA = 'Rita Reservations'
const NORA = 'Nora Admin'

type MemberSeed = [id: string, first: string, last: string, job: string, dept: string, role: OrgRole, status?: AccountStatus]
let line = 10
const phone = (iso: string) => { line++; return iso === 'GB' ? `+44 7700 9001${line}` : `+33 6 39 98 00 ${line}` }

const clients: Client[] = []
const members: Member[] = []
const travellers: Traveller[] = []

function org(id: string, category: Category, days: number, status: AccountStatus, fields: Record<string, string>, people: MemberSeed[]) {
  const domain = `${fields.mail}.example.com`
  const { mail: _, ...rest } = fields
  clients.push({ id, category, status, createdAt: stamp(-days), mainId: people[0][0], fields: { language: 'Français', contactWay: 'E-mail', billingName: rest.orgName, billingAddress: `${rest.address}, ${rest.postcode} ${rest.city}`, billingEmail: `factures@${domain}`, website: `https://${domain}`, ...rest } })
  for (const [mid, firstName, lastName, jobTitle, department, role, s = 'active'] of people) members.push({ id: mid, clientId: id, firstName, lastName, jobTitle, department, role, status: s, email: `${firstName}.${lastName}@${domain}`.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''), phone: phone(rest.country) })
}
/** A traveller who is also a member shares the member's details. */
const asTraveller = (id: string, memberId: string) => {
  const { clientId, firstName, lastName, email, phone: p, jobTitle, department } = members.find((m) => m.id === memberId)!
  travellers.push({ id, clientId, memberId, firstName, lastName, email, phone: p, jobTitle, department, relation: '' })
}
const traveller = (id: string, clientId: string, firstName: string, lastName: string, jobTitle = '', department = '', relation = '') => travellers.push({ id, clientId, firstName, lastName, email: '', phone: '', jobTitle, department, relation })
function person(id: string, category: Category, days: number, status: AccountStatus, fields: Record<string, string>, self: string, family: [string, string, string][]) {
  const p = phone(fields.country)
  const email = `${fields.firstName}.${fields.lastName}@example.com`.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  clients.push({ id, category, status, createdAt: stamp(-days), fields: { language: 'Français', contactWay: 'E-mail', email, phone: p, ...fields } })
  travellers.push({ id: self, clientId: id, self: true, firstName: fields.firstName, lastName: fields.lastName, email, phone: p, jobTitle: '', department: '', relation: '' })
  family.forEach(([first, last, relation], i) => traveller(`${self}${'bcdef'[i]}`, id, first, last, '', '', relation))
}

org('CLI-1001', 'company', 210, 'active', { mail: 'exemple-conseil', orgName: 'Exemple Conseil SA', orgType: 'Entreprise', country: 'FR', sector: 'Conseil', regNo: 'DEMO 000 000 001', vat: 'DEMO-TVA-0001', address: '1 rue de l’Exemple', postcode: '75000', city: 'Paris', billingContact: 'Hugo Perrin', po: 'Un numéro de bon de commande est requis sur chaque facture.', areas: 'european-quarter,louise', stayType: 'Appartement avec services', tier: 'one', usualTravellers: '4', usualStay: '1 à 3 mois', ops: 'Bureau et bonne connexion Wi-Fi dans chaque appartement.' }, [
  ['M-101', 'Élise', 'Moreau', 'Directrice des opérations', 'Direction', 'admin'], ['M-102', 'Julien', 'Faure', 'Responsable mobilité', 'Services généraux', 'travel'], ['M-103', 'Nadia', 'Colin', 'Responsable RH', 'Ressources humaines', 'hr'], ['M-104', 'Hugo', 'Perrin', 'Comptable', 'Finance', 'finance'], ['M-105', 'Thomas', 'Girard', 'Consultant senior', 'Conseil', 'traveller'],
])
asTraveller('V-101', 'M-105')
asTraveller('V-102', 'M-102')
traveller('V-103', 'CLI-1001', 'Inès', 'Lambert', 'Consultante', 'Conseil')
traveller('V-104', 'CLI-1001', 'Paul', 'Renard', 'Chef de projet', 'Conseil')
org('CLI-1002', 'company', 150, 'active', { mail: 'fictis', orgName: 'Fictis Ingénierie GmbH', orgType: 'Entreprise', country: 'DE', sector: 'Ingénierie', regNo: 'DEMO 000 000 002', vat: 'DEMO-TVA-0002', address: 'Musterstrasse 2', postcode: '10000', city: 'Berlin', language: 'Anglais', billingContact: 'Lena Vogt', areas: 'ixelles', stayType: 'Appartement avec services', tier: 'two', usualTravellers: '3', usualStay: 'Plus de 3 mois', ops: 'Une place de parking par appartement si possible.' }, [
  ['M-201', 'Lena', 'Vogt', 'Office Manager', 'Administration', 'admin'], ['M-202', 'Jonas', 'Brandt', 'Travel Manager', 'Administration', 'travel'], ['M-203', 'Mila', 'Kern', 'Ingénieure', 'Projets', 'traveller', 'invited'],
])
asTraveller('V-201', 'M-203')
traveller('V-202', 'CLI-1002', 'Felix', 'Arndt', 'Ingénieur', 'Projets')
org('CLI-1003', 'company', 95, 'active', { mail: 'oi-modele', orgName: 'Organisation internationale Modèle', orgType: 'Organisation internationale', country: 'CH', sector: 'Coopération internationale', regNo: 'DEMO 000 000 003', address: '3 avenue du Modèle', postcode: '1200', city: 'Genève', billingContact: 'Service comptable', po: 'Joindre l’ordre de mission à la facture.', areas: 'european-quarter', stayType: 'Hôtel', tier: 'double', usualTravellers: '8', usualStay: 'Moins d’une semaine', ops: 'Chambres au même étage pour les réunions annuelles.' }, [
  ['M-301', 'Amélie', 'Roche', 'Cheffe de l’administration', 'Administration', 'admin'], ['M-302', 'David', 'Morel', 'Chargé des ressources humaines', 'Ressources humaines', 'hr'], ['M-303', 'Sofia', 'Marin', 'Assistante financière', 'Finance', 'finance'],
])
traveller('V-301', 'CLI-1003', 'Oscar', 'Blanc', 'Délégué', 'Programmes')
traveller('V-302', 'CLI-1003', 'Lucie', 'Fabre', 'Déléguée', 'Programmes')
traveller('V-303', 'CLI-1003', 'Adam', 'Keller', 'Interprète', 'Conférences')
org('CLI-1004', 'company', 6, 'invited', { mail: 'demo-logistique', orgName: 'Démo Logistique SARL', orgType: 'Entreprise', country: 'LU', sector: 'Transport et logistique', address: '4 rue de la Démo', postcode: '1000', city: 'Luxembourg', areas: '', stayType: 'Sans préférence' }, [['M-401', 'Marc', 'Weber', 'Gérant', 'Direction', 'admin', 'invited']])
org('CLI-1005', 'embassy', 180, 'active', { mail: 'ambassade-exemple', orgName: 'Ambassade Exemple', orgType: 'Ambassade', country: 'PT', sector: 'Diplomatie', address: '5 avenue de l’Exemple', postcode: '1000', city: 'Bruxelles', missionName: 'Ambassade Exemple à Bruxelles', delegationType: 'Délégation officielle', officialContact: 'Inês Duarte', missionDept: 'Service du protocole', billingContact: 'Rui Matos', areas: 'louise,european-quarter', stayType: 'Hôtel', tier: 'superior', usualTravellers: '10', usualStay: 'Moins d’une semaine', ops: 'Arrivées échelonnées. Accueil discret de la délégation.' }, [
  ['M-501', 'Inês', 'Duarte', 'Cheffe du protocole', 'Protocole', 'admin'], ['M-502', 'Tiago', 'Lopes', 'Attaché logistique', 'Protocole', 'travel'], ['M-503', 'Rui', 'Matos', 'Responsable financier', 'Administration', 'finance'], ['M-504', 'Clara', 'Nunes', 'Conseillère', 'Affaires économiques', 'traveller'],
])
asTraveller('V-501', 'M-504')
traveller('V-502', 'CLI-1005', 'Miguel', 'Reis', 'Délégué', 'Affaires économiques')
traveller('V-503', 'CLI-1005', 'Helena', 'Costa', 'Déléguée', 'Affaires culturelles')
org('CLI-1006', 'embassy', 60, 'active', { mail: 'mission-modele', orgName: 'Mission diplomatique Modèle', orgType: 'Mission diplomatique', country: 'JP', sector: 'Diplomatie', address: '6 rue du Modèle', postcode: '1050', city: 'Bruxelles', language: 'Anglais', missionName: 'Mission Modèle', delegationType: 'Personnel en rotation', officialContact: 'Kenji Mori', missionDept: 'Administration', areas: 'ixelles', stayType: 'Appartement avec services', tier: 'three', usualTravellers: '4', usualStay: '1 à 3 mois', ops: 'Appartements proches les uns des autres.' }, [
  ['M-601', 'Kenji', 'Mori', 'Premier secrétaire', 'Administration', 'admin'], ['M-602', 'Aya', 'Sato', 'Assistante RH', 'Administration', 'hr'],
])
traveller('V-601', 'CLI-1006', 'Ren', 'Ito', 'Attaché', 'Administration')

person('CLI-1007', 'patient', 75, 'active', { firstName: 'Samir', lastName: 'Haddad', country: 'MA', areas: 'louise', stayType: 'Appartement avec services', adults: '2', children: '1', bedrooms: '2 chambres', ops: 'Ascenseur et douche de plain-pied.', hospitalStay: '1', hospital: 'Hôpital Exemple, Bruxelles', hospitalNear: 'Moins de 15 minutes en voiture', hospitalFamily: '1' }, 'V-701', [['Leïla', 'Haddad', 'Conjointe'], ['Yanis', 'Haddad', 'Enfant']])
person('CLI-1008', 'patient', 40, 'active', { firstName: 'Monique', lastName: 'Lefort', country: 'FR', areas: 'city-centre', stayType: 'Hôtel', adults: '2', children: '0', bedrooms: 'Lits séparés', ops: 'Pas de marches à l’entrée.', hospitalStay: '1', hospital: 'Clinique Modèle, Bruxelles', hospitalNear: 'À pied (moins de 15 minutes)', hospitalFamily: '1' }, 'V-801', [['Bernard', 'Lefort', 'Conjoint']])
person('CLI-1009', 'patient', 12, 'suspended', { firstName: 'Andrei', lastName: 'Popa', country: 'RO', language: 'Anglais', stayType: 'Appartement avec services', adults: '1', children: '0', bedrooms: 'Studio', hospitalStay: '1', hospital: 'Hôpital Exemple, Bruxelles', hospitalNear: 'Sans préférence' }, 'V-901', [])
person('CLI-1010', 'family', 130, 'active', { firstName: 'Caroline', lastName: 'Petit', country: 'FR', areas: 'sablon,louise', stayType: 'Appartement avec services', adults: '2', children: '3', bedrooms: '3 chambres' }, 'V-1001', [['Antoine', 'Petit', 'Conjoint'], ['Zoé', 'Petit', 'Enfant'], ['Léo', 'Petit', 'Enfant'], ['Anna', 'Petit', 'Enfant']])
person('CLI-1011', 'family', 33, 'active', { firstName: 'Oliver', lastName: 'Hughes', country: 'GB', language: 'Anglais', areas: 'city-centre', stayType: 'Hôtel', adults: '2', children: '0', bedrooms: '1 chambre' }, 'V-1101', [['Emma', 'Hughes', 'Conjointe']])
person('CLI-1012', 'family', 3, 'active', { firstName: 'Fatima', lastName: 'Zahraoui', country: 'BE', areas: 'saint-gilles', stayType: 'Appartement avec services', adults: '2', children: '2', bedrooms: '2 chambres' }, 'V-1201', [['Omar', 'Zahraoui', 'Conjoint']])

const requests: Db['requests'] = []
const quotes: Db['quotes'] = []
const bookings: Db['bookings'] = []
const invoices: Db['invoices'] = []
interface Trip {
  client: string; by?: string; who: string[]; property: string; tier: Tier; from: number; nights: number; guests?: number; rooms?: number; asked: number; status: RequestStatus; ops?: string
  quote?: [status: QuoteStatus, amount: number]
  booking?: BookingStatus
  invoice?: InvoiceStatus
}
const FLORENCE = 'thon-residence-florence'
const BRISTOL = 'thon-hotel-bristol-stephanie'
const TRIPS: Trip[] = [
  { client: 'CLI-1001', by: 'M-102', who: ['V-101'], property: FLORENCE, tier: 'one', from: -12, nights: 45, asked: 40, status: 'confirmed', ops: 'Bureau dans l’appartement.', quote: ['accepted', 4950], booking: 'staying', invoice: 'pending' },
  { client: 'CLI-1001', by: 'M-103', who: ['V-103', 'V-104'], property: FLORENCE, tier: 'two', from: 20, nights: 30, asked: 9, status: 'quote', ops: 'Deux voyageurs, une chambre chacun.', quote: ['sent', 5400] },
  { client: 'CLI-1001', by: 'M-102', who: ['V-102', 'V-101'], property: BRISTOL, tier: 'double', from: -80, nights: 3, rooms: 2, asked: 100, status: 'confirmed', quote: ['accepted', 960], booking: 'done', invoice: 'paid' },
  { client: 'CLI-1002', by: 'M-202', who: ['V-201', 'V-202'], property: 'thon-residence-eu', tier: 'two', from: 15, nights: 92, asked: 25, status: 'confirmed', ops: 'Une place de parking.', quote: ['accepted', 14200], booking: 'confirmed', invoice: 'pending' },
  { client: 'CLI-1002', by: 'M-201', who: ['V-202'], property: 'thon-residence-parnasse', tier: 'one', from: 48, nights: 14, asked: 2, status: 'new' },
  { client: 'CLI-1003', by: 'M-302', who: ['V-301', 'V-302', 'V-303'], property: BRISTOL, tier: 'double', from: 33, nights: 4, guests: 8, rooms: 8, asked: 5, status: 'prepared', ops: 'Chambres au même étage. Une salle de réunion le deuxième jour.', quote: ['draft', 6200] },
  { client: 'CLI-1005', by: 'M-502', who: ['V-501', 'V-502', 'V-503'], property: BRISTOL, tier: 'superior', from: 9, nights: 3, guests: 10, rooms: 9, asked: 30, status: 'confirmed', ops: 'Trois arrivées échelonnées. Accueil discret.', quote: ['accepted', 5850], booking: 'confirmed', invoice: 'pending' },
  { client: 'CLI-1005', by: 'M-502', who: ['V-502'], property: 'stanhope-hotel-brussels', tier: 'suite', from: 40, nights: 2, asked: 20, status: 'cancelled', quote: ['declined', 1300] },
  { client: 'CLI-1006', by: 'M-602', who: ['V-601'], property: FLORENCE, tier: 'three', from: 27, nights: 60, guests: 4, asked: 4, status: 'new', ops: 'Appartement calme, sur un seul niveau.' },
  { client: 'CLI-1007', who: ['V-701', 'V-701b', 'V-701c'], property: FLORENCE, tier: 'two', from: 6, nights: 21, asked: 18, status: 'confirmed', ops: 'Ascenseur et douche de plain-pied.', quote: ['accepted', 3150], booking: 'confirmed', invoice: 'paid' },
  { client: 'CLI-1008', who: ['V-801', 'V-801b'], property: BRISTOL, tier: 'double', from: 16, nights: 5, asked: 7, status: 'quote', ops: 'Lits séparés, pas de marches à l’entrée.', quote: ['sent', 890] },
  { client: 'CLI-1010', who: ['V-1001', 'V-1001b', 'V-1001c', 'V-1001d', 'V-1001e'], property: FLORENCE, tier: 'three', from: -50, nights: 7, asked: 90, status: 'confirmed', quote: ['accepted', 1960], booking: 'done', invoice: 'pending' },
  { client: 'CLI-1011', who: ['V-1101', 'V-1101b'], property: 'thon-hotel-eu', tier: 'double', from: 24, nights: 3, asked: 11, status: 'review' },
]
TRIPS.forEach((t, i) => {
  const n = 1001 + i
  const stay = { property: t.property, tier: t.tier, checkIn: date(t.from), checkOut: date(t.from + t.nights), guests: t.guests ?? t.who.length, rooms: t.rooms ?? 1, travellerIds: t.who, ops: t.ops ?? '' }
  requests.push({ id: `DEM-${n}`, clientId: t.client, createdAt: stamp(-t.asked, 9), requesterId: t.by, status: t.status, manager: t.status === 'new' ? undefined : RITA, ...stay })
  if (t.quote) quotes.push({ id: `DEV-${n}`, requestId: `DEM-${n}`, date: date(2 - t.asked), validUntil: date(23 - t.asked), status: t.quote[0], amount: t.quote[1] })
  if (t.booking) bookings.push({ id: `RES-${n}`, clientId: t.client, requestId: `DEM-${n}`, status: t.booking, arrival: t.booking === 'confirmed' ? '' : '16:00', unit: '', ...stay })
  if (t.invoice) invoices.push({ id: `FAC-${n}`, bookingId: `RES-${n}`, amount: t.quote![1], issued: date(6 - t.asked), due: date(36 - t.asked), status: t.invoice })
})

/** The history follows from the records above, so it never contradicts them. */
function history(): Event[] {
  const list: Omit<Event, 'id'>[] = clients.map((c) => ({ clientId: c.id, type: 'created', detail: '', by: NORA, at: c.createdAt }))
  const by = (id?: string) => { const m = members.find((x) => x.id === id); return m && fullName(m) }
  for (const m of members.filter((x) => clients.every((c) => c.mainId !== x.id))) list.push({ clientId: m.clientId, type: 'memberAdded', detail: fullName(m), by: by(clients.find((c) => c.id === m.clientId)!.mainId)!, at: new Date(+new Date(clients.find((c) => c.id === m.clientId)!.createdAt) + 86_400_000).toISOString() })
  for (const r of requests) { const c = clients.find((x) => x.id === r.clientId)!; list.push({ clientId: r.clientId, type: 'requestCreated', detail: r.id, by: by(r.requesterId) ?? fullName(c.fields as { firstName: string; lastName: string }), at: r.createdAt }) }
  for (const q of quotes) list.push({ clientId: requests.find((r) => r.id === q.requestId)!.clientId, type: q.status === 'draft' ? 'quoteDraft' : 'quoteSent', detail: q.id, by: RITA, at: `${q.date}T13:20:00.000Z` })
  const later = (iso: string, days: number, hour: string) => `${new Date(+new Date(iso) + days * 86_400_000).toISOString().slice(0, 10)}T${hour}:00.000Z`
  for (const b of bookings) list.push({ clientId: b.clientId, type: 'bookingConfirmed', detail: b.id, by: RITA, at: later(requests.find((r) => r.id === b.requestId)!.createdAt, 4, '14:05') })
  for (const f of invoices) list.push({ clientId: bookings.find((b) => b.id === f.bookingId)!.clientId, type: 'invoiceCreated', detail: f.id, by: NORA, at: later(requests.find((r) => r.id === bookings.find((b) => b.id === f.bookingId)!.requestId)!.createdAt, 6, '09:40') })
  return list.map((e, i) => ({ ...e, id: `H-${i}` }))
}

const note = (n: number, clientId: string, scope: 'general' | 'property', text: string, author: string, authorId: string, days: number) => ({ id: `N-${n}`, clientId, scope, text, author, authorId, at: stamp(-days, 15) })
export const seedDb = (): Db => structuredClone({
  clients, members, travellers, requests, quotes, bookings, invoices, events: history(),
  notes: [
    note(1, 'CLI-1001', 'general', 'Exemple : client régulier. Prévenir Julien Faure avant toute modification de dates.', RITA, 'u4', 38),
    note(2, 'CLI-1001', 'property', 'Exemple : vérifier que le bureau est installé avant l’arrivée.', 'Paul Property', 'u3', 14),
    note(3, 'CLI-1005', 'general', 'Exemple : la liste définitive des voyageurs arrive une semaine avant le séjour.', RITA, 'u4', 22),
    note(4, 'CLI-1005', 'property', 'Exemple : prévoir une entrée discrète pour la première arrivée.', 'Paul Property', 'u3', 8),
    note(5, 'CLI-1009', 'general', 'Exemple : compte suspendu à la demande du client.', NORA, 'u1', 5),
    note(6, 'CLI-1010', 'general', 'Exemple : relancer pour la facture en attente.', NORA, 'u1', 10),
  ],
})
