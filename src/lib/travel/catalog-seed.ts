import { prisma } from "@/lib/prisma";
import { parseImages, serializeImages } from "@/lib/travel/pricing";
import { createOffer, listOffers, type OfferInput } from "@/lib/travel/store";

function daysFromNow(days: number) {
  const d = new Date();
  d.setUTCHours(10, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString();
}

function dep(start: number, nights: number, seats: number, label: string) {
  const departAt = daysFromNow(start);
  const returnAt = daysFromNow(start + nights);
  return { departAt, returnAt, seatsTotal: seats, label };
}

const OFFERS: OfferInput[] = [
  {
    service: "ORGANIZED",
    title: "Sousse — Escapade balnéaire 7 jours",
    slug: "sousse-7j-bus",
    destination: "Sousse",
    country: "Tunisie",
    transport: "BUS",
    carrierName: "Autocar clim AlyaTrip",
    priceAdult: 48000,
    priceChild: 38000,
    priceInfant: 8000,
    summary:
      "Séjour balnéaire à Sousse en autocar climatisé depuis l'Algérie. Plages, médina et hôtel tout inclus dans le montant.",
    description:
      "Découvrez Sousse, perle du Sahel tunisien : médina classée UNESCO, corniche, marchés et eau turquoise. Départ groupé en bus confort, encadrement francophone, hôtel sélectionné près de la plage. Le prix affiché inclut le transport aller-retour — aucun supplément bus.",
    itinerary:
      "J1 Départ Algérie · trajet bus · installation hôtel Sousse\nJ2 Plage libre + médina guidée\nJ3 Excursion optionnelle Monastir\nJ4 Journée libre / shopping\nJ5 Plage + soirée folklore\nJ6 Temps libre\nJ7 Retour Algérie",
    included:
      "Transport bus A/R\nHébergement 6 nuits\nPetit-déjeuner\nAccompagnateur\nAssistance sur place",
    excluded:
      "Déjeuners et dîners\nExcursions payantes\nDépenses personnelles\nAssurance individuelle facultative",
    conditions:
      "Enfant 2–11 ans · Bébé 0–23 mois\nPasseport valide 6 mois\nAcompte à la réservation · solde avant départ\nPaiement : virement bancaire ou encaissement agence",
    meals: "Petit-déjeuner quotidien",
    guide: "Accompagnateur francophone AlyaTrip",
    lodgingNote: "Hôtel 3★ ou équivalent, zone plage / médina selon disponibilité",
    coverImage: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1400&q=80",
    images: [
      "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1400&q=80",
      "https://images.unsplash.com/photo-1559827260-dc66d52bef19?auto=format&fit=crop&w=1400&q=80",
      "https://images.unsplash.com/photo-1519046904884-531963ad8dee?auto=format&fit=crop&w=1400&q=80",
      "https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?auto=format&fit=crop&w=1400&q=80",
    ],
    published: true,
    featured: true,
    departures: [dep(21, 7, 40, "Départ mars"), dep(42, 7, 40, "Départ avril"), dep(70, 7, 35, "Départ mai")],
  },
  {
    service: "ORGANIZED",
    title: "Hammamet — Mer & jardins 7 jours",
    slug: "hammamet-7j-bus",
    destination: "Hammamet",
    country: "Tunisie",
    transport: "BUS",
    carrierName: "Autocar clim AlyaTrip",
    priceAdult: 52000,
    priceChild: 41000,
    priceInfant: 9000,
    summary:
      "Hammamet en bus : plages, médina blanche et jardins d'agrumes. Transport inclus dans le prix DZD.",
    description:
      "Hammamet combine calme balnéaire et charme de la médina. Circuit organisé avec hébergement proche mer, temps libre et une visite guidée. Idéal familles. Montant tout compris transport bus.",
    itinerary:
      "J1 Trajet bus · check-in Hammamet\nJ2 Plage + médina\nJ3 Excursion Nabeul / poteries\nJ4 Journée libre\nJ5 Jardins & spa hôtel (selon offre)\nJ6 Shopping\nJ7 Retour",
    included: "Bus A/R\n6 nuits hôtel\nPetit-déjeuner\nAccompagnateur\nVisite médina",
    excluded: "Repas hors petit-déjeuner\nBoissons\nPourboires\nExcursions hors programme",
    conditions:
      "Enfant 2–11 · Bébé 0–23 mois\nPièce d'identité / passeport\nAnnulation selon barème agence\nPaiement virement ou agence",
    meals: "Petit-déjeuner",
    guide: "Guide accompagnateur",
    lodgingNote: "Hôtel 3★/4★ zone Yasmine ou centre selon départ",
    coverImage: "https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=1400&q=80",
    images: [
      "https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=1400&q=80",
      "https://images.unsplash.com/photo-1540541338287-41700207dee6?auto=format&fit=crop&w=1400&q=80",
      "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1400&q=80",
      "https://images.unsplash.com/photo-1582719508461-905c673771fd?auto=format&fit=crop&w=1400&q=80",
    ],
    published: true,
    featured: true,
    departures: [dep(28, 7, 36, "Départ A"), dep(49, 7, 36, "Départ B")],
  },
  {
    service: "ORGANIZED",
    title: "Égypte — Le Caire & Nil 8 jours",
    slug: "egypte-caire-nil-8j-vol",
    destination: "Le Caire",
    country: "Égypte",
    transport: "FLIGHT",
    carrierName: "Air Algérie",
    priceAdult: 165000,
    priceChild: 135000,
    priceInfant: 28000,
    summary:
      "Pyramides, Musée égyptien et croisière Nil courte. Vol Air Algérie inclus dans le montant DZD.",
    description:
      "Circuit Égypte classique pour découvrir l'Antiquité et le Nil. Vol international inclus, transferts, guide local francophone, hôtel Le Caire et segment Nil selon programme du départ. Prix adulte / enfant / bébé différenciés.",
    itinerary:
      "J1 Vol ALG → CAI · transfert hôtel\nJ2 Pyramides de Gizeh + Sphinx\nJ3 Musée égyptien · Khan el-Khalili\nJ4 Vol / train vers Louxor · embarquement\nJ5 Temples Louxor / Karnak\nJ6 Edfou · Kom Ombo\nJ7 Assouan · retour Caire\nJ8 Vol retour Algérie",
    included:
      "Vol A/R Air Algérie\nTransferts aéroport\nHôtels + cabine Nil selon programme\nPetit-déjeuner\nGuide francophone\nDroits d'entrée sites listés",
    excluded: "Visa Égypte si requis\nDéjeuners/dîners non indiqués\nPourboires\nAssurance voyage",
    conditions:
      "Passeport 6 mois\nEnfant 2–11 · Bébé 0–23 mois\nPlaces limitées par départ\nPaiement : virement ou encaissement agence (pas Stripe)",
    meals: "Petit-déjeuner · repas croisière selon départ",
    guide: "Guide égyptologue francophone",
    lodgingNote: "Hôtel 4★ Le Caire + bateau Nil 3★/4★",
    coverImage: "https://images.unsplash.com/photo-1539650116574-75c0c6d73f6e?auto=format&fit=crop&w=1400&q=80",
    images: [
      "https://images.unsplash.com/photo-1539650116574-75c0c6d73f6e?auto=format&fit=crop&w=1400&q=80",
      "https://images.unsplash.com/photo-1568322445389-f64ac2515020?auto=format&fit=crop&w=1400&q=80",
      "https://images.unsplash.com/photo-1503177119275-0aa32b3a9368?auto=format&fit=crop&w=1400&q=80",
      "https://images.unsplash.com/photo-1553913861-c0fddf2619ee?auto=format&fit=crop&w=1400&q=80",
    ],
    published: true,
    featured: true,
    departures: [dep(35, 8, 28, "Départ printemps"), dep(60, 8, 28, "Départ été")],
  },
  {
    service: "ORGANIZED",
    title: "Istanbul — Byzance & Bosphore 6 jours",
    slug: "istanbul-6j-vol",
    destination: "Istanbul",
    country: "Turquie",
    transport: "FLIGHT",
    carrierName: "Turkish Airlines",
    priceAdult: 145000,
    priceChild: 118000,
    priceInfant: 25000,
    summary:
      "Istanbul en vol Turkish Airlines : Sainte-Sophie, Grand Bazar, croisière Bosphore. Transport inclus.",
    description:
      "City-break riche : rives européennes et asiatiques, cuisine ottomane, shopping. Vol inclus dans le prix. Rythme équilibré visites / temps libre.",
    itinerary:
      "J1 Vol · hôtel Sultanahmet / Taksim\nJ2 Sainte-Sophie · Mosquée Bleue · Hippodrome\nJ3 Topkapi · Grand Bazar\nJ4 Croisière Bosphore · rive asiatique\nJ5 Temps libre / option Princes\nJ6 Vol retour",
    included: "Vol A/R\nTransferts\n5 nuits hôtel\nPetit-déjeuner\nVisites listées\nAccompagnateur",
    excluded: "Repas hors petit-déjeuner\nVisa e-Visa si applicable\nDépenses perso",
    conditions: "Passeport valide\nEnfant 2–11 · Bébé 0–23 mois\nSolde avant émission billets\nPaiement agence ou virement",
    meals: "Petit-déjeuner",
    guide: "Guide local FR + accompagnateur AlyaTrip",
    lodgingNote: "Hôtel 4★ centre ou proche métro",
    coverImage: "https://images.unsplash.com/photo-1541432901042-2d8bd64b4a9b?auto=format&fit=crop&w=1400&q=80",
    images: [
      "https://images.unsplash.com/photo-1541432901042-2d8bd64b4a9b?auto=format&fit=crop&w=1400&q=80",
      "https://images.unsplash.com/photo-1527838832700-5059252407fa?auto=format&fit=crop&w=1400&q=80",
      "https://images.unsplash.com/photo-1524231757912-21f4fe3a7200?auto=format&fit=crop&w=1400&q=80",
      "https://images.unsplash.com/photo-1534008897990-e39e4b9a9d4c?auto=format&fit=crop&w=1400&q=80",
    ],
    published: true,
    featured: true,
    departures: [dep(24, 6, 30, "Week-end long"), dep(45, 6, 30, "Mi-saison")],
  },
  {
    service: "ORGANIZED",
    title: "Kuala Lumpur — Skyline & culture 8 jours",
    slug: "kuala-lumpur-8j-vol",
    destination: "Kuala Lumpur",
    country: "Malaisie",
    transport: "FLIGHT",
    carrierName: "Qatar Airways",
    priceAdult: 285000,
    priceChild: 235000,
    priceInfant: 48000,
    summary:
      "Malaisie urbaine : Petronas, Batu Caves, street food. Vol long-courrier inclus dans le montant DZD.",
    description:
      "Programme découverte Kuala Lumpur et environs, hôtel central, guide francophone les jours forts. Vol avec correspondance selon classe tarifaire du départ.",
    itinerary:
      "J1-J2 Vol long-courrier · arrivée KL\nJ3 Petronas · KLCC · Merdeka Square\nJ4 Batu Caves · Chinatown\nJ5 Putrajaya / jardins\nJ6 Temps libre shopping Pavilion\nJ7 Journée libre\nJ8 Vol retour",
    included: "Vol A/R\nTransferts\nHôtel 6–7 nuits\nPetit-déjeuner\nVisites J3–J5\nAssistance",
    excluded: "Visa si requis\nRepas hors PDJ\nAttractions payantes hors liste",
    conditions: "Passeport 6 mois\nVaccins selon conseil médical\nEnfant 2–11 · Bébé 0–23 mois\nPaiement manuel agence/virement",
    meals: "Petit-déjeuner",
    guide: "Guide local FR jours de circuit",
    lodgingNote: "Hôtel 4★ Bukit Bintang / KLCC",
    coverImage: "https://images.unsplash.com/photo-1596422846543-75c6fc71087a?auto=format&fit=crop&w=1400&q=80",
    images: [
      "https://images.unsplash.com/photo-1596422846543-75c6fc71087a?auto=format&fit=crop&w=1400&q=80",
      "https://images.unsplash.com/photo-1508062878650-88b52897f298?auto=format&fit=crop&w=1400&q=80",
      "https://images.unsplash.com/photo-1595658658481-d53d3f999875?auto=format&fit=crop&w=1400&q=80",
      "https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=1400&q=80",
    ],
    published: true,
    featured: false,
    departures: [dep(50, 8, 24, "Départ A"), dep(90, 8, 24, "Départ B")],
  },
  {
    service: "ORGANIZED",
    title: "Antalya — Riviera turque 7 jours",
    slug: "antalya-7j-vol",
    destination: "Antalya",
    country: "Turquie",
    transport: "FLIGHT",
    carrierName: "SunExpress",
    priceAdult: 155000,
    priceChild: 125000,
    priceInfant: 26000,
    summary:
      "Antalya mer & vieux port. Vol inclus. Idéal soleil, familles, all-inclusive selon hôtel du départ.",
    description:
      "Séjour balnéaire sur la riviera turque : mer turquoise, plages Lara/Kundu, vieux port d'Antalya et cascades. Le package inclut le vol, les transferts aéroport et 6 nuits en resort sélectionné (formule repas selon la date — souvent all inclusive). Une excursion guidée Kaleiçi + cascades Düden est prévue. Rythme familial : jours libres pour plage, shopping et sorties optionnelles en mer. Montant DZD tout compris (transport inclus). Paiement uniquement virement bancaire ou encaissement en agence.",
    itinerary:
      "J1 Vol vers Antalya · transfert privé/groupe · check-in resort · soirée libre\nJ2 Journée plage · animations hôtel · temps libre famille\nJ3 Excursion Kaleiçi (vieux port, remparts, marina) · retour hôtel\nJ4 Cascades Düden · points photo · après-midi libre\nJ5 Journée libre (plage, spa, shopping optional)\nJ6 Journée libre / option bateau hors forfait\nJ7 Transfert aéroport · vol retour Algérie",
    included:
      "Vol aller-retour\nTransferts aéroport ↔ hôtel\n6 nuits en resort 4★/5★\nFormule repas selon hôtel du départ\n1 excursion Kaleiçi / cascades\nAssistance représentant local\nTaxes de séjour de base",
    excluded:
      "Extras hôtel (minibar, spa payant, room service)\nExcursions bateau hors programme\nDépenses personnelles\nAssurance voyage individuelle\nPourboires",
    conditions:
      "Enfant 2–11 ans · Bébé 0–23 mois\nPlaces limitées par départ\nPasseport ou pièce valide selon règles du départ\nAcompte à la réservation · solde avant départ\nPaiement : virement bancaire ou encaissement agence (pas Stripe / pas connecteur)\nAnnulation selon barème agence communiqué au devis",
    meals: "Selon hôtel du départ (souvent all inclusive : PDJ, déjeuner, dîner + snacks)",
    guide: "Représentant local AlyaTrip sur place + assistance WhatsApp groupe",
    lodgingNote: "Resort 4★/5★ zone Lara ou Kundu selon disponibilité du départ — chambre standard couple/famille",
    coverImage: "https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?auto=format&fit=crop&w=1400&q=80",
    images: [
      "https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?auto=format&fit=crop&w=1400&q=80",
      "https://images.unsplash.com/photo-1571003123894-1f0594d2b5d9?auto=format&fit=crop&w=1400&q=80",
      "https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?auto=format&fit=crop&w=1400&q=80",
      "https://images.unsplash.com/photo-1564501049412-61c2a3083791?auto=format&fit=crop&w=1400&q=80",
    ],
    published: true,
    featured: true,
    departures: [dep(30, 7, 32, "Soleil A"), dep(55, 7, 32, "Soleil B")],
  },
  {
    service: "OMRA",
    title: "Omra Eco Makkah — 7 nuits",
    slug: "omra-eco-makkah-7n",
    destination: "Makkah",
    country: "Arabie Saoudite",
    transport: "FLIGHT",
    carrierName: "Air Algérie",
    hotelName: "Hôtel Eco Ajyad / équivalent",
    hotelDistanceMeters: 1200,
    omraCities: "MAKKAH",
    roomType: "Quadruple / Triple selon dispo",
    priceAdult: 185000,
    priceChild: 145000,
    priceInfant: 35000,
    summary:
      "Omra économique : vol + hôtel à ~1,2 km du Haram. Prix DZD tout compris transport.",
    description:
      "Formule accessible pour accomplir l'Omra avec encadrement, transfert Jeddah/Makkah, hôtel à distance marche / navette du Haram. Le montant inclut le vol. Assistance rituels de base.",
    itinerary:
      "J1 Vol Algérie → JED · transfert Makkah · installation\nJ2-J6 Omra · prières Haram · temps libre\nJ7 Transfert aéroport · vol retour",
    included:
      "Vol A/R\nTransferts aéroport/hôtel\n7 nuits hôtel\nPetit-déjeuner\nAccompagnateur Omra\nAssistance visa groupe si applicable",
    excluded:
      "Repas hors PDJ\nNavettes optionnelles\nQurban / services extras\nAssurance",
    conditions:
      "Passeport + photos conformes\nFemmes selon règles en vigueur\nEnfant 2–11 · Bébé 0–23 mois\nPaiement virement ou agence uniquement",
    meals: "Petit-déjeuner",
    guide: "Accompagnateur religieux / groupe",
    lodgingNote: "Hôtel ~1200 m du Haram — navette ou marche selon forme",
    coverImage: "https://images.unsplash.com/photo-1591604129939-f1efa4d9f7fa?auto=format&fit=crop&w=1400&q=80",
    images: [
      "https://images.unsplash.com/photo-1591604129939-f1efa4d9f7fa?auto=format&fit=crop&w=1400&q=80",
      "https://images.unsplash.com/photo-1564769625905-50e93615e769?auto=format&fit=crop&w=1400&q=80",
      "https://images.unsplash.com/photo-1519817650390-64a93db51149?auto=format&fit=crop&w=1400&q=80",
      "https://images.unsplash.com/photo-1565552645632-d725f61dff7d?auto=format&fit=crop&w=1400&q=80",
    ],
    published: true,
    featured: true,
    departures: [dep(40, 8, 40, "Groupe Eco 1"), dep(70, 8, 40, "Groupe Eco 2"), dep(100, 8, 35, "Groupe Eco 3")],
  },
  {
    service: "OMRA",
    title: "Omra Confort — vue / proximité Haram 10 nuits",
    slug: "omra-confort-haram-10n",
    destination: "Makkah",
    country: "Arabie Saoudite",
    transport: "FLIGHT",
    carrierName: "Saudia",
    hotelName: "Hôtel Confort Haram View / équivalent",
    hotelDistanceMeters: 400,
    omraCities: "MAKKAH+MADINAH",
    roomType: "Double / Triple",
    priceAdult: 265000,
    priceChild: 210000,
    priceInfant: 45000,
    summary:
      "Omra confort : hôtel ~400 m du Haram + segment Madinah. Vol inclus.",
    description:
      "Séjour plus long avec proximité Haram et visite Madinah (Prophet's Mosque). Encadrement renforcé, chambres plus spacieuses selon disponibilité du départ.",
    itinerary:
      "J1 Arrivée · Makkah\nJ2-J6 Omra & Haram\nJ7 Transfert Madinah\nJ8-J9 Madinah\nJ10 Retour vol",
    included: "Vol A/R\nHôtels Makkah + Madinah\nTransferts\nPDJ\nAccompagnement\nVisites religieuses de base",
    excluded: "Repas hors PDJ\nZiarat payantes hors liste\nExtension séjour",
    conditions: "Dossier Omra complet\nEnfant 2–11 · Bébé 0–23 mois\nPlaces limitées\nPaiement manuel",
    meals: "Petit-déjeuner",
    guide: "Accompagnateur expérimenté",
    lodgingNote: "Makkah ~400 m Haram · Madinah proche Rawdah selon catégorie",
    coverImage: "https://images.unsplash.com/photo-1564769625905-50e93615e769?auto=format&fit=crop&w=1400&q=80",
    images: [
      "https://images.unsplash.com/photo-1564769625905-50e93615e769?auto=format&fit=crop&w=1400&q=80",
      "https://images.unsplash.com/photo-1565552645632-d725f61dff7d?auto=format&fit=crop&w=1400&q=80",
      "https://images.unsplash.com/photo-1591604129939-f1efa4d9f7fa?auto=format&fit=crop&w=1400&q=80",
      "https://images.unsplash.com/photo-1519817650390-64a93db51149?auto=format&fit=crop&w=1400&q=80",
    ],
    published: true,
    featured: true,
    departures: [dep(55, 11, 30, "Confort A"), dep(85, 11, 30, "Confort B")],
  },
  {
    service: "OMRA",
    title: "Omra Premium Madinah + Makkah — 14 nuits",
    slug: "omra-premium-14n",
    destination: "Madinah & Makkah",
    country: "Arabie Saoudite",
    transport: "FLIGHT",
    carrierName: "Saudia",
    hotelName: "Hôtels Premium Madinah & Makkah",
    hotelDistanceMeters: 250,
    omraCities: "MADINAH+MAKKAH",
    roomType: "Double premium",
    priceAdult: 340000,
    priceChild: 270000,
    priceInfant: 55000,
    summary:
      "Formule premium 14 nuits : hôtels proches, vol Saudia, programme Madinah puis Makkah.",
    description:
      "Omra premium pensée pour familles et seniors : 14 nuits, vol Saudia, hôtels sélectionnés à faible distance des lieux saints, rythme confortable et accompagnateur dédié. Le séjour commence à Madinah (visite de la Mosquée du Prophète, ziarat de base) puis transfert vers Makkah pour l'accomplissement de l'Omra et les prières au Haram. Assistance visa groupe, transferts privés/groupe, petit-déjeuner buffet. Le prix DZD inclut le transport aérien — aucun supplément vol. Paiement manuel : virement ou encaissement agence.",
    itinerary:
      "J1 Vol Algérie → Arabie · arrivée · transfert Madinah · installation hôtel proche\nJ2 Madinah · prières · orientation groupe · temps libre Rawdah selon créneaux\nJ3 Madinah · ziarat de base (sites autorisés) · rappel rites\nJ4 Madinah · journée libre spirituelle · assistance 24/7\nJ5 Madinah · préparation transfert · courses légères\nJ6 Transfert Madinah → Makkah · check-in hôtel proximité Haram\nJ7 Makkah · accomplissement Omra encadré · repos\nJ8-J10 Makkah · Haram · prières · temps libre famille/seniors\nJ11 Makkah · briefing retour · temps libre\nJ12-J13 Makkah · dernière période Haram · préparation bagages\nJ14 Transfert aéroport · vol retour",
    included:
      "Vol aller-retour Saudia\n14 nuits hôtels premium Madinah + Makkah\nTous transferts aéroport / inter-villes\nPetit-déjeuner buffet quotidien\nAccompagnateur dédié senior\nAssistance visa groupe (si applicable)\nBriefing rites Omra\nAssistance 24/7 pendant le séjour",
    excluded:
      "Déjeuners et dîners\nServices spa / laundry hôtel\nExtensions personnelles de séjour\nQurban et services religieux payants hors package\nAssurance individuelle\nPourboires",
    conditions:
      "Dossier Omra complet exigé tôt (passeport, photos, formulaires)\nEnfant 2–11 ans · Bébé 0–23 mois\nRègles de voyage femmes / mahram selon réglementation en vigueur\nAcompte élevé à la réservation · solde avant émission\nPaiement : virement bancaire ou encaissement agence uniquement\nPlaces très limitées (groupes premium)",
    meals: "Petit-déjeuner buffet quotidien (hôtels premium)",
    guide: "Accompagnateur senior expérimenté + hotline groupe 24/7",
    lodgingNote: "Hôtels premium · distance indicative ~250 m des sites selon confirmation finale du départ · chambres double premium",
    coverImage: "https://images.unsplash.com/photo-1565552645632-d725f61dff7d?auto=format&fit=crop&w=1400&q=80",
    images: [
      "https://images.unsplash.com/photo-1565552645632-d725f61dff7d?auto=format&fit=crop&w=1400&q=80",
      "https://images.unsplash.com/photo-1564769625905-50e93615e769?auto=format&fit=crop&w=1400&q=80",
      "https://images.unsplash.com/photo-1591604129939-f1efa4d9f7fa?auto=format&fit=crop&w=1400&q=80",
      "https://images.unsplash.com/photo-1519817650390-64a93db51149?auto=format&fit=crop&w=1400&q=80",
    ],
    published: true,
    featured: true,
    departures: [dep(65, 15, 20, "Premium 1"), dep(110, 15, 20, "Premium 2")],
  },
];

/**
 * Refreshes the seed galleries and copy.
 *
 * Opt-in only: SEED_REFRESH=1. The Back Office owns the catalogue once it
 * exists, so a manual edit must never be rewritten by a seed run. Two rules
 * are absolute here:
 *   - published and featured are Back Office decisions and are never written.
 *   - a row that an operator has edited is left alone unless the refresh was
 *     explicitly requested.
 */
async function enrichGalleries() {
  if (process.env.SEED_REFRESH !== "1") return 0;
  let updated = 0;
  for (const offer of OFFERS) {
    const row = await prisma.travelOffer.findUnique({ where: { slug: offer.slug } });
    if (!row) continue;
    const thinGallery = parseImages(row.images).length < 4 || row.coverImage !== offer.coverImage;
    const thinCopy = (row.description?.length ?? 0) < (offer.description?.length ?? 0);
    if (!thinGallery && !thinCopy) continue;
    await prisma.travelOffer.update({
      where: { id: row.id },
      data: {
        coverImage: offer.coverImage || row.coverImage,
        images: serializeImages(offer.images ?? []),
        summary: offer.summary,
        description: offer.description,
        itinerary: offer.itinerary,
        included: offer.included,
        excluded: offer.excluded,
        conditions: offer.conditions,
        meals: offer.meals || null,
        guide: offer.guide || null,
        lodgingNote: offer.lodgingNote || null,
        // published and featured are deliberately absent: they are Back Office
        // decisions, and a seed refresh must never re-publish an offer.
      },
    });
    updated += 1;
  }
  return updated;
}

/**
 * Idempotent seed: creates catalogue rows only when the table is empty.
 * It never overwrites an existing offer unless SEED_REFRESH=1 is set.
 */
export async function seedTravelCatalogue() {
  const existing = await listOffers({});
  if (existing.length > 0) {
    const refreshed = await enrichGalleries();
    return { created: 0, skipped: existing.length, refreshed };
  }
  for (const offer of OFFERS) {
    await createOffer(offer);
  }
  return { created: OFFERS.length, skipped: 0, refreshed: 0 };
}
