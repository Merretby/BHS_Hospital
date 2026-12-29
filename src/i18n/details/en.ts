/** Texts of the full property pages. English follows BHS_Hospitality_Fiches_Produits.pdf. French and Arabic are typed against this file. */
const en = {
  requestRate: 'Request a personalised quote', planGroup: 'Plan a group stay', explore: 'Explore the gallery', viewAll: 'View all {n} photos', breadcrumb: 'Breadcrumb',
  credit: 'Official photos of the establishment. Credit: Thon Hotels.',
  sections: { gallery: 'Photos', apartments: 'Apartments', rooms: 'Rooms & suites', services: 'Services', facilities: 'Facilities', groups: 'Group stays', arrival: 'Arrival' },
  facts: { guests: 'Guests', size: 'Surface area', beds: 'Beds', bathrooms: 'Bathrooms', upTo: 'Up to {n}', sizeFrom: 'From {n} m²' },
  more: { apartment: 'What the apartment has', hotel: 'What the room has' }, photosOf: 'Photos: {name}',
  factsNote: 'Characteristics published by the establishment. Your quote confirms them for the accommodation proposed.',
  select: 'Select', selected: 'Selected', selection: 'Your selection', noSelection: 'No category selected yet', clear: 'Remove selection',
  bed: { title: 'Bed preference', double: 'One large bed', twin: 'Two separate beds', none: 'No preference' },
  status: { confirmed: 'Offered by the residence', optional: 'Optional, paid', condition: 'Specified in your offer', onsite: 'Available at the hotel', request: 'On request' },
  equipment: {
    kitchen: 'Full kitchen with tableware', dishwasher: 'Dishwasher', washer: 'Washing machine', dryer: 'Tumble dryer', dining: 'Dining table', seating: 'Seating area', desk: 'Desk', tv: 'Television', safe: 'Safe', iron: 'Iron and ironing board',
    bathShower: 'Bathtub and shower', air: 'Air conditioning', fridge: 'Refrigerator', espresso: 'Espresso maker', sauna: 'Private infrared sauna', terrace: 'Furnished terrace', livingRoom: 'Living room',
  },
  rooms: { reception: 'Reception', breakfast: 'Breakfast', restaurant: 'Restaurant', bar: 'Bar', fitness: 'Fitness area', meeting: 'Meeting room', sauna: 'Private sauna', terrace: 'Terrace', garden: 'Garden', facade: 'Hotel façade' },
  groups: {
    apartments: { title: 'Choose your apartment', text: 'Select a category and we’ll keep it in your request. You can change it at any time.' },
    double: { title: 'Double or twin room', text: 'Tell us whether you prefer one large bed or two separate beds. We include your preference in the request.' },
    superior: { title: 'Superior room', text: 'A larger room with a sitting area next to the bed.' },
    suite: { title: 'Suite', text: 'Two bedrooms and a living room of their own, opening onto a terrace.' },
  },
  categories: {
    studio: { name: 'Studio', text: 'A compact space for one or two, with a kitchen area for everyday meals.', beds: '1 queen-size bed', note: '' },
    'one-bedroom': { name: 'One-bedroom apartment', text: 'Close the bedroom door and keep the living room free for work or an evening in.', beds: '1 double bed', note: 'The apartment photographed has stairs inside. Tell us if you need everything on one level.' },
    'two-bedroom': { name: 'Two-bedroom apartment', text: 'Share a living space while keeping separate bedrooms for family members or colleagues.', beds: 'Double or twin beds, by bedroom', note: 'Tell us which bedroom needs two separate beds.' },
    'three-bedroom': { name: 'Three-bedroom apartment', text: 'Stay together as a family with room for everyone. Tell BHS if you need all bedrooms on one level.', beds: 'Double or twin beds, by bedroom', note: 'Some apartments are duplexes with stairs inside. One possible layout: two bedrooms below and one above.' },
    'classic-double': { name: 'Classic Room Double', text: 'A double room with a desk, for one or two guests.', beds: '1 king or queen bed, or 2 single beds', note: 'Some rooms have a balcony, on request and subject to availability.' },
    'classic-family': { name: 'Classic Room Family', text: 'More floor space and a sofa bed for one more adult or two children aged up to 12.', beds: '1 king bed or 2 single beds, plus a sofa bed', note: '' },
    superior: { name: 'Superior Room', text: 'The bed, a sitting area and a desk share one large room.', beds: '1 king bed or 2 single beds, plus a sofa bed', note: 'Some rooms suit guests with reduced mobility, on request. The sofa bed takes one adult or two children aged up to 12.' },
    'deluxe-sauna': { name: 'Deluxe Room with Sauna', text: 'The space of a Superior Room, with your own infrared sauna next to the bathroom.', beds: '1 king bed or 2 large single beds, plus a sofa bed', note: 'Some rooms have a balcony, on request and subject to availability.' },
    'royal-suite': { name: 'Royal Suite', text: 'Host a conversation in the living room while the two bedrooms stay private. The terrace looks out over Brussels.', beds: '1 king bed and 1 queen bed, in separate bedrooms', note: 'The living room and both bedrooms are separate rooms.' },
  },
  services: {
    title: 'Services and facilities', photoCaption: 'The gym at Thon Hotel Bristol Stephanie', extraTitle: 'Options and conditions',
    lead: 'The residence offers weekly housekeeping, internet access and fitness facilities. Some apartments have internal stairs. If you need a single-level apartment, please let us know when you enquire.',
    note: 'These services exist at the residence. Your quote specifies which ones are included in your stay.',
    items: {
      internet: { title: 'Internet', text: 'Wi-Fi in your apartment.' },
      housekeeping: { title: 'Weekly housekeeping', text: 'Your apartment is cleaned once a week.' },
      linen: { title: 'Fresh bed linen', text: 'Planned with the weekly housekeeping.' },
      gym: { title: 'Access to the gym', text: 'At Thon Hotel Bristol Stephanie, for guests aged 15 and over.' },
      keys: { title: '24-hour key collection', text: 'At the reception of Thon Hotel Bristol Stephanie, whatever time you land.' },
      parking: { title: 'Parking', text: 'Tell us if you need a space. Your quote will specify whether one is available and at what price.' },
      cleaning: { title: 'Final cleaning', text: 'If a final cleaning fee applies, your BHS offer states the amount.' },
    },
  },
  facilities: {
    title: 'At the hotel',
    items: {
      reception: { title: 'Reception', text: 'Staffed 24 hours a day.' }, breakfast: { title: 'Breakfast', text: 'A buffet, served every morning.' }, restaurant: { title: 'Restaurant', text: 'Dinner at the hotel’s own restaurant.' },
      bar: { title: 'Bar', text: 'For a drink or an informal meeting.' }, fitness: { title: 'Fitness area', text: 'For guests aged 15 and over.' }, meeting: { title: 'Meeting rooms', text: 'From a small boardroom to a ballroom. BHS requests them for you.' },
    },
    splitTitle: 'What your rate covers',
    split: [
      { title: 'Available at the hotel', text: 'These exist on site. They are not all part of the rate.', items: ['24-hour reception', 'Restaurant and bar', 'Fitness area', 'Wi-Fi'] },
      { title: 'Specified in your BHS offer', text: 'Your offer says what is included.', items: ['Room category and bed type', 'With or without breakfast', 'Taxes and cancellation terms'] },
      { title: 'Requested separately', text: 'Subject to confirmation, and sometimes paid.', items: ['Meeting rooms', 'Group meals', 'Airport transfers', 'Hotel parking'] },
    ],
  },
  group: {
    title: 'Travelling with colleagues or a delegation?', text: 'For group bookings, tell us how many rooms you need, when guests will arrive and how billing should be handled. Your quote will specify the room category and whether breakfast is included.',
    items: ['Several rooms in one request', 'Individual guest arrivals', 'Different arrival times', 'Room allocation', 'Billing arrangements', 'Meeting space', 'Breakfast and group meals', 'Airport transfers'],
    note: 'These services are arranged on request. None is included automatically.',
  },
  arrival: {
    boxTitle: 'Arriving at Florence', boxText: 'Collect your keys at the Thon Hotel Bristol Stephanie reception before heading to the residence. Your BHS confirmation includes both addresses and directions.',
    keysTitle: 'Two addresses for your arrival', hotelTitle: 'Your arrival at the hotel',
    keysLead: 'You collect your keys at the hotel, then walk to your apartment. The two buildings are close to each other but not at the same address.',
    hotelLead: 'You check in at the hotel reception. Your BHS confirmation is the document to show.',
    key: 'Key collection', residence: 'Your residence', hotel: 'Your hotel', keyNote: 'Reception open 24 hours', residenceNote: 'Your apartment is here. Keys are not handed over at this address.',
    map: 'See on a map', stepsTitle: 'How it works',
    keysSteps: ['BHS sends your confirmation with directions to your apartment.', 'Go to the reception of Thon Hotel Bristol Stephanie to check in and collect your keys.', 'Walk to Thon Residence Florence, on Rue de Florence.'],
    hotelSteps: ['BHS sends your written confirmation, with what is covered and any amount due.', 'Check in at reception, at any hour after your room is ready.', 'For a change or an extension during your stay, contact BHS.'],
    times: 'Check-in from 15:00, check-out by 12:00. For another time, tell BHS in your request.',
  },
  cta: {
    title: 'Planning your stay in Brussels?', apartment: 'Tell us your dates, number of guests and preferred apartment configuration. BHS will prepare your personalised quote.', hotel: 'Tell us your dates, number of guests and preferred room. BHS will prepare your personalised quote.',
    steps: ['You send your enquiry to BHS', 'BHS prepares your quote and sends it to you', 'You accept the offer, then BHS sends written confirmation'],
  },
  properties: {
    'thon-residence-florence': { district: 'Brussels, Louise district', lead: 'Just off Avenue Louise, Thon Residence Florence offers furnished serviced apartments ranging from studios to three-bedroom apartments. Enjoy your own kitchen and space to work or spend time with family, whether you’re staying for a few nights or several months.', short: 'From studios to three-bedroom apartments.' },
    'thon-hotel-bristol-stephanie': { district: 'Brussels, Avenue Louise', lead: 'On Avenue Louise, close to Brussels’ shops, cafés and galleries, Thon Hotel Bristol Stephanie offers spacious rooms and suites. Meeting rooms and fitness facilities make it a convenient choice for business travellers and visiting delegations.', short: 'Five room categories, from a double room to a two-bedroom suite.' },
  },
  form: {
    category: { apartment: 'Apartment category', hotel: 'Room category' }, categoryAny: 'No preference yet', group: 'This is a group request (several rooms)', groupTitle: 'For your group', required: 'Required fields are marked with *', meeting: 'We need meeting space', meals: 'We need group meals',
    breakfast: 'Breakfast', breakfastOptions: { '': 'Not specified', yes: 'With breakfast', no: 'Without breakfast' }, breakfastHint: 'Your quote will specify whether breakfast is included.',
    guestsNote: 'The number of guests comes from the first step: {guests}.',
  },
}
export type DetailDict = typeof en
export default en
