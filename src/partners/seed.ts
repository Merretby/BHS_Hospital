import { today } from '../clients/schema'
import { nextDay, EMPTY_PRICE } from './rules'
import type { Audit, AuditType, Content, Db, Partner, Price, Submission, Unit } from './model'

/**
 * Invented partners, so every screen has something to show. Names say that they are fictional, e-mail addresses use
 * example.com, phone numbers come from ranges reserved for fiction. Photos are the representative photos of the website.
 * No property of a sample partner is on the public website until someone publishes it from the admin.
 */
const ago = (hours: number) => new Date(Date.now() - hours * 3600_000).toISOString()
const BHS = 'Paul Property'
const unit = (id: string, name: string, tier: Unit['tier'], count: number, guests: number, more: Partial<Unit> = {}): Unit => ({ id, name, tier, count: String(count), guests: String(guests), bedrooms: '', bathrooms: '1', size: '', beds: '', text: '', ...more })
const price = (nightly: string, more: Partial<Price> = {}): Price => ({ ...EMPTY_PRICE, nightly, taxes: 'Taxe de séjour non comprise', cancellation: 'Sans frais jusqu’à 7 jours avant l’arrivée', ...more })

export function seedDb(): Db {
  const now = today()
  const on = (n: number) => nextDay(now, n)
  const partners: Partner[] = [
    { id: 'PAR-1001', type: 'company', status: 'approved', createdAt: ago(2100), fields: { fullName: 'Hugo Modèle', email: 'hugo.modele@example.com', phone: '+44 20 7946 0101', country: 'BE', language: 'fr', companyName: 'Résidences Modèle (démo)', regNo: 'DEMO 0000.000.001', address: 'Rue de l’Exemple 10, 1000 Bruxelles', website: 'https://www.example.com', contactPerson: 'Hugo Modèle', businessEmail: 'contact.residences@example.com' } },
    { id: 'PAR-1002', type: 'individual', status: 'approved', createdAt: ago(1500), fields: { fullName: 'Julie Fictive', email: 'julie.fictive@example.com', phone: '+44 20 7946 0102', country: 'BE', language: 'en', legalName: 'Julie Fictive', address: 'Avenue de l’Exemple 22, 1050 Bruxelles', authority: 'owner', contactInfo: '' } },
    { id: 'PAR-1003', type: 'company', status: 'pending', createdAt: ago(20), fields: { fullName: 'Sam Voorbeeld', email: 'sam.voorbeeld@example.com', phone: '+44 20 7946 0103', country: 'NL', language: 'nl', companyName: 'Hotel Voorbeeld (demo)', regNo: 'DEMO 00000003', address: 'Voorbeeldstraat 3, Bruxelles', website: '', contactPerson: 'Sam Voorbeeld', businessEmail: 'reservations.voorbeeld@example.com' } },
    { id: 'PAR-1004', type: 'individual', status: 'info', reason: 'Merci d’ajouter l’autorisation du propriétaire : vous gérez l’appartement pour une autre personne.', createdAt: ago(90), fields: { fullName: 'Omar Exemple', email: 'omar.exemple@example.com', phone: '+44 20 7946 0104', country: 'FR', language: 'ar', legalName: 'Omar Exemple', address: 'Rue de la Démo 4, 1060 Bruxelles', authority: 'manager', contactInfo: '' } },
    { id: 'PAR-1005', type: 'company', status: 'suspended', reason: 'Les documents de la société ont expiré.', createdAt: ago(3000), fields: { fullName: 'Lena Sample', email: 'lena.sample@example.com', phone: '+44 20 7946 0105', country: 'DE', language: 'en', companyName: 'Sample City Stays (demo)', regNo: 'DEMO 000005', address: 'Rue du Modèle 5, 1000 Bruxelles', website: '', contactPerson: 'Lena Sample', businessEmail: 'team.sample@example.com' } },
  ]
  const residence: Content = {
    fields: { name: 'Résidence Modèle Louise (démo)', kind: 'residence', isOther: '', description: 'Résidence avec services fictive, créée pour la démonstration de l’espace partenaire.', address: 'Rue de l’Exemple 12', city: 'Bruxelles', country: 'BE', area: 'Louise', contactName: 'Accueil Modèle', contactPhone: '+44 20 7946 0111', contactEmail: '', bedrooms: '', bathrooms: '', guests: '4', size: '', facilities: 'kitchen,wifi,lift,washer,desk', access: 'Une marche à l’entrée. Ascenseur à tous les étages.', checkIn: 'Dès 15h00, clés remises par BHS', checkOut: 'Avant 11h00', housekeeping: 'Une fois par semaine', services: '' },
    units: [unit('U-1', 'Studio', 'studio', 6, 2, { beds: 'Un lit double' }), unit('U-2', 'Appartement une chambre', 'one', 4, 3, { bedrooms: '1', beds: 'Un lit double, un canapé-lit' })],
    photos: [{ id: 'living-bright', place: '', text: 'Séjour (photo d’illustration)' }, { id: 'kitchen-white', place: 'U-1', text: 'Cuisine (photo d’illustration)' }, { id: 'bedroom-oak', place: 'U-2', text: 'Chambre (photo d’illustration)' }], cover: 'living-bright',
  }
  const flat: Content = {
    fields: { name: 'Appartement Fictif Ixelles (démo)', kind: 'furnished', isOther: '', description: 'Appartement meublé fictif, créé pour la démonstration de l’espace partenaire.', address: 'Avenue de l’Exemple 22', city: 'Bruxelles', country: 'BE', area: 'Ixelles', contactName: 'Julie Fictive', contactPhone: '+44 20 7946 0102', contactEmail: '', bedrooms: '2', bathrooms: '1', guests: '4', size: '', facilities: 'kitchen,wifi,washer,tv', access: 'Troisième étage sans ascenseur.', checkIn: 'Dès 16h00', checkOut: 'Avant 11h00', housekeeping: '', services: '' },
    units: [unit('U-3', 'Appartement deux chambres', 'two', 1, 4, { bedrooms: '2', beds: 'Un lit double, deux lits simples' })],
    photos: [{ id: 'living-parquet', place: '', text: 'Séjour (photo d’illustration)' }, { id: 'bedroom-plants', place: 'U-3', text: 'Chambre (photo d’illustration)' }], cover: 'living-parquet',
  }
  const hotel: Content = {
    fields: { ...residence.fields, name: 'Aparthotel Modèle Centre (démo)', kind: 'aparthotel', description: 'Appart’hôtel fictif, en attente de l’examen de BHS.', address: 'Rue de la Démo 8', area: 'Centre', facilities: 'wifi,lift,reception,breakfast', guests: '3' },
    units: [unit('U-4', 'Chambre double standard', 'double', 12, 2, { beds: 'Un lit double' }), unit('U-5', 'Suite', 'suite', 2, 3, { beds: 'Un lit double, un canapé-lit' })],
    photos: [{ id: 'hotel-modern', place: 'U-4', text: 'Chambre double (photo d’illustration)' }], cover: 'hotel-modern',
  }
  const approved = (id: string, kind: Submission['kind'], partnerId: string, by: string, hours: number, rest: Partial<Submission>): Submission => ({ id, kind, partnerId, status: 'approved', createdAt: ago(hours), submittedAt: ago(hours), note: '', proposed: {}, steps: [{ at: ago(hours), by, action: 'submitted', text: '' }, { at: ago(hours - 20), by: BHS, bhs: true, action: 'approved', text: '' }], ...rest })
  const pending = (id: string, kind: Submission['kind'], partnerId: string, by: string, hours: number, rest: Partial<Submission>): Submission => ({ id, kind, partnerId, status: 'pending', createdAt: ago(hours), submittedAt: ago(hours), note: '', proposed: {}, steps: [{ at: ago(hours), by, action: 'submitted', text: '' }], ...rest })
  const [hugo, julie, , omar] = partners.map((p) => p.fields.fullName)
  const oldPrice = price('95', { weekly: '610', monthly: '2150', cleaning: '60' })
  const subs: Submission[] = [
    ...partners.map((p, i): Submission => (p.status === 'approved' || p.status === 'suspended'
      ? approved(`S-10${i + 1}0`, 'registration', p.id, p.fields.fullName, 1400 + i * 300, { createdAt: p.createdAt, submittedAt: p.createdAt, proposed: { fields: p.fields } })
      : pending(`S-10${i + 1}0`, 'registration', p.id, p.fields.fullName, p.status === 'info' ? 90 : 20, { proposed: { fields: p.fields }, ...(p.status === 'info' && { status: 'changes' as const, steps: [{ at: ago(90), by: omar, action: 'submitted' as const, text: '' }, { at: ago(70), by: BHS, bhs: true, action: 'changes' as const, text: p.reason! }] }) }))),
    approved('S-1101', 'property', 'PAR-1001', hugo, 1300, { propertyId: 'PRO-1001', proposed: { content: residence } }),
    approved('S-1102', 'property', 'PAR-1002', julie, 1200, { propertyId: 'PRO-1002', proposed: { content: flat } }),
    pending('S-1103', 'property', 'PAR-1001', hugo, 30, { propertyId: 'PRO-1003', proposed: { content: hotel }, note: 'D’autres photos suivront.' }),
    approved('S-1201', 'price', 'PAR-1001', hugo, 1100, { propertyId: 'PRO-1001', unitId: 'U-1', proposed: { price: oldPrice, from: on(-45) } }),
    pending('S-1202', 'price', 'PAR-1001', hugo, 16, { propertyId: 'PRO-1001', unitId: 'U-1', proposed: { price: price('105', { weekly: '665', monthly: '2300', cleaning: '60' }), from: on(30) }, note: 'Nouveau tarif dès le mois prochain.' }),
    { ...pending('S-1203', 'price', 'PAR-1002', julie, 60, { propertyId: 'PRO-1002', unitId: 'U-3', proposed: { price: price('140'), from: on(10) } }), status: 'changes', steps: [{ at: ago(60), by: julie, action: 'submitted', text: '' }, { at: ago(40), by: BHS, bhs: true, action: 'changes', text: 'Merci d’ajouter le tarif mensuel et de préciser si le ménage est compris.' }] },
    approved('S-1301', 'availability', 'PAR-1001', hugo, 1000, { propertyId: 'PRO-1001', unitId: 'U-1', proposed: { ranges: [{ from: on(-30), to: on(90), free: 6 }] }, segments: [{ from: on(-30), to: on(90), after: 6 }] }),
    approved('S-1302', 'availability', 'PAR-1002', julie, 900, { propertyId: 'PRO-1002', unitId: 'U-3', proposed: { ranges: [{ from: on(-10), to: on(60), free: 1 }] }, segments: [{ from: on(-10), to: on(60), after: 1 }] }),
    pending('S-1303', 'availability', 'PAR-1001', hugo, 5, { propertyId: 'PRO-1001', unitId: 'U-1', proposed: { ranges: [{ from: on(8), to: on(14), free: 2 }, { from: on(15), to: on(17), free: 0 }] }, note: 'Travaux dans une partie du bâtiment.' }),
    { ...pending('S-1304', 'availability', 'PAR-1002', julie, 200, { propertyId: 'PRO-1002', unitId: 'U-3', proposed: { ranges: [{ from: on(20), to: on(24), free: 0 }] } }), status: 'rejected', segments: [{ from: on(20), to: on(24), before: 1, after: 0 }], steps: [{ at: ago(200), by: julie, action: 'submitted', text: '' }, { at: ago(180), by: BHS, bhs: true, action: 'rejected', text: 'BHS prépare un devis pour ces dates. Merci de les garder ouvertes ou de nous en parler d’abord.' }] },
  ]
  let n = 0
  const audit = (partnerId: string, hours: number, type: AuditType, by: string, more: Partial<Audit> = {}): Audit => ({ id: `A-seed-${n++}`, partnerId, type, by, at: ago(hours), detail: '', ...more })
  const staff = { bhs: true }
  const audits: Audit[] = [
    ...partners.map((p) => audit(p.id, (Date.now() - Date.parse(p.createdAt)) / 3600_000, 'registered', p.fields.fullName)),
    audit('PAR-1001', 1380, 'partnerApproved', BHS, staff), audit('PAR-1002', 1300, 'partnerApproved', BHS, staff), audit('PAR-1005', 2900, 'partnerApproved', BHS, staff),
    audit('PAR-1005', 400, 'partnerSuspended', 'Nora Admin', { ...staff, detail: 'Les documents de la société ont expiré.' }), audit('PAR-1004', 70, 'partnerInfo', BHS, { ...staff, detail: partners[3].reason }),
    audit('PAR-1001', 1300, 'propertySubmitted', hugo, { propertyId: 'PRO-1001' }), audit('PAR-1001', 1280, 'propertyApproved', BHS, { ...staff, propertyId: 'PRO-1001' }),
    audit('PAR-1002', 1200, 'propertySubmitted', julie, { propertyId: 'PRO-1002' }), audit('PAR-1002', 1180, 'propertyApproved', BHS, { ...staff, propertyId: 'PRO-1002' }),
    audit('PAR-1001', 1080, 'priceApproved', BHS, { ...staff, propertyId: 'PRO-1001', detail: 'Studio' }), audit('PAR-1001', 980, 'availabilityApproved', BHS, { ...staff, propertyId: 'PRO-1001', detail: 'Studio' }),
    audit('PAR-1002', 880, 'availabilityApproved', BHS, { ...staff, propertyId: 'PRO-1002', detail: 'Appartement deux chambres' }), audit('PAR-1002', 180, 'availabilityRejected', BHS, { ...staff, propertyId: 'PRO-1002', detail: 'Appartement deux chambres' }),
    audit('PAR-1002', 40, 'priceChanges', BHS, { ...staff, propertyId: 'PRO-1002', detail: 'Appartement deux chambres' }), audit('PAR-1001', 30, 'propertySubmitted', hugo, { propertyId: 'PRO-1003' }),
    audit('PAR-1001', 16, 'priceSubmitted', hugo, { propertyId: 'PRO-1001', detail: 'Studio' }), audit('PAR-1001', 5, 'availabilitySubmitted', hugo, { propertyId: 'PRO-1001', detail: 'Studio' }),
    audit('PAR-1001', 300, 'booked', 'Rita Reservations', { ...staff, propertyId: 'PRO-1001', detail: 'PB-1001' }),
  ].sort((a, b) => b.at.localeCompare(a.at))
  return {
    partners, subs, audit: audits, logins: {}, docs: [],
    properties: [
      { id: 'PRO-1001', partnerId: 'PAR-1001', status: 'approved', createdAt: ago(1310), live: residence },
      { id: 'PRO-1002', partnerId: 'PAR-1002', status: 'approved', createdAt: ago(1210), live: flat },
      { id: 'PRO-1003', partnerId: 'PAR-1001', status: 'pending', createdAt: ago(50), draft: hotel },
    ],
    prices: [{ propertyId: 'PRO-1001', unitId: 'U-1', price: oldPrice, from: on(-45), at: ago(1080), subId: 'S-1201' }],
    calendar: [{ unitId: 'U-1', from: on(-30), to: on(90), free: 6, at: ago(980), subId: 'S-1301' }, { unitId: 'U-3', from: on(-10), to: on(60), free: 1, at: ago(880), subId: 'S-1302' }],
    agreements: [{ id: 'AG-1001', partnerId: 'PAR-1001', title: 'Accord de partenariat (démo)', status: 'shared', from: '', to: '', terms: {}, at: ago(700) }],
    requests: [
      { id: 'REQ-1001', partnerId: 'PAR-1001', propertyId: 'PRO-1001', unitId: 'U-1', checkIn: on(12), checkOut: on(19), guests: 2, units: 1, needs: 'Arrivée tardive, vers 22h00.', asks: ['availability', 'price', 'ops'], text: 'Pouvez-vous accueillir ce séjour ?', at: ago(6), by: 'Rita Reservations', status: 'asked', answers: [] },
      { id: 'REQ-1002', partnerId: 'PAR-1001', propertyId: 'PRO-1001', unitId: 'U-2', checkIn: on(6), checkOut: on(20), guests: 2, units: 1, needs: 'Deux jeux de clés.', asks: ['availability', 'conditions'], text: '', at: ago(400), by: 'Rita Reservations', status: 'booked', answers: [{ at: ago(380), by: hugo, kind: 'available', text: '', price: '' }], booking: { id: 'PB-1001', at: ago(300), status: 'confirmed', arrival: '16:00' } },
    ],
    talks: [
      { id: 'T-1001', partnerId: 'PAR-1001', topic: 'availability', title: 'Studio : dates des travaux', propertyId: 'PRO-1001', subId: 'S-1303', status: 'open', owner: 'u3', readPartner: ago(4), readBhs: ago(6), messages: [{ id: 'M-1', by: hugo, at: ago(5), text: 'Bonjour, nous avons des travaux dans une partie du bâtiment. J’ai envoyé les nouvelles disponibilités des studios.', files: [] }] },
      { id: 'T-1002', partnerId: 'PAR-1002', topic: 'price', title: 'Tarif de l’appartement', propertyId: 'PRO-1002', subId: 'S-1203', status: 'open', owner: 'u3', readPartner: ago(50), readBhs: ago(39), messages: [{ id: 'M-2', bhs: true, by: BHS, at: ago(40), text: 'Merci d’ajouter le tarif mensuel et de préciser si le ménage est compris.', files: [], ask: true }] },
      { id: 'T-1003', partnerId: 'PAR-1004', topic: 'registration', title: 'Votre inscription', subId: 'S-1040', status: 'open', readPartner: ago(80), readBhs: ago(69), messages: [{ id: 'M-3', bhs: true, by: BHS, at: ago(70), text: partners[3].reason!, files: [], ask: true }] },
      { id: 'T-1004', partnerId: 'PAR-1001', topic: 'booking', title: 'Clés pour la prochaine arrivée', propertyId: 'PRO-1001', requestId: 'REQ-1002', status: 'resolved', owner: 'u4', readPartner: ago(200), readBhs: ago(200), messages: [{ id: 'M-4', bhs: true, by: 'Rita Reservations', at: ago(290), text: 'Pourriez-vous préparer deux jeux de clés ?', files: [] }, { id: 'M-5', by: hugo, at: ago(280), text: 'Oui, ils seront prêts la veille.', files: [] }] },
    ],
    notices: [
      { id: 'N-1', to: 'bhs', partnerId: 'PAR-1001', type: 'submitted', kind: 'availability', about: 'Résidence Modèle Louise (démo), Studio', ref: 'S-1303', at: ago(5), readBy: [] },
      { id: 'N-2', to: 'bhs', partnerId: 'PAR-1001', type: 'message', topic: 'availability', about: 'Studio : dates des travaux', ref: 'T-1001', at: ago(5), readBy: [] },
      { id: 'N-3', to: 'partner', partnerId: 'PAR-1001', type: 'asked', about: 'Résidence Modèle Louise (démo), Studio', ref: 'REQ-1001', at: ago(6), readBy: [] },
      { id: 'N-4', to: 'bhs', partnerId: 'PAR-1001', type: 'submitted', kind: 'price', about: 'Résidence Modèle Louise (démo), Studio', ref: 'S-1202', at: ago(16), readBy: [] },
      { id: 'N-5', to: 'bhs', partnerId: 'PAR-1003', type: 'registered', kind: 'registration', about: 'Hotel Voorbeeld (demo)', ref: 'S-1030', at: ago(20), readBy: [] },
      { id: 'N-6', to: 'bhs', partnerId: 'PAR-1001', type: 'submitted', kind: 'property', about: 'Aparthotel Modèle Centre (démo)', ref: 'S-1103', at: ago(30), readBy: [] },
      { id: 'N-7', to: 'partner', partnerId: 'PAR-1002', type: 'changes', kind: 'price', about: 'Appartement Fictif Ixelles (démo), Appartement deux chambres', ref: 'S-1203', at: ago(40), readBy: [] },
      { id: 'N-8', to: 'partner', partnerId: 'PAR-1004', type: 'changes', kind: 'registration', about: 'Omar Exemple', ref: 'S-1040', at: ago(70), readBy: [] },
      { id: 'N-9', to: 'partner', partnerId: 'PAR-1002', type: 'rejected', kind: 'availability', about: 'Appartement Fictif Ixelles (démo), Appartement deux chambres', ref: 'S-1304', at: ago(180), readBy: ['PAR-1002'] },
    ],
    notes: [{ id: 'NO-1', partnerId: 'PAR-1001', text: 'Note d’exemple : demander l’attestation d’assurance avant l’été.', by: BHS, at: ago(600) }],
  }
}
