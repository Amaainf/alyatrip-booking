# STEP 4 — Final Quality, Security & UX Audit

Périmètre : dépôt local uniquement. STEP 0 à 3 sont conservés. Aucun commit, push, déploiement, migration distante, ni écriture réelle chez Nuitée.

## A. Résumé exécutif

L'audit a confirmé que les écritures sensibles passent par `runAction`, que DRY_RUN coupe l'appel réseau avant `fetch`, et que les quatre espaces (fondations, back-office, matching, prix et bons) sont toujours branchés sur les contrats déjà vérifiés.

Les 8 erreurs ESLint `react-hooks/set-state-in-effect` et l'avertissement `formatPrice` du checkout public sont corrigés sans désactiver la règle. Le parcours de paiement n'a pas été rejoué dans un navigateur.

Verdict : **PARTIAL**. Le dépôt est prêt pour la revue indépendante. Il n'est pas prêt pour un déploiement.

## B. Audit transversal

### Architecture

Next.js App Router. Les pages office, ops et les routes `/api/ops` sont dynamiques. Le middleware exige une session pour `/booking/office`, `/ops` et `/api/ops`. Les groupes Prix et Matching ouvrent leurs espaces dédiés. Les anciens écrans `PricesScreen` et `MatchScreen` restent dans le code. Aucune route des STEP 0 à 3 n'a été retirée. Le build les compile toutes.

### STEP 0

Session JWT HS256, cookie `httpOnly`, `SameSite=lax`, 8 heures, renouvellement dans les 2 dernières heures. `AUTH_SECRET` absent ou trop court : pas de session. `requirePageUser` et `runAction` relisent `AdminUser` en base (compte inactif refusé). Les permissions AGENT / SUPERVISOR / ADMIN n'ont pas été élargies. `maskSnapshot` masque secrets, e-mails et téléphones. Le bandeau d'environnement et les boutons d'action sont inchangés.

### STEP 1

Annulation hôtel et vol, amend du titulaire, recherche vol, pagination non native des séjours, fidélité, supply et bons passent toujours par `runAction` quand ils écrivent. `useAction` affiche « Nuitée n'a pas confirmé » quand le statut est `DRY_RUN` ou que le corps est simulé. Les tests STEP 1 ont été réexécutés : 11 passés.

### STEP 2

Partenaires, fiche tirée de la liste, matches par `hotelId`, scores et bandes seulement s'ils sont renvoyés, profil de score, job par UUID, polling qui s'arrête. Aucun job n'a été lancé. Tests matching : 9 passés.

### STEP 3

Prix ville, hôtels et public restent en lecture. Deux devises ne produisent ni total ni moyenne. Les bons gardent la fiche, l'historique exact, la création simulée et le statut `active` / `inactive`. Tests STEP 3 : 11 passés, dont le nouveau contrôle de devise bureau.

## C. Sécurité

Corrections :

- `GET /api/ops/vouchers`, `GET /api/ops/vouchers/{id}` et `GET /api/ops/vouchers/history` exigeaient seulement le cookie. Ils passent maintenant par `requirePermission("office.read")`, donc le compte est relu et doit être actif. `page` et `limit` sont bornés à 10, 20 ou 50.
- La fiche dossier disait que le secret de paiement n'était pas stocké. Il l'est, dans `PrebookSession`, pour le SDK. Le texte dit maintenant qu'il reste côté serveur et n'est pas affiché. La valeur n'est pas ajoutée à la page.

Constaté, non modifié :

- `secretKey` (secret Stripe du prebook) est renvoyé au navigateur parce que le Payment SDK en a besoin, et il est persisté. `maskSnapshot` et `redact` le retirent des journaux et des corps d'erreur. Un accès à la base ou au `sessionStorage` le révèle. Le retirer casserait le paiement.
- `formatMoney` sur le site public met encore EUR si la devise manque. Ce n'est pas le chemin bureau. Le changer modifierait l'affichage du checkout. Non fait.
- La recherche d'hôtels envoie `currency: "EUR"` comme paramètre de requête au fournisseur. Les montants affichés gardent la devise de la réponse. Ce n'est pas une conversion locale de deux devises.
- Le middleware renouvelle le cookie à partir du rôle du JWT. Les pages et `runAction` relisent la base. Un rôle périmé dans le cookie ne suffit pas pour une écriture.
- CSRF : cookie `SameSite=lax` et `httpOnly`. Un POST cross-site simple n'envoie pas ce cookie. Pas de jeton CSRF supplémentaire.
- Login : `next` n'accepte que `/booking/office` et `/ops`.

Aucune clé API n'a été imprimée dans ce rapport.

## D. UX/UI

Écrans relus dans le code, pas dans un navigateur : office (matching, prix, bons, séjours, vols, clients), ops (bons, fiche, historique), login, checkout hôtel et vol.

Corrections :

- Libellés `aria-label` sur la recherche de bons et la recherche de prix par ville.
- Les tableaux prix et bons gardent `overflow-x-auto`.
- Message de fiche dossier aligné sur le stockage réel du secret, sans l'afficher.
- Les états vide, erreur et simulation des STEP 2 et 3 sont inchangés.

Pas de nouvelle charte. Le responsive n'a pas été mesuré à l'écran.

## E. Checkout et lint

Les 8 erreurs et 1 avertissement existaient encore au début de STEP 4, dans le checkout public du commit `385c056`.

Origine : `setState` appelé directement dans un `useEffect` (lecture de `sessionStorage`, statut Stripe, reset des avis, vidage des offres) et une fonction `formatPrice` jamais appelée.

Correction, sans `eslint-disable` :

- Hôtel et vol : lecture du stockage via `useSyncExternalStore`. Le snapshot serveur reste vide, comme l'état initial d'avant. Le choix de tarif vol reste local après le premier clic.
- Confirmations : l'échec Stripe est lu depuis l'URL pendant le rendu. L'appel `book` reste dans l'effet. Le cas « paiement introuvable » met à jour l'état dans un `setTimeout(0)`, plus dans le corps synchrone de l'effet.
- Avis hôtel : le reset suit l'`hotelId` du paquet de données, sans effet dédié. Le chargement part dans un `setTimeout(0)`.
- Résultats hôtel : sans dates ou sans hôtels, les offres affichées sont vides sans `setState`. La requête de tarifs est la même.
- `formatPrice` inutilisé : supprimé.

`npm run lint` : **code 0**. Aucune erreur restante.

Le clic paiement, Stripe et la page de confirmation n'ont pas été rejoués dans un navigateur. Le comportement visé est le même. Ce n'est pas une preuve de non-régression visuelle.

## F. Tests

| Commande | Résultat | Détail |
| --- | --- | --- |
| `npm test` | PASS | 47/47, 7 fichiers, 18:01:53, durée 2,48 s |
| `npx tsc --noEmit` | PASS | code 0 |
| ESLint fichiers STEP 4 | PASS | code 0 |
| `npm run lint` | PASS | code 0, plus aucune erreur checkout |
| `npm run build` | PASS | code 0, Next.js 16.5.1, compilation 4,2 s, TypeScript 13,9 s |

`step3.test.ts` couvre en plus : montant bureau `120` sans devise, USD qui ne devient pas EUR, valeur non numérique affichée « — ».

Les tests déjà présents couvrent toujours : permissions refusées, DRY_RUN sans `fetch`, `assertStep1Write`, journal d'audit en mémoire, devises mixtes, statuts de bon inconnus, historique isolé, erreurs fournisseur simulées par exception.

Non exécutés : navigateur, PostgreSQL réel, Nuitée live.

## G. Fichiers modifiés

| Fichier | Pourquoi |
| --- | --- |
| `src/components/booking/CheckoutClient.tsx` | Lecture du séjour sans `setState` dans l'effet. |
| `src/components/booking/FlightCheckout.tsx` | Même chose pour le tarif vol. |
| `src/components/booking/FlightOffer.tsx` | Tarif initial depuis le stockage, choix ensuite local. |
| `src/components/booking/FlightConfirmation.tsx` | Échec Stripe hors de l'effet synchrone. |
| `src/components/booking/HotelConfirmation.tsx` | Idem. |
| `src/components/booking/HotelDetail.tsx` | Avis rattachés à l'hôtel, chargement différé. |
| `src/components/booking/HotelResults.tsx` | Offres vides dérivées, plus de `setOffers({})` synchrone. |
| `src/components/booking/FlightsResults.tsx` | Suppression de `formatPrice` mort. |
| `src/lib/booking/flight-view.ts` | Snapshot stable pour le stockage vol. |
| `src/lib/booking/stay.ts` | `officeAmount` n'invente pas EUR. |
| `src/lib/booking/office.ts` | Les montants bureau utilisent `officeAmount`. |
| `src/lib/booking/step3.test.ts` | Preuve sur la devise bureau. |
| `src/app/api/ops/vouchers/route.ts` | Lecture réservée à un compte actif, page bornée. |
| `src/app/api/ops/vouchers/[id]/route.ts` | Même garde sur la fiche API. |
| `src/app/api/ops/vouchers/history/route.ts` | Même garde sur l'historique API. |
| `src/app/ops/[id]/page.tsx` | Texte exact sur le secret, sans l'afficher. |
| `src/components/booking/office/VoucherBoard.tsx` | `aria-label` des filtres. |
| `src/app/booking/office/pricing/page.tsx` | `aria-label` pays et ville. |
| `STEP4_REPORT.md` | Ce rapport. |

## H. Points non vérifiés

- Aucun test navigateur, desktop, tablette ou mobile.
- Aucune lecture live Nuitée ou LiteAPI.
- Aucun test d'intégration PostgreSQL. Docker n'est pas utilisé ici. Aucune migration appliquée.
- Le parcours Stripe (prebook, carte, retour, book) n'a pas été cliqué après la correction des effets.
- Le middleware Next.js signale une dépréciation (`middleware` → `proxy`). Non migré : ce n'est pas un défaut fonctionnel constaté.

## I. Risques restants

| Niveau | Risque |
| --- | --- |
| CRITIQUE | Aucun constaté dans le code audité. |
| ÉLEVÉ | Checkout non rejoué dans le navigateur après le déplacement des effets. |
| MOYEN | `secretKey` stocké en base et présent dans le navigateur pour le SDK. `formatMoney` public peut encore afficher EUR si la devise manque. |
| FAIBLE | Pagination des bons : une page pleine peut proposer « Suivant » sans total API. Avertissement de dépréciation du middleware. Pas de vérification responsive réelle. |

## J. Verdict

**PARTIAL**

Les anomalies ESLint confirmées sont corrigées, le lint projet est vert, et les gardes de lecture des bons sont en place. Les STEP 0 à 3 restent en sandbox simulé. La revue globale peut commencer. Le déploiement ne doit pas commencer tant que cette revue et une autorisation explicite n'ont pas eu lieu.
