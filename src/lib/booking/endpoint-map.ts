export type ApiMethod = "GET" | "POST" | "PUT" | "DELETE";
export type ApiHost = "api" | "book" | "da";

export interface ApiEndpoint {
  method: ApiMethod;
  path: string;
  summary: string;
  tag: string;
  host: ApiHost;
}

export interface ApiGroup {
  id: string;
  label: string;
  tags: string[];
  live?: string;
}

export const API_GROUPS: ApiGroup[] = [
  { id: "analytics", label: "Analytique", tags: ["Analytics"] },
  { id: "stays", label: "Séjours", tags: ["Make bookings", "Manage bookings"], live: "/booking/office/stays" },
  { id: "flights", label: "Vols", tags: ["Flight Search", "Flight Bookings", "Airlines", "Airports"], live: "/booking/office/flights" },
  { id: "loyalty", label: "Fidélité", tags: ["Loyalty Program"] },
  {
    id: "catalog",
    label: "Catalogue",
    tags: [
      "Hotels",
      "Hotel rates",
      "Places",
      "Cities",
      "Countries",
      "Currencies",
      "IATA codes",
      "Hotel Facilities",
      "Hotel Types",
      "Hotel Chains",
      "Languages",
    ],
  },
  { id: "match", label: "Matching", tags: ["Hotel Match", "Async Hotel Match", "Room Match", "Room Group"], live: "/booking/office/matching" },
  { id: "prices", label: "Prix", tags: ["Price Index"], live: "/booking/office/pricing" },
  { id: "vouchers", label: "Bons", tags: ["Vouchers"], live: "/booking/office/vouchers" },
  { id: "supply", label: "Réglages", tags: ["Supply Customization"] },
];

const E = (
  method: ApiMethod,
  path: string,
  summary: string,
  tag: string,
  host: ApiHost,
): ApiEndpoint => ({ method, path, summary, tag, host });

export const API_ENDPOINTS: ApiEndpoint[] = [
  E("POST", "/analytics/weekly", "Analytique hebdomadaire", "Analytics", "da"),
  E("POST", "/analytics/report", "Rapport détaillé", "Analytics", "da"),
  E("POST", "/analytics/markets", "Analytique des marchés", "Analytics", "da"),
  E("POST", "/analytics/hotels", "Hôtels les plus réservés", "Analytics", "da"),
  E("POST", "/commissions/report", "Rapport de commissions", "Analytics", "da"),
  E("GET", "/bookings/guest-nationality-report", "Nationalités des clients", "Analytics", "da"),
  E("GET", "/bookings/source-markets-report", "Rapport des destinations", "Analytics", "da"),
  E("GET", "/bookings/hotels-sales-report", "Ventes par hôtel", "Analytics", "da"),
  E("POST", "/bookings/search", "Recherche texte des réservations", "Analytics", "da"),

  E("POST", "/rates/prebook", "1. Pré-réservation hôtel", "Make bookings", "book"),
  E("POST", "/rates/book", "2. Confirmer le séjour", "Make bookings", "book"),
  E("GET", "/prebooks/{prebookId}", "Lire une pré-réservation", "Manage bookings", "book"),
  E("GET", "/bookings", "Liste filtrée des séjours", "Manage bookings", "book"),
  E("GET", "/bookings/", "Tous les séjours", "Manage bookings", "book"),
  E("GET", "/bookings/{bookingId}", "Fiche séjour", "Manage bookings", "book"),
  E("PUT", "/bookings/{bookingId}", "Annuler un séjour", "Manage bookings", "book"),
  E("PUT", "/bookings/{bookingId}/amend", "Modifier le nom du client", "Manage bookings", "book"),
  E("POST", "/bookings/{bookingId}/alternative-prebooks", "Changer dates ou occupation", "Manage bookings", "book"),
  E("POST", "/rates/rebook", "Rebook, annule puis recrée", "Manage bookings", "book"),

  E("POST", "/flights/rates", "Recherche de vols", "Flight Search", "api"),
  E("POST", "/flights/rates/matrix", "Matrice de prix par date", "Flight Search", "api"),
  E("POST", "/flights/booking-links", "Liens site compagnie", "Flight Search", "api"),
  E("POST", "/flights/verify", "Vérifier une offre", "Flight Search", "api"),
  E("POST", "/flights/prebooks", "1. Pré-réservation vol", "Flight Bookings", "api"),
  E("GET", "/flights/prebooks/{prebookId}", "Lire une pré-réservation vol", "Flight Bookings", "api"),
  E("POST", "/flights/prebooks/{prebookId}/services", "Ajouter ou retirer un service", "Flight Bookings", "api"),
  E("POST", "/flights/bookings", "2. Confirmer le billet", "Flight Bookings", "api"),
  E("GET", "/flights/bookings", "Liste des billets", "Flight Bookings", "api"),
  E("GET", "/flights/bookings/{bookingId}", "Fiche billet", "Flight Bookings", "api"),
  E("GET", "/flights/bookings/{bookingId}/services", "Services du billet", "Flight Bookings", "api"),
  E("POST", "/flights/bookings/{bookingId}/services", "Choisir des services après émission", "Flight Bookings", "api"),
  E("POST", "/flights/bookings/{bookingId}/services/confirm", "Vendre les services choisis", "Flight Bookings", "api"),
  E("GET", "/flights/bookings/{bookingId}/cancellations", "Devis d’annulation vol", "Flight Bookings", "api"),
  E("POST", "/flights/bookings/{bookingId}/cancellations", "Annuler un billet", "Flight Bookings", "api"),
  E("POST", "/flights/bookings/{bookingId}/extra-charges/precharges", "Préparer un supplément", "Flight Bookings", "api"),
  E("POST", "/flights/bookings/{bookingId}/extra-charges/charges", "Confirmer un supplément", "Flight Bookings", "api"),
  E("PUT", "/flights/bookings/{bookingId}/extra-charges/charges", "Marquer un supplément payé", "Flight Bookings", "api"),
  E("GET", "/data/flights/airlines", "Liste des compagnies", "Airlines", "api"),
  E("GET", "/data/flights/airlines/iatas", "Codes IATA compagnies", "Airlines", "api"),
  E("GET", "/data/flights/airlines/iatas/{iataCode}", "Compagnie par code", "Airlines", "api"),
  E("GET", "/data/flights/airports", "Recherche d’aéroports", "Airports", "api"),
  E("GET", "/data/flights/airports/iatas", "Codes IATA aéroports", "Airports", "api"),
  E("GET", "/data/flights/airports/iatas/{iataCode}", "Aéroport par code", "Airports", "api"),

  E("GET", "/guests", "Tous les clients fidélité", "Loyalty Program", "api"),
  E("GET", "/guests/{guestId}", "Fiche client", "Loyalty Program", "api"),
  E("GET", "/guests/{guestId}/bookings", "Réservations d’un client", "Loyalty Program", "api"),
  E("GET", "/guests/{guestId}/vouchers", "Bons d’un client", "Loyalty Program", "api"),
  E("GET", "/guests/{guestId}/loyalty-points", "Points d’un client", "Loyalty Program", "api"),
  E("POST", "/guests/{guestId}/loyalty-points/redeem", "Utiliser des points", "Loyalty Program", "api"),
  E("GET", "/loyalties", "Réglages du programme", "Loyalty Program", "api"),
  E("PUT", "/loyalties", "Modifier le programme", "Loyalty Program", "api"),

  E("GET", "/data/hotels", "Liste d’hôtels", "Hotels", "api"),
  E("GET", "/data/hotel", "Fiche hôtel", "Hotels", "api"),
  E("GET", "/data/hotel/search", "Recherche sémantique", "Hotels", "api"),
  E("GET", "/data/hotels/semantic-search", "Recherche sémantique bêta", "Hotels", "api"),
  E("GET", "/data/hotel/ask", "Question sur un hôtel", "Hotels", "api"),
  E("GET", "/data/hotels/room-search", "Recherche de chambre", "Hotels", "api"),
  E("GET", "/data/reviews", "Avis d’un hôtel", "Hotels", "api"),
  E("GET", "/data/hotel/{hotelId}/tax-schema", "Schéma de taxes", "Hotels", "api"),
  E("GET", "/data/hotel/{hotelId}/registration", "Immatriculation", "Hotels", "api"),
  E("POST", "/data/hotel/highlights", "Générer les points forts", "Hotels", "api"),
  E("POST", "/data/hotel/description-evaluation", "Évaluer une description", "Hotels", "api"),
  E("POST", "/hotels/rates", "Tarifs hôtels", "Hotel rates", "api"),
  E("POST", "/hotels/rates/batch", "Tarifs par date d’arrivée", "Hotel rates", "api"),
  E("POST", "/hotels/min-rates", "Tarif minimum", "Hotel rates", "api"),
  E("GET", "/data/places", "Liste de lieux", "Places", "api"),
  E("GET", "/data/places/{placeId}", "Fiche lieu", "Places", "api"),
  E("GET", "/data/cities", "Villes d’un pays", "Cities", "api"),
  E("GET", "/data/countries", "Pays", "Countries", "api"),
  E("GET", "/data/currencies", "Devises", "Currencies", "api"),
  E("GET", "/data/iataCodes", "Codes IATA", "IATA codes", "api"),
  E("GET", "/data/facilities", "Équipements", "Hotel Facilities", "api"),
  E("GET", "/data/hotelTypes", "Types d’hôtel", "Hotel Types", "api"),
  E("GET", "/data/chains", "Chaînes hôtelières", "Hotel Chains", "api"),
  E("GET", "/data/languages", "Langues", "Languages", "api"),

  E("GET", "/hotels/match/partners", "Partenaires de matching", "Hotel Match", "api"),
  E("POST", "/hotels/match/partners/with-id", "Associer des ids partenaire", "Hotel Match", "api"),
  E("POST", "/hotels/match/async", "Lancer un matching hôtel", "Async Hotel Match", "api"),
  E("GET", "/hotels/match/async/jobs/{jobId}/status", "Statut du matching hôtel", "Async Hotel Match", "api"),
  E("GET", "/hotels/match/async/jobs/{jobId}", "Résultat CSV du matching", "Async Hotel Match", "api"),
  E("POST", "/rooms/match", "Matcher des chambres", "Room Match", "api"),
  E("POST", "/rooms/match/async", "Lancer un matching chambres", "Room Match", "api"),
  E("GET", "/rooms/match/async/jobs/{jobId}", "Statut du matching chambres", "Room Match", "api"),
  E("GET", "/rooms/match/async/matches/{hotelId}", "Correspondances d’un hôtel", "Room Match", "api"),
  E("DELETE", "/rooms/match/async/matches/{hotelId}", "Effacer les correspondances d’un hôtel", "Room Match", "api"),
  E("DELETE", "/rooms/match/async/matches", "Effacer toutes les correspondances", "Room Match", "api"),
  E("GET", "/rooms/match/async/scoring-profile", "Profil de score", "Room Match", "api"),
  E("PUT", "/rooms/match/async/scoring-profile", "Enregistrer le profil de score", "Room Match", "api"),
  E("DELETE", "/rooms/match/async/scoring-profile", "Réinitialiser le profil", "Room Match", "api"),
  E("POST", "/rooms/match/async/scoring-profile/preview", "Prévisualiser un score", "Room Match", "api"),
  E("POST", "/rooms/group", "Grouper des chambres", "Room Group", "api"),
  E("POST", "/rooms/group/with-reference", "Grouper vers un référentiel", "Room Group", "api"),

  E("GET", "/prices/city", "Indice de prix d’une ville", "Price Index", "api"),
  E("GET", "/prices/hotels", "Indice de prix des hôtels", "Price Index", "api"),
  E("GET", "/prices/public", "Prix public en cache", "Price Index", "api"),

  E("GET", "/vouchers", "Liste des bons", "Vouchers", "da"),
  E("POST", "/vouchers", "Créer un bon", "Vouchers", "da"),
  E("GET", "/vouchers/{voucherID}", "Fiche bon", "Vouchers", "da"),
  E("GET", "/vouchers/history", "Historique d’usage", "Vouchers", "da"),
  E("PUT", "/vouchers/{id}", "Modifier un bon", "Vouchers", "da"),
  E("PUT", "/vouchers/{id}/status", "Changer le statut", "Vouchers", "da"),
  E("DELETE", "/vouchers/{id}/", "Supprimer un bon", "Vouchers", "da"),

  E("GET", "/supply-customization", "Lire les réglages d’offre", "Supply Customization", "api"),
  E("PUT", "/supply-customization", "Modifier les réglages d’offre", "Supply Customization", "api"),
];

export function officeHref(group: ApiGroup) {
  return group.live ?? `/booking/office/map/${group.id}`;
}

export function groupById(id: string) {
  return API_GROUPS.find((group) => group.id === id) ?? null;
}

export function endpointsOf(group: ApiGroup) {
  return API_ENDPOINTS.filter((endpoint) => group.tags.includes(endpoint.tag));
}
