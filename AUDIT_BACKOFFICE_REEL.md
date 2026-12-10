# Audit réel du backoffice AlyaTrip

Date : 9 décembre 2026. Méthode : lecture du code sous `src/app/booking/office`, `src/app/ops`, `src/lib/booking`, `src/lib/liteapi.ts`, `src/lib/nuitee`. Aucun POST, PUT ou DELETE n’a été envoyé à Nuitee pendant cet audit. Aucun code applicatif n’a été modifié pour produire ce fichier.

Catalogue compté dans `src/lib/booking/endpoint-map.ts` lignes 56 à 167 : 104 endpoints (Analytique 9, Séjours 10, Vols 24, Fidélité 8, Catalogue 24, Matching 17, Prix 3, Bons 7, Réglages 2). Activités et eSIM ne sont pas dans ce catalogue.

Une page SOLIDE exige les 7 conditions en OUI. Une page VITRINE n’a ni bouton d’action sur un dossier, ni lien d’une ligne vers une fiche. Le reste est PARTIEL.

## 1. Verdict

0 page SOLIDE. 6 pages PARTIELLES. 10 pages VITRINE. Sur 48 endpoints d’écriture du catalogue (POST, PUT, DELETE), 4 ont un bouton et 5 sont une route `/api/ops` sans bouton. Il reste 39 écritures non branchées. Les 4 boutons : annuler un séjour, annuler un billet, créer un bon, activer ou désactiver un bon. Aucun n’enregistre qui a cliqué. Le code d’appel utilise `environment = "sandbox"` par défaut (`src/lib/nuitee/client.ts` lignes 137 et 116-120) et donc `LITEAPI_API_KEY`. La valeur réelle de cette variable n’a pas été lue : sandbox ou production, non vérifié.

## 2. Les 16 pages

| Page | Verdict | Conditions OK | Actions réelles | Ce qui manque |
|---|---|---|---|---|
| Accueil | VITRINE | 0/7 | Aucune | Liste, fiche, action |
| Analytique | VITRINE | 1/7 | Bouton Voir : recharge le rapport | Clic ligne, action sur un hôtel, pagination |
| Séjours | PARTIEL | 3/7 | Lien du nom vers la fiche. Bouton Chercher | Pagination, filtre statut, action sur la ligne |
| Fiche séjour | PARTIEL | 2/7 | Bouton Annuler la réservation | Confirmation, chargement, erreur, trace, lien client |
| Vols | PARTIEL | 2/7 | Lien du nom vers la fiche. Bouton Chercher | La recherche filtre la liste déjà chargée |
| Fiche vol | PARTIEL | 2/7 | Devis affiché au chargement. Bouton Annuler le billet | Chargement, erreur, trace, lien client |
| Fidélité | VITRINE | 1/7 | Lien texte vers Clients | Fiche invité, redeem, modifier le programme |
| Clients | VITRINE | 0/7 | Aucune | Lien fiche, appel `/guests/{id}` |
| Catalogue | VITRINE | 1/7 | Boutons Pays et Devises | Fiche, les 22 autres endpoints catalogue |
| Matching | VITRINE | 1/7 | Bouton Voir : lit les correspondances d’un hôtel | Lancer un job, enregistrer un score, effacer |
| Prix | VITRINE | 1/7 | Bouton Voir : lit l’indice ville | `/prices/hotels`, `/prices/public`, fiche |
| Bons office | VITRINE | 1/7 | Aucune | Créer, activer, fiche, historique |
| Réglages | VITRINE | 1/7 | Aucune | PUT `/supply-customization` |
| OPS dossiers | PARTIEL | 1/7 | Lien vers `/ops/{id}`. Bouton Filtrer | Données Prisma, pas Nuitee. Pas de pagination |
| OPS bons | PARTIEL | 2/7 | Créer inactif. Activer ou Désactiver | Confirmation, erreur, fiche, trace |
| Historique bons | VITRINE | 1/7 | Aucune | Clic vers la réservation ou le bon |

Sous-page lue en plus : `/ops/[id]` est VITRINE, 1/7. Elle affiche la ligne Prisma et les `OpsEvent`. Aucun bouton. Fichier `src/app/ops/[id]/page.tsx` lignes 9 et 24.

### Détail des 7 conditions

Condition 1 = liste + recherche + filtres serveur + pagination. Condition 4 = confirmation + chargement + erreur utile + résultat visible, les quatre ensemble. Si un seul manque, la condition est NON.

**Accueil** `src/app/booking/office/page.tsx`. 1 NON : cartes de navigation, ligne 13, pas de liste. 2 NON. 3 NON. 4 NON. 5 NON. 6 NON : aucun appel Nuitee. 7 NON : les liens ouvrent une section, pas un dossier.

**Analytique** `src/components/booking/office/WorkScreens.tsx` lignes 87-98. 1 NON : pas de pagination. 2 NON : `Grid` lignes 100-106, aucune cellule n’est un lien. 3 NON. 4 NON. 5 NON. 6 OUI : `loadHotelsReport` appelle `POST /analytics/hotels` dans `src/lib/booking/office-tools.ts` ligne 39. 7 NON.

**Séjours** `src/app/booking/office/stays/page.tsx`. 1 NON : un champ `q` lignes 31-38, pas de page ni de filtre statut. 2 OUI : lien ligne 57 vers `/booking/office/stays/{id}`. 3 NON sur cette page. 4 NON. 5 NON. 6 OUI : `searchStays` `src/lib/booking/office.ts` lignes 182-188 appelle `POST /bookings/search`, `GET /bookings` et `GET /bookings/{id}`. Sans `q`, `loadStays` ligne 86 appelle `GET /bookings/` avec des dates fixes `2024-01-01` / `2027-12-31`. 7 OUI : le lien de la ligne 57 est l’écran suivant. Pas de lien paiement.

**Fiche séjour** `src/app/booking/office/stays/[bookingId]/page.tsx`. 1 NON. 2 NON : c’est déjà la fiche. 3 OUI : bouton lignes 66-67, seulement si `status === "CONFIRMED"` ligne 64, appelle `cancelBooking` ligne 19. 4 NON : pas de case, pas d’état pending, pas de `catch`. Un échec n’affiche pas de message. Le succès est une redirection ligne 20. 5 NON : `appendOpsEvent` n’est pas appelé ici. Il n’existe que dans les routes checkout public (`src/app/api/checkout/book/route.ts` ligne 244). 6 OUI : `loadStayDetail` `src/lib/booking/office.ts` ligne 141, `GET /bookings/{bookingId}`. 7 NON : lien retour vers la liste ligne 42, pas vers un client ni un paiement.

**Vols** `src/app/booking/office/flights/page.tsx`. 1 NON. 2 OUI : lien ligne 55. 3 NON. 4 NON. 5 NON. 6 NON : `loadFlights` ligne 16 charge `GET /flights/bookings` sans `airlinePnr` ni `lastName` (`src/lib/booking/office.ts` ligne 288). Le filtre lignes 16-22 est un `.filter` en mémoire. 7 OUI : lien vers la fiche.

**Fiche vol** `src/app/booking/office/flights/[bookingId]/page.tsx`. 1 NON. 2 NON. 3 OUI : le devis est lu au chargement ligne 16. Le bouton lignes 81-82 appelle `cancelFlightBooking` ligne 21. 4 NON : la case lignes 77-79 bloque l’envoi si elle n’est pas cochée (ligne 20), mais il n’y a pas de chargement ni de `catch`. 5 NON. 6 OUI : `getFlightBooking` ligne 293 de `office.ts`, devis `getFlightCancellationQuote` ligne 299. 7 NON.

**Fidélité** `WorkScreens.tsx` lignes 114-123. 1 NON. 2 NON : les lignes 125-132 ne sont pas des liens. 3 NON : pas de redeem ni de PUT. 4 NON. 5 NON. 6 OUI : `GET /guests` et `GET /loyalties`, `office-tools.ts` lignes 56 et 60. 7 NON : le lien ligne 121 va vers Clients, qui n’est pas la fiche de l’invité.

**Clients** `src/app/booking/office/clients/page.tsx` lignes 6-7. 1 NON. 2 NON : le tableau n’a pas de `Link`. 3 NON. 4 NON. 5 NON. 6 NON : `loadClients` regroupe en mémoire les séjours et les vols (`office.ts` lignes 326-342). Aucun `GET /guests/{guestId}`. 7 NON.

**Catalogue** `WorkScreens.tsx` lignes 145-160. 1 NON : `rows.slice(0, 80)` ligne 165, coupure locale, pas une page serveur. 2 NON. 3 NON. 4 NON. 5 NON. 6 OUI pour pays et devises seulement : `GET /data/countries` et `GET /data/currencies`, `office-tools.ts` lignes 64 et 68. Le filtre `needle` lignes 149-152 est local. 7 NON.

**Matching** `WorkScreens.tsx` lignes 179-204. 1 NON. 2 NON. 3 NON : Voir ne lance pas de job. 4 NON. 5 NON. 6 OUI : `GET /hotels/match/partners`, `GET /rooms/match/async/scoring-profile`, et si `hotelId` est rempli `GET /rooms/match/async/matches/{hotelId}` (`office-tools.ts` lignes 44, 48, 52). 7 NON.

**Prix** `WorkScreens.tsx` lignes 210-221. 1 NON. 2 NON. 3 NON. 4 NON. 5 NON. 6 OUI si pays et ville sont soumis : `GET /prices/city`, `office-tools.ts` ligne 73. 7 NON.

**Bons office** `src/app/booking/office/vouchers/page.tsx` ligne 6. 1 NON. 2 NON. 3 NON. 4 NON. 5 NON. 6 OUI : `GET /vouchers`, `office.ts` ligne 346. 7 NON.

**Réglages** `WorkScreens.tsx` `SupplyScreen` ligne 226. 1 NON. 2 NON. 3 NON. 4 NON. 5 NON. 6 OUI : `GET /supply-customization`, `office-tools.ts` ligne 78. 7 NON.

**OPS dossiers** `src/app/ops/page.tsx` lignes 24 et 66. 1 NON : `listOps` prend 50 lignes, pas de contrôle de page (`src/lib/ops/store.ts`). 2 OUI : lien vers `/ops/{id}`. 3 NON. 4 NON. 5 NON : la timeline n’est pas sur cette page. 6 NON : `prisma.opsTransaction.findMany`, pas un appel Nuitee. 7 OUI vers la fiche locale.

**OPS bons** `src/app/ops/vouchers/page.tsx`. 1 NON : `listVouchers()` sans choix de page dans le formulaire (ligne 21). 2 NON : la ligne n’a pas de lien fiche. 3 OUI : Créer inactif lignes 24-37 et 65. Activer ou Désactiver lignes 41-45 et 90-91. 4 NON : pas de case, pas de pending. L’erreur de liste est affichée ligne 54. L’erreur de création n’est pas lue. 5 NON. 6 OUI : `GET /vouchers`. 7 NON.

**Historique bons** `src/app/ops/vouchers/history/page.tsx`. 1 NON. 2 NON. 3 NON. 4 NON. 5 NON. 6 OUI : `listVoucherHistory`, `GET /vouchers/history`. 7 NON.

**Fiche OPS** `src/app/ops/[id]/page.tsx` ligne 9. 6 NON : `getOps` lit Prisma. 3 NON. Aucun bouton.

### Boutons qui devraient exister et qui n’existent pas

- Fiche séjour : modifier le nom (`PUT /bookings/{bookingId}/amend`), changer les dates (`POST /bookings/{bookingId}/alternative-prebooks` puis `POST /rates/rebook`), lire le prebook (`GET /prebooks/{prebookId}`). Le prebookId est affiché, pas cliquable.
- Fiche vol : services, suppléments, recherche par `airlinePnr` + nom. Le devis et l’annulation existent déjà.
- Fidélité : ouvrir `GET /guests/{guestId}`, redeem `POST /guests/{guestId}/loyalty-points/redeem`.
- Bons office : les boutons sont sur `/ops/vouchers`, pas sur `/booking/office/vouchers`. Pas de `GET /vouchers/{id}`, pas de `PUT /vouchers/{id}`, pas de `DELETE`.
- Matching : `POST /hotels/match/async`, `POST /rooms/match/async`, `PUT` du profil de score.
- Réglages : `PUT /supply-customization`.
- Aucune page : qui a cliqué, à quelle heure.

### Endpoints par section, appelés par une page du backoffice

| Section | Appelés par une page | Total | Lesquels |
|---|---|---|---|
| Analytique | 2 | 9 | `POST /analytics/hotels`, `POST /bookings/search` |
| Séjours | 4 | 10 | `GET /bookings/`, `GET /bookings`, `GET /bookings/{bookingId}`, `PUT /bookings/{bookingId}` |
| Vols | 4 | 24 | `GET /flights/bookings`, `GET /flights/bookings/{bookingId}`, `GET .../cancellations`, `POST .../cancellations` |
| Fidélité | 2 | 8 | `GET /guests`, `GET /loyalties` |
| Catalogue | 2 | 24 | `GET /data/countries`, `GET /data/currencies` |
| Matching | 3 | 17 | `GET /hotels/match/partners`, `GET /rooms/match/async/scoring-profile`, `GET /rooms/match/async/matches/{hotelId}` |
| Prix | 1 | 3 | `GET /prices/city` |
| Bons | 4 | 7 | `GET /vouchers`, `GET /vouchers/history`, `POST /vouchers`, `PUT /vouchers/{id}/status` |
| Réglages | 1 | 2 | `GET /supply-customization` |

Total pages : 23 chemins distincts sur 104. Six routes `src/app/api/ops` n’ont aucun bouton : `POST /rates/prebook`, `POST /rates/book`, `POST /flights/prebooks`, `POST /flights/bookings`, `GET /vouchers/{voucherID}`, `PUT /vouchers/{id}`.

### Écriture : sandbox ou production

`nuiteeFetch` prend `environment = "sandbox"` si l’appelant ne passe rien (`src/lib/nuitee/client.ts` ligne 137). La clé lue est alors `LITEAPI_API_KEY` (lignes 116-120). Les boutons Annuler, Créer et Activer ne passent pas `environment: "production"`. Ils partent donc vers le créneau sandbox du code. Si `LITEAPI_API_KEY` contient une clé de production, l’écriture touche la production. Cette valeur n’a pas été ouverte : non vérifié.

## 3. Les 104 endpoints

Statut : `bouton` = une page du backoffice l’appelle. `lecture` = une page le lit, sans bouton d’écriture. `route` = seulement `src/app/api/ops`, aucun bouton. `absent` = pas appelé par le backoffice. Le site public de réservation n’est pas compté ici.

### Analytique (2/9)

| Méthode | Chemin | Statut |
|---|---|---|
| POST | /analytics/weekly | absent |
| POST | /analytics/report | absent |
| POST | /analytics/markets | absent |
| POST | /analytics/hotels | lecture |
| POST | /commissions/report | absent |
| GET | /bookings/guest-nationality-report | absent |
| GET | /bookings/source-markets-report | absent |
| GET | /bookings/hotels-sales-report | absent |
| POST | /bookings/search | lecture |

### Séjours (4/10)

| Méthode | Chemin | Statut |
|---|---|---|
| POST | /rates/prebook | route |
| POST | /rates/book | route |
| GET | /prebooks/{prebookId} | absent |
| GET | /bookings | lecture |
| GET | /bookings/ | lecture |
| GET | /bookings/{bookingId} | lecture |
| PUT | /bookings/{bookingId} | bouton |
| PUT | /bookings/{bookingId}/amend | absent |
| POST | /bookings/{bookingId}/alternative-prebooks | absent |
| POST | /rates/rebook | absent |

### Vols (4/24)

| Méthode | Chemin | Statut |
|---|---|---|
| POST | /flights/rates | absent |
| POST | /flights/rates/matrix | absent |
| POST | /flights/booking-links | absent |
| POST | /flights/verify | absent |
| POST | /flights/prebooks | route |
| GET | /flights/prebooks/{prebookId} | absent |
| POST | /flights/prebooks/{prebookId}/services | absent |
| POST | /flights/bookings | route |
| GET | /flights/bookings | lecture |
| GET | /flights/bookings/{bookingId} | lecture |
| GET | /flights/bookings/{bookingId}/services | absent |
| POST | /flights/bookings/{bookingId}/services | absent |
| POST | /flights/bookings/{bookingId}/services/confirm | absent |
| GET | /flights/bookings/{bookingId}/cancellations | lecture |
| POST | /flights/bookings/{bookingId}/cancellations | bouton |
| POST | /flights/bookings/{bookingId}/extra-charges/precharges | absent |
| POST | /flights/bookings/{bookingId}/extra-charges/charges | absent |
| PUT | /flights/bookings/{bookingId}/extra-charges/charges | absent |
| GET | /data/flights/airlines | absent |
| GET | /data/flights/airlines/iatas | absent |
| GET | /data/flights/airlines/iatas/{iataCode} | absent |
| GET | /data/flights/airports | absent |
| GET | /data/flights/airports/iatas | absent |
| GET | /data/flights/airports/iatas/{iataCode} | absent |

### Fidélité (2/8)

| Méthode | Chemin | Statut |
|---|---|---|
| GET | /guests | lecture |
| GET | /guests/{guestId} | absent |
| GET | /guests/{guestId}/bookings | absent |
| GET | /guests/{guestId}/vouchers | absent |
| GET | /guests/{guestId}/loyalty-points | absent |
| POST | /guests/{guestId}/loyalty-points/redeem | absent |
| GET | /loyalties | lecture |
| PUT | /loyalties | absent |

### Catalogue (2/24)

| Méthode | Chemin | Statut |
|---|---|---|
| GET | /data/hotels | absent |
| GET | /data/hotel | absent |
| GET | /data/hotel/search | absent |
| GET | /data/hotels/semantic-search | absent |
| GET | /data/hotel/ask | absent |
| GET | /data/hotels/room-search | absent |
| GET | /data/reviews | absent |
| GET | /data/hotel/{hotelId}/tax-schema | absent |
| GET | /data/hotel/{hotelId}/registration | absent |
| POST | /data/hotel/highlights | absent |
| POST | /data/hotel/description-evaluation | absent |
| POST | /hotels/rates | absent |
| POST | /hotels/rates/batch | absent |
| POST | /hotels/min-rates | absent |
| GET | /data/places | absent |
| GET | /data/places/{placeId} | absent |
| GET | /data/cities | absent |
| GET | /data/countries | lecture |
| GET | /data/currencies | lecture |
| GET | /data/iataCodes | absent |
| GET | /data/facilities | absent |
| GET | /data/hotelTypes | absent |
| GET | /data/chains | absent |
| GET | /data/languages | absent |

### Matching (3/17)

| Méthode | Chemin | Statut |
|---|---|---|
| GET | /hotels/match/partners | lecture |
| POST | /hotels/match/partners/with-id | absent |
| POST | /hotels/match/async | absent |
| GET | /hotels/match/async/jobs/{jobId}/status | absent |
| GET | /hotels/match/async/jobs/{jobId} | absent |
| POST | /rooms/match | absent |
| POST | /rooms/match/async | absent |
| GET | /rooms/match/async/jobs/{jobId} | absent |
| GET | /rooms/match/async/matches/{hotelId} | lecture |
| DELETE | /rooms/match/async/matches/{hotelId} | absent |
| DELETE | /rooms/match/async/matches | absent |
| GET | /rooms/match/async/scoring-profile | lecture |
| PUT | /rooms/match/async/scoring-profile | absent |
| DELETE | /rooms/match/async/scoring-profile | absent |
| POST | /rooms/match/async/scoring-profile/preview | absent |
| POST | /rooms/group | absent |
| POST | /rooms/group/with-reference | absent |

### Prix (1/3)

| Méthode | Chemin | Statut |
|---|---|---|
| GET | /prices/city | lecture |
| GET | /prices/hotels | absent |
| GET | /prices/public | absent |

### Bons (4/7)

| Méthode | Chemin | Statut |
|---|---|---|
| GET | /vouchers | lecture |
| POST | /vouchers | bouton |
| GET | /vouchers/{voucherID} | route `GET` sans bouton, `src/app/api/ops/vouchers/[id]/route.ts` ligne 6 |
| GET | /vouchers/history | lecture |
| PUT | /vouchers/{id} | route sans bouton, même fichier ligne 13 |
| PUT | /vouchers/{id}/status | bouton |
| DELETE | /vouchers/{id}/ | absent |

### Réglages (1/2)

| Méthode | Chemin | Statut |
|---|---|---|
| GET | /supply-customization | lecture |
| PUT | /supply-customization | absent |

Compte : 4 bouton, 19 lecture, 6 route sans bouton, 75 absent. 4+19+6+75 = 104.

## 4. Les 10 branchements qui rendent le backoffice vivant

1. Confirmation, erreur et trace sur l’annulation séjour. Fichier `src/app/booking/office/stays/[bookingId]/page.tsx` ligne 17. Endpoint déjà appelé : `PUT /bookings/{bookingId}`. Il manque la case, le `catch`, et un `OpsEvent` avec l’identité de l’agent.
2. Même garde-fou sur l’annulation vol. Fichier `src/app/booking/office/flights/[bookingId]/page.tsx` ligne 18. Endpoint : `POST /flights/bookings/{bookingId}/cancellations`. La case existe. Il manque le message d’erreur et la trace.
3. Lien de chaque bon vers une fiche. Nouveau fichier à côté de `src/app/ops/vouchers/page.tsx`. Endpoint : `GET /vouchers/{voucherID}`, déjà codé sans bouton dans `src/app/api/ops/vouchers/[id]/route.ts` ligne 6.
4. Modifier le nom sur la fiche séjour. Même page que le point 1. Endpoint : `PUT /bookings/{bookingId}/amend`. La fonction `amendBookingGuests` est dans `src/lib/nuitee/hotels.ts` ligne 517 et n’a aucun appelant d’écran.
5. Recherche vol côté serveur. Fichier `src/app/booking/office/flights/page.tsx` ligne 16. Endpoint : `GET /flights/bookings` avec `airlinePnr` et `lastName`. Les paramètres existent dans `src/lib/nuitee/flights.ts` ligne 311 et ne sont pas passés.
6. Fiche invité. Fichier `src/components/booking/office/WorkScreens.tsx` ligne 125, rendre la ligne cliquable. Endpoint : `GET /guests/{guestId}`.
7. Pagination des séjours. Fichier `src/app/booking/office/stays/page.tsx`. Endpoint déjà utilisé : `GET /bookings/` (`office.ts` ligne 86). Aujourd’hui les dates sont fixes et il n’y a pas de page suivante.
8. Activer le programme fidélité depuis l’écran. `WorkScreens.tsx` ligne 139. Endpoint : `PUT /loyalties`. Aucun bouton.
9. Enregistrer le réglage d’offre. `WorkScreens.tsx` `SupplyScreen` ligne 226. Endpoint : `PUT /supply-customization`.
10. Lancer un matching puis afficher le statut. `WorkScreens.tsx` ligne 201. Endpoints : `POST /hotels/match/async` puis `GET /hotels/match/async/jobs/{jobId}/status`. Aucun des deux n’est appelé.

Ces dix points ne couvrent pas le mot de passe. Sans login, les quatre boutons d’écriture restent ouverts à quiconque a l’URL. Ce n’est pas un endpoint Nuitee.
