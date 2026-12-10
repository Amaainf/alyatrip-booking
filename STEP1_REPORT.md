# STEP 1 — Back-office opérationnel

Date : 9 décembre 2026. Dépôt local `booking.alyatrip.com`. Aucun commit, push, déploiement, ni écriture réelle Nuitée.

Dernière passe de finalisation le même jour, après le premier constat PARTIEL.

## A. Résumé

STEP 1 reste **partiellement terminé**.

La passe locale a corrigé trois anomalies vérifiables :

- une simulation pouvait être enregistrée comme séjour ou billet confirmé ;
- la fiche client pouvait mélanger deux personnes ;
- l'historique d'un bon pouvait retenir un autre identifiant par simple sous-chaîne.

Ce qui dépend encore de Nuitée ou d'une base réelle n'a pas été transformé en succès. La pagination hôtel n'est pas native. Supply et la fidélité ne sont pas persistés chez le fournisseur. Le navigateur n'a pas été parcouru.

## B. Dix fonctionnalités

Permissions serveur : agent = `office.read` seulement. Superviseur = lecture, annulation, amend, création. Admin = tout cela, plus vouchers, fidélité, supply, utilisateurs. Chaque rôle est relu en base dans `runAction`.

### 1. Annulation hôtel — PASS

Fonctionne : confirmation (hôtel, client, dates, montant, statut, pénalité), « Pénalité inconnue » si aucune fenêtre, verrou anti-double clic, message de simulation, rechargement sans marquer le séjour annulé. `booking.cancel`. `assertStep1Write` avant `PUT /bookings/{id}`.

Dépend de Nuitée : le statut réel ne change pas tant que la simulation est active.

### 2. Annulation vol — PASS

Fonctionne : case à cocher, `confirm: "yes"`, passagers, devis, message de simulation. `booking.cancel`. Pas de redirection.

Dépend de Nuitée : `POST /flights/bookings/{id}/cancellations` n'est pas envoyé.

Indisponible : aucun endpoint vérifié pour renommer un passager. Le texte l'indique. Pas de bouton.

### 3. Détail voucher — PASS

Fonctionne : page `/ops/vouchers/[id]`, champs présents seulement, état vide, erreur API, chargement. L'historique ne garde une ligne que si son identifiant est exactement celui du bon (`v1` ne prend pas `v10`).

Dépend de Nuitée : `GET /vouchers/{id}` et `GET /vouchers/history` n'ont pas été appelés pendant les tests.

### 4. Modification du nom — PARTIAL

Fonctionne : formulaire titulaire hôtel, validation, confirmation, `stay.amend`, permission `booking.amend`, ancien état masqué dans l'audit, réponse marquée simulation.

Dépend de Nuitée : `PUT /bookings/{id}/amend` n'est pas envoyé, donc aucun nouveau nom n'est confirmé.

Indisponible : passager de vol. Aucune API fictive.

### 5. Recherche vol — PASS

Fonctionne : `airlinePnr` et `lastName` validés ensemble et envoyés à `GET /flights/bookings`. Un seul champ n'appelle pas l'API. Zéro résultat et erreur ont un message. L'e-mail n'est pas dans le tableau. Chargement affiché.

Dépend de Nuitée : le test mocke l'appel. La réponse réelle n'a pas été lue.

### 6. Détail client — PARTIAL

Fonctionne : lien depuis la liste, filtre `clientMatches`. Une clé e-mail ne retourne que cet e-mail. Une clé nom ne retourne qu'une ligne sans e-mail. Compteurs = nombre de lignes. Historique local filtré par référence. Chargement affiché. Session exigée par le layout.

Dépend des données fournisseur : pas d'identifiant fidélité ni de voucher sur les réservations, donc aucun point ni bon. Le test unitaire couvre le filtre, pas le rendu navigateur.

### 7. Pagination hôtel — PARTIAL

Fonctionne : page, 10/20/50, précédent/suivant, total, recherche `q` conservée, page hors limite vide. Seule la page est rendue. L'écran dit que ce n'est pas natif. `native === false` est testé.

Dépend de Nuitée : `GET /bookings/` n'a pas de paramètre de page. Le serveur télécharge la liste filtrée puis la découpe. Ce n'est pas une pagination Nuitée.

### 8. Fidélité — PARTIAL

Fonctionne : statut et taux affichés seulement s'ils sont dans `GET /loyalties`. Points affichés seulement si la réponse contient un champ de points ou de solde. E-mails de la liste masqués (`a***@domaine`). Écriture `PUT /loyalties` via `runAction`, permission `loyalty.write` (admin). Le succès dit que Nuitée n'a pas confirmé.

Dépend de Nuitée : la lecture réelle n'a pas été faite. L'écriture est simulée. Ce n'est pas une sauvegarde.

### 9. Supply — PARTIAL

Fonctionne : lecture de `advancedAccessibility`. Valeur absente laissée absente, pas convertie en « non ». Enregistrement du seul champ autorisé via `runAction`, `supply.write` (admin). Message de simulation, pas un état React.

Dépend de Nuitée : `PUT /supply-customization` n'est pas envoyé. Rien n'est persisté.

### 10. Matching — PARTIAL

Fonctionne : un `jobId` UUID déclenche un seul `GET .../status`. Le statut affiché est celui reçu (`processing` reste `processing`). Identifiant invalide : pas d'appel. Pas de polling. Chargement de la section.

Dépend de Nuitée : aucun job réel interrogé. Pas d'endpoint de liste d'historique. L'écran le dit.

## C. Sécurité

- Aucune Server Action (`"use server"` introuvable). Les écritures sont des routes `POST`/`PUT`.
- Écritures back-office via `runAction` : annulation séjour et vol, amend, fidélité, supply, création et statut voucher, et maintenant pré-réservation et confirmation hôtel/vol sous `/api/ops`. Permission de création : `booking.create` (superviseur et admin). L'agent est refusé.
- `assertStep1Write` refuse l'exécution hors sandbox ou si `NUITEE_DRY_RUN` n'est pas actif. Ces routes ne renvoient plus `BOOKED`.
- Checkout public (`/api/checkout/*`, `/api/flights/checkout/*`) : ce n'est pas une action d'agent, donc pas `runAction`. `nuiteeFetch` bloque quand même le POST réel. Si le corps est le marqueur de simulation, la route répond `SIMULATED` et n'écrit plus `CONFIRMED` ni `PREBOOKED` en base. L'écran de confirmation affiche la simulation, pas « séjour confirmé » ni « billet confirmé ».
- `isNuiteeDryRun()` est vrai tant que `NUITEE_DRY_RUN` n'est pas exactement `false`. Un paramètre navigateur ne le change pas. Tout POST/PUT/PATCH/DELETE passant par `nuiteeFetch` est court-circuité, y compris les recherches publiques qui utilisent POST. Elles reçoivent alors le corps simulé, pas un résultat fournisseur.
- Historique voucher : égalité stricte d'identifiant.
- Fiche client : pas de mélange d'e-mails.
- Liste fidélité : e-mail masqué. L'audit masque e-mail et téléphone via `maskSnapshot`.
- La fiche client autorisée affiche encore l'e-mail de cette personne, et l'URL de la fiche contient la clé. C'est l'accès du personnel déjà connecté, pas une liste d'autres clients.

## D. Base de données

- Schéma Prisma : non modifié.
- Migration créée : aucune.
- Migration exécutée : aucune.
- Aucune écriture Nuitée. Les routes de checkout ne créent plus une réservation locale `CONFIRMED` à partir d'une simulation.

## E. Tests

| Commande | Résultat |
| --- | --- |
| `npm test` | PASS. 5 fichiers, 27 tests. 9 décembre 2026, 17:33. |
| `npx tsc --noEmit` | PASS. Code de sortie 0. |
| `npx eslint` sur `src/lib/booking`, `src/app/booking/office`, `src/app/ops/vouchers`, `src/app/api/ops`, `src/app/api/checkout`, `src/app/api/flights/checkout`, hooks et permissions | PASS. Code de sortie 0. |
| `npm run lint` | ÉCHEC inchangé. 8 erreurs `react-hooks/set-state-in-effect` et 1 avertissement `formatPrice` inutilisé, tous dans `src/components/booking/`. |
| `npm run build` | PASS. `prisma generate` puis Next.js 16.5.1. Avertissement préexistant : middleware vers proxy. |

`git blame` sur les `setState` signalés dans `HotelConfirmation.tsx` et `FlightConfirmation.tsx` pointe le commit `385c056` (`feat: add the live backoffice and Payment SDK checkout`), antérieur à cette passe. Les autres fichiers du même échec (`CheckoutClient`, `FlightCheckout`, `FlightOffer`, `HotelDetail`, `HotelResults`, `FlightsResults`) sont ce commit. Ils n'ont pas été réécrits. La règle ESLint n'a pas été contournée.

Pas de suite d'intégration Postgres ni d'appel Nuitée. Ils ne sont pas marqués PASS. Le navigateur n'a pas été parcouru.

## F. Limites

- Pagination hôtel : découpe serveur après `GET /bookings/`, qui n'a pas de page.
- Nom de passager aérien : pas d'endpoint. Pas de bouton.
- Fiche client : pas de points ni de bons sans identifiant fournisseur.
- Fidélité et Supply : simulation uniquement. Pas une sauvegarde.
- Matching : statut d'un job à la demande. Pas d'historique.
- Annulations et amend : simulés. Le statut fournisseur ne change pas.
- Les POST de recherche publique passent aussi par le court-circuit DRY_RUN, parce que la méthode est POST. Ce n'est pas une confirmation de réservation.
- ESLint global reste rouge sur le checkout public, pour la raison ci-dessus.
- Une sauvegarde réelle exigerait `NUITEE_DRY_RUN=false` en sandbox. Ce step l'interdit.

## G. Checklist

| Exigence | État | Preuve |
| --- | --- | --- |
| Annulation hôtel : confirmation | OUI | `ActionButton` avant `POST`. |
| Pénalité inconnue | OUI | `penaltyText([])` dans `step1.test.ts`. |
| Annulation vol : case et confirmation | OUI | `requireCheckbox`, zod `"yes"`, `flightConfirmAccepted`. |
| Double clic | OUI | `useAction` si `pending` ; verrou dans `runAction.test.ts`. |
| Permissions | OUI | `hasPermission` : agent sans create/amend/loyalty/supply ; superviseur avec create ; admin avec loyalty et supply. |
| Voucher isolé | OUI | `voucherHistoryFor` : `v1` ne retient pas `v10` ni `other`. Appel HTTP réel : NON VÉRIFIÉ. |
| Nom passager | OUI | Hôtel : route amend. Vol : texte d'indisponibilité. |
| Recherche vol | OUI | `flight-search.test.ts`. |
| Fiche client isolée | OUI pour le filtre | `clientMatches` dans `step1.test.ts`. Rendu navigateur : NON VÉRIFIÉ. |
| Pagination non native | OUI | `pageSlice`, `native === false`. |
| Fidélité sans faux point | OUI | `pointsFields({})` vide. Écriture non persistée. |
| Supply persisté | NON | Simulation. `assertStep1Write`. |
| Matching conforme au champ reçu | OUI | `matchStatus({ status: "processing" })`. Job réel : NON VÉRIFIÉ. |
| AuditLog | OUI pour le moteur | Les écritures office appellent `runAction`. Pas d'insert observé en base. |
| DRY_RUN | OUI | `dry-run.test.ts` ; `isSimulatedNuiteeBody` ; checkout ne passe plus une simulation en `CONFIRMED`. |
| Erreurs API | OUI pour le moteur | `runAction.test.ts`. Pas d'erreur réelle Nuitée reçue. |
| Tests unitaires | OUI | 27/27. |
| Tests d'intégration | NON VÉRIFIÉ | Pas de Postgres, pas d'appel Nuitée. |
| TypeScript | OUI | `tsc --noEmit` code 0. |
| ESLint projet entier | NON | 8 erreurs et 1 avertissement préexistants, commit `385c056`. |
| ESLint des fichiers de ce step | OUI | Commande ciblée, code 0. |
| Build | OUI | `npm run build` code 0. |
| Navigateur | NON VÉRIFIÉ | Pas de session parcourue. |

## H. Conclusion

**PARTIELLEMENT TERMINÉ**

Les dix fonctions sont en place dans la limite du sandbox simulé. Les anomalies locales trouvées à la relecture sont corrigées et couvertes par les 27 tests. Les fonctions partielles le restent parce que Nuitée ne confirme pas l'écriture, ne pagine pas les séjours, et ne fournit pas d'identifiant client ni d'historique de jobs. STEP 2 n'a pas été commencé.
