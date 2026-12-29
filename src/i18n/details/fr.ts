import type { DetailDict } from './en'

const fr: DetailDict = {
  requestRate: 'Demander un devis personnalisé', planGroup: 'Organiser un séjour de groupe', explore: 'Voir la galerie', viewAll: 'Voir les {n} photos', breadcrumb: 'Fil d’Ariane',
  credit: 'Photos officielles de l’établissement. Crédit : Thon Hotels.',
  sections: { gallery: 'Photos', apartments: 'Appartements', rooms: 'Chambres et suites', services: 'Services', facilities: 'Équipements', groups: 'Groupes', arrival: 'Arrivée' },
  facts: { guests: 'Voyageurs', size: 'Surface', beds: 'Couchages', bathrooms: 'Salles de bains', upTo: 'Jusqu’à {n}', sizeFrom: 'Dès {n} m²' },
  more: { apartment: 'Équipement de l’appartement', hotel: 'Équipement de la chambre' }, photosOf: 'Photos : {name}',
  factsNote: 'Caractéristiques publiées par l’établissement. Votre offre les confirme pour l’hébergement proposé.',
  select: 'Choisir', selected: 'Choisi', selection: 'Votre choix', noSelection: 'Aucune catégorie choisie', clear: 'Retirer ce choix',
  bed: { title: 'Préférence de lit', double: 'Un grand lit', twin: 'Deux lits séparés', none: 'Sans préférence' },
  status: { confirmed: 'Proposé par la résidence', optional: 'En option, payant', condition: 'Précisé dans votre offre', onsite: 'Disponible à l’hôtel', request: 'Sur demande' },
  equipment: {
    kitchen: 'Cuisine équipée avec vaisselle', dishwasher: 'Lave-vaisselle', washer: 'Lave-linge', dryer: 'Sèche-linge', dining: 'Table à manger', seating: 'Coin salon', desk: 'Bureau', tv: 'Télévision', safe: 'Coffre-fort', iron: 'Fer et planche à repasser',
    bathShower: 'Baignoire et douche', air: 'Climatisation', fridge: 'Réfrigérateur', espresso: 'Machine à espresso', sauna: 'Sauna infrarouge privé', terrace: 'Terrasse meublée', livingRoom: 'Salon',
  },
  rooms: { reception: 'Réception', breakfast: 'Petit-déjeuner', restaurant: 'Restaurant', bar: 'Bar', fitness: 'Espace fitness', meeting: 'Salle de réunion', sauna: 'Sauna privé', terrace: 'Terrasse', garden: 'Jardin', facade: 'Façade de l’hôtel' },
  groups: {
    apartments: { title: 'Choisissez votre appartement', text: 'Sélectionnez une catégorie : elle sera reprise dans votre demande. Vous pouvez la changer à tout moment.' },
    double: { title: 'Chambre double ou twin', text: 'Préférez-vous un grand lit ou deux lits séparés ? Votre choix est repris dans la demande.' },
    superior: { title: 'Chambre de catégorie supérieure', text: 'Une chambre plus grande, avec un coin salon près du lit.' },
    suite: { title: 'Suite', text: 'Deux chambres et un salon indépendant, ouverts sur une terrasse.' },
  },
  categories: {
    studio: { name: 'Studio', text: 'Un espace compact pour une ou deux personnes, avec un coin cuisine pour les repas du quotidien.', beds: '1 lit queen-size', note: '' },
    'one-bedroom': { name: 'Appartement une chambre', text: 'Fermez la porte de la chambre et gardez le salon libre pour travailler ou passer la soirée.', beds: '1 lit double', note: 'L’appartement photographié comporte un escalier intérieur. Dites-nous si vous avez besoin d’un seul niveau.' },
    'two-bedroom': { name: 'Appartement deux chambres', text: 'Partagez le séjour tout en gardant des chambres séparées, en famille ou entre collègues.', beds: 'Lits doubles ou jumeaux, selon la chambre', note: 'Dites-nous quelle chambre doit avoir deux lits séparés.' },
    'three-bedroom': { name: 'Appartement trois chambres', text: 'Restez ensemble en famille, avec de la place pour chacun. Dites à BHS s’il vous faut toutes les chambres au même niveau.', beds: 'Lits doubles ou jumeaux, selon la chambre', note: 'Certains appartements sont des duplex avec escalier intérieur. Configuration possible : deux chambres en bas et une à l’étage.' },
    'classic-double': { name: 'Classic Room Double', text: 'Une chambre double avec bureau, pour une ou deux personnes.', beds: '1 lit king ou queen, ou 2 lits simples', note: 'Certaines chambres ont un balcon, sur demande et selon disponibilité.' },
    'classic-family': { name: 'Classic Room Family', text: 'Plus d’espace et un canapé-lit pour un adulte de plus ou deux enfants jusqu’à 12 ans.', beds: '1 lit king ou 2 lits simples, plus un canapé-lit', note: '' },
    superior: { name: 'Superior Room', text: 'Le lit, un coin salon et un bureau réunis dans une grande pièce.', beds: '1 lit king ou 2 lits simples, plus un canapé-lit', note: 'Certaines chambres conviennent aux personnes à mobilité réduite, sur demande. Le canapé-lit accueille un adulte ou deux enfants jusqu’à 12 ans.' },
    'deluxe-sauna': { name: 'Deluxe Room with Sauna', text: 'L’espace d’une Superior Room, avec votre propre sauna infrarouge près de la salle de bains.', beds: '1 lit king ou 2 grands lits simples, plus un canapé-lit', note: 'Certaines chambres ont un balcon, sur demande et selon disponibilité.' },
    'royal-suite': { name: 'Royal Suite', text: 'Recevez dans le salon pendant que les deux chambres restent privées. La terrasse donne sur Bruxelles.', beds: '1 lit king et 1 lit queen, dans deux chambres séparées', note: 'Le salon et les deux chambres sont des pièces séparées.' },
  },
  services: {
    title: 'Services et équipements', photoCaption: 'La salle de sport du Thon Hotel Bristol Stephanie', extraTitle: 'Options et conditions',
    lead: 'La résidence propose un ménage hebdomadaire, un accès internet et un espace fitness. Certains appartements comportent un escalier intérieur. Si vous souhaitez un logement de plain-pied, précisez-le dans votre demande.',
    note: 'Ces services existent à la résidence. Votre offre précise ceux qui sont inclus dans votre séjour.',
    items: {
      internet: { title: 'Internet', text: 'Le Wi-Fi dans votre appartement.' },
      housekeeping: { title: 'Ménage hebdomadaire', text: 'Votre appartement est nettoyé une fois par semaine.' },
      linen: { title: 'Linge de lit propre', text: 'Prévu avec le ménage hebdomadaire.' },
      gym: { title: 'Accès à la salle de sport', text: 'Au Thon Hotel Bristol Stephanie, dès 15 ans.' },
      keys: { title: 'Remise des clés 24 h sur 24', text: 'À la réception du Thon Hotel Bristol Stephanie, quelle que soit l’heure de votre vol.' },
      parking: { title: 'Parking', text: 'Précisez si vous avez besoin d’une place. Votre offre indiquera si une place est disponible et à quel prix.' },
      cleaning: { title: 'Nettoyage final', text: 'Si des frais de nettoyage final s’appliquent, votre offre BHS en indique le montant.' },
    },
  },
  facilities: {
    title: 'À l’hôtel',
    items: {
      reception: { title: 'Réception', text: 'Ouverte 24 h sur 24.' }, breakfast: { title: 'Petit-déjeuner', text: 'Un buffet servi chaque matin.' }, restaurant: { title: 'Restaurant', text: 'Pour dîner sur place.' },
      bar: { title: 'Bar', text: 'Pour un verre ou un rendez-vous informel.' }, fitness: { title: 'Espace fitness', text: 'Accessible dès 15 ans.' }, meeting: { title: 'Salles de réunion', text: 'De la petite salle de conseil à la salle de bal. BHS en fait la demande pour vous.' },
    },
    splitTitle: 'Ce que couvre votre tarif',
    split: [
      { title: 'Disponible à l’hôtel', text: 'Ces services existent sur place. Tous ne font pas partie du tarif.', items: ['Réception 24 h sur 24', 'Restaurant et bar', 'Espace fitness', 'Wi-Fi'] },
      { title: 'Précisé dans votre offre BHS', text: 'Votre offre indique ce qui est inclus.', items: ['Catégorie de chambre et type de lit', 'Avec ou sans petit-déjeuner', 'Taxes et conditions d’annulation'] },
      { title: 'À demander séparément', text: 'Sous réserve de confirmation, et parfois payant.', items: ['Salles de réunion', 'Repas de groupe', 'Transferts aéroport', 'Parking de l’hôtel'] },
    ],
  },
  group: {
    title: 'Vous voyagez entre collègues ou en délégation ?', text: 'Pour une réservation de groupe, indiquez le nombre de chambres, les horaires d’arrivée et les consignes de facturation. Votre offre précise la catégorie de chambre et si le petit-déjeuner est inclus.',
    items: ['Plusieurs chambres en une demande', 'Arrivées individuelles', 'Heures d’arrivée différentes', 'Répartition des chambres', 'Modalités de facturation', 'Espace de réunion', 'Petit-déjeuner et repas de groupe', 'Transferts aéroport'],
    note: 'Ces services sont organisés sur demande. Aucun n’est inclus automatiquement.',
  },
  arrival: {
    boxTitle: 'Arrivée à Florence', boxText: 'Récupérez vos clés à la réception du Thon Hotel Bristol Stephanie avant de rejoindre la résidence. Votre confirmation BHS indique les deux adresses et l’itinéraire.',
    keysTitle: 'Deux adresses pour votre arrivée', hotelTitle: 'Votre arrivée à l’hôtel',
    keysLead: 'Vous retirez vos clés à l’hôtel, puis vous rejoignez votre appartement à pied. Les deux bâtiments sont proches, mais pas à la même adresse.',
    hotelLead: 'L’enregistrement se fait à la réception de l’hôtel. Présentez votre confirmation BHS.',
    key: 'Remise des clés', residence: 'Votre résidence', hotel: 'Votre hôtel', keyNote: 'Réception ouverte 24 h sur 24', residenceNote: 'Votre appartement est ici. Les clés ne sont pas remises à cette adresse.',
    map: 'Voir sur une carte', stepsTitle: 'Comment ça se passe',
    keysSteps: ['BHS vous envoie votre confirmation avec l’itinéraire vers votre appartement.', 'Présentez-vous à la réception du Thon Hotel Bristol Stephanie pour vous enregistrer et retirer vos clés.', 'Rejoignez à pied la Thon Residence Florence, rue de Florence.'],
    hotelSteps: ['BHS vous envoie une confirmation écrite, avec ce qui est pris en charge et les éventuels montants dus.', 'Enregistrez-vous à la réception, à toute heure dès que votre chambre est prête.', 'Pour un changement ou une prolongation pendant le séjour, contactez BHS.'],
    times: 'Arrivée dès 15 h, départ avant 12 h. Pour un autre horaire, dites-le à BHS dans votre demande.',
  },
  cta: {
    title: 'Vous préparez votre séjour à Bruxelles ?', apartment: 'Indiquez vos dates, le nombre de voyageurs et la configuration souhaitée. BHS prépare votre offre personnalisée.', hotel: 'Indiquez vos dates, le nombre de voyageurs et la chambre souhaitée. BHS prépare votre offre personnalisée.',
    steps: ['Vous envoyez votre demande à BHS', 'BHS prépare votre offre et vous l’envoie', 'Vous acceptez l’offre, puis BHS envoie sa confirmation écrite'],
  },
  properties: {
    'thon-residence-florence': { district: 'Bruxelles, quartier Louise', lead: 'À deux pas de l’avenue Louise, la Thon Residence Florence propose des appartements meublés avec services, du studio à l’appartement de trois chambres. Vous disposez de votre propre cuisine et d’un espace pour travailler ou vous retrouver en famille, pour quelques nuits ou plusieurs mois.', short: 'Du studio à l’appartement de trois chambres.' },
    'thon-hotel-bristol-stephanie': { district: 'Bruxelles, avenue Louise', lead: 'Situé sur l’avenue Louise, à proximité des boutiques, des cafés et des galeries de Bruxelles, le Thon Hotel Bristol Stephanie propose des chambres et des suites spacieuses. Ses salles de réunion et son espace fitness en font une adresse pratique pour les voyageurs d’affaires et les délégations.', short: 'Cinq catégories, de la chambre double à la suite de deux chambres.' },
  },
  form: {
    category: { apartment: 'Catégorie d’appartement', hotel: 'Catégorie de chambre' }, categoryAny: 'Pas encore de préférence', group: 'Il s’agit d’un groupe (plusieurs chambres)', groupTitle: 'Pour votre groupe', required: 'Les champs obligatoires sont marqués d’un *', meeting: 'Nous avons besoin d’un espace de réunion', meals: 'Nous avons besoin de repas de groupe',
    breakfast: 'Petit-déjeuner', breakfastOptions: { '': 'Non précisé', yes: 'Avec petit-déjeuner', no: 'Sans petit-déjeuner' }, breakfastHint: 'Votre offre précisera si le petit-déjeuner est inclus.',
    guestsNote: 'Le nombre de voyageurs vient de la première étape : {guests}.',
  },
}
export default fr
