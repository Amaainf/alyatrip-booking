# Back-office AlyaTrip — rapport d'implémentation

Date : 10 décembre 2026. Dépôt local uniquement. Aucun commit, aucun push, aucun déploiement, aucune écriture fournisseur, aucun paiement.

## A. Résumé exécutif

Avant : `/booking/office` héritait du header et du footer publics. L'accueil était une grille de liens. L'analytique appelait `POST /analytics/hotels` puis cherchait une liste plate, donc l'écran restait vide alors que 37 séjours existaient. Il n'y avait pas de tableau de bord chiffré, pas de documents, pas de paiements, pas d'utilisateurs.

Après : le bureau a sa propre coque (sidebar, header, fil d'Ariane, environnement, menu mobile). Le tableau de bord lit les listes fournisseur et la base locale. Les séjours, vols, clients, documents, bons, paiements, utilisateurs et réglages ont un parcours. La fidélité et le scoring affichent leur indisponibilité réelle.

Verdict : **PARTIAL**. Le bureau est exploitable pour consulter et préparer les dossiers. La facture fiscale, le PDF, le billet électronique et le rapport analytique fournisseur restent bloqués par des données ou un contrat absents.

## B. Modules

### Coque

Conservé : auth `requirePageUser`, bannière d'environnement devenue un indicateur dans le header, liens matching, prix, journal.

Ajouté : `src/app/booking/(public)/layout.tsx` garde le header public. `src/app/booking/layout.tsx` ne l'impose plus. `OfficeFrame` sert le bureau.

Vérifié dans le navigateur : `/booking` a encore son header public. `/booking/office` ne l'a plus.

### Tableau de bord

`src/app/booking/office/page.tsx`, `src/lib/booking/dashboard.ts`.

Session ADMIN du 10 décembre, sandbox, simulation active :

- 37 séjours, source `GET /bookings/`. 24 confirmés, 2 en attente, 11 annulés.
- 9 vols, source `GET /flights/bookings`. 2 confirmés.
- 26 clients, regroupés par e-mail.
- CA hôtelier 13796.65 EUR et 1291.03 USD, non additionnés.
- CA aérien 196.95 EUR et 4581.32 USD.
- 3 dossiers au statut fournisseur remboursé. `Payment.refundAmount` local : aucun.
- Paiements fournisseur : 27 réussis, 7 en attente, 12 sans statut exploitable. Table `Payment` locale : 0 ligne.

### Séjours

Liste filtrable (référence, hôtel, destination, statut, dates), tri, pagination, nuits, cartes sous 768 px. Fiche existante conservée, avec liens document et client. Annulation et amendement restent sur `runAction`.

### Vols

Liste inchangée dans son appel fournisseur. Colonne billet ajoutée. Fiche : phase explicite. Exemple vérifié : dossier confirmé et payé, libellé « Paiement effectué. Billet non émis », aucun numéro. Le bouton dit « Annuler la réservation » tant qu'aucun numéro n'est renvoyé.

### Clients

Recherche, téléphone s'il est renvoyé, dernier départ, fiche déjà en place.

### Documents

`/booking/office/invoices` et fiches séjour / vol. Voir section C.

### Bons

Le module principal est `/booking/office/vouchers`. `/ops/vouchers`, la fiche et l'historique redirigent vers lui. Création et statut restent le flux ADMIN + `runAction` + simulation. Une simulation n'est pas présentée comme un bon créé.

### Paiements

`/booking/office/payments` lit `Payment` sans `paymentIntentId` ni `billingInfo`. Vérifié : 0 ligne, message explicite. Aucun encaissement.

### Analytique

Le parseur accepte une liste imbriquée. La réponse réelle de cette session est l'enveloppe de simulation `{ dryRun, simulated, ... }` : `POST /analytics/hotels` ne part pas tant que `NUITEE_DRY_RUN` n'est pas `false`. L'écran le dit. Le décompte local des 37 séjours, par hôtel et par devise, s'affiche à part et est étiqueté comme tel.

### Fidélité

`GET /loyalties` répond que le programme n'est pas sur ce contrat. L'écran le dit. Le formulaire d'écriture est masqué. Aucun solde inventé.

### Scoring

Message vérifié : cache client isolé requis, pas d'en-tête `X-Customer-Cache` inventé. Consultation des partenaires, correspondances et jobs inchangée.

### Utilisateurs

`/booking/office/users` n'est plus une 404. Liste du compte démo ADMIN, création et changement de rôle réservés à `users.manage`. Le dernier administrateur actif et l'auto-modification sont refusés dans `assertUserChange`. Pas d'invitation : le modèle n'en a pas.

### Réglages

Présence des clés sans leur valeur. Identité légale absente. Lien vers l'offre fournisseur existante.

## C. Factures et documents

Vérifié sur un séjour confirmé payé : titre « Confirmation de réservation », reçu de paiement séparé, bouton Imprimer. Facture refusée. Champs manquants : `AGENCY_LEGAL_NAME`, `AGENCY_ADDRESS`, `AGENCY_TAX_ID`. Même si ces trois variables sont remplies, le document porte la mention qu'aucun registre de numérotation n'est branché. Pas de PDF : aucune bibliothèque PDF n'est installée. Pas de voucher ni de billet fabriqué dans ce module.

## D. Billetterie

Disponible sur les dossiers lus : statut, paiement, PNR, trajet, base, taxes, total, devis d'annulation. Non disponible sur l'exemple confirmé : numéro de billet, date d'émission, statut de billet, fichier téléchargeable. La liste des passagers de cet exemple est vide côté `loadFlightPassengers` alors que le nom du titulaire est présent sur la fiche. Aucun numéro n'a été généré.

## E. Paiements et vouchers

Intégré en lecture : listes fournisseur, statuts, montants, devises. Intégré en écriture déjà existante et conservée : annulation séjour, annulation vol, création et statut de bon, le tout via `runAction`. En simulation, ces écritures ne partent pas. Aucun paiement Stripe, aucun remboursement et aucune annulation réelle lancés pendant cette mission. La table locale `Payment` consultée est vide.

## F. Utilisateurs et permissions

Rôles inchangés : AGENT (`office.read`), SUPERVISOR (lecture, annulation, amendement, création, audit), ADMIN (tout, dont `users.manage`, `voucher.write`, `match.write`). Les API `/api/ops/users` vérifient `users.manage` avant toute écriture et journalisent dans `AuditLog` avant l'écriture. Test unitaire : dernier admin et auto-modification refusés. Le masquage du lien Utilisateurs pour un non-admin n'est pas la protection : la page et l'API refusent aussi.

## G. Responsive

Mesuré dans le navigateur, session déjà connectée :

- 1440 × 900 : sidebar fixe, menu hamburger masqué. Capture `artifacts/master-backoffice/dashboard-1440.png`.
- 1366 × 768 : sidebar `display: flex`, bouton Menu `display: none`, pas de défilement horizontal (`scrollWidth` 1356).
- 768 × 1024 : bouton Menu visible, `scrollWidth` 768.
- 390 × 844 : `scrollWidth` 390. Menu ouvert : liste verticale des modules, pas une grille de mots. Capture `artifacts/master-backoffice/office-390-menu.png`.

Les listes de séjours passent en cartes sous `md`. Les captures de listes nominatives n'ont pas été enregistrées.

## H. Sécurité

Conservé : session httpOnly, `sameSite: lax`, permissions serveur, `runAction`, dry-run, Zod sur la création d'utilisateur, secrets absents des réglages, PaymentIntent non relu. Résiduel : le contrôle « dernier admin » n'est pas verrouillé en transaction ; deux admins simultanés pourraient se rétrograder. Pas de nouveau jeton CSRF : le cookie `lax` existant couvre les POST du bureau comme le reste de l'app. Les noms de clients restent visibles pour un agent connecté, ce qui est le travail du bureau ; ils ne sont pas dans les captures.

## I. Tests

- `npx vitest run src/lib/booking/office-core.test.ts` : 9 tests, OK. Couvre le parseur analytique, les devises séparées, la phase billet, le refus de facture sans identité légale, le dernier admin, les messages fidélité et scoring, le filtre séjours.
- `npx vitest run` sur `matching.test.ts` et `runAction.test.ts`, plus tôt dans la session : 19 tests, OK.
- `npx eslint` sur les fichiers du bureau touchés : OK après correction de deux réassignations.
- `npx tsc --noEmit` : échec hors de ce chantier. `.next/types/validator.ts` pointe encore vers les anciennes routes `src/app/booking/*/page.js` déplacées dans `(public)`. `WorldPartnersGlobe.tsx` a un `datum` implicite `any`, fichier non modifié ici.
- `npm run build` non lancé : le serveur `next dev` du dépôt occupe déjà `.next`.
- Playwright n'est pas une dépendance. Les parcours ont été ouverts dans le navigateur de l'IDE, compte ADMIN déjà en session. Aucune carte, aucune écriture fournisseur.

## J. Captures

`artifacts/master-backoffice/dashboard-1440.png`
`artifacts/master-backoffice/settings-1440.png`
`artifacts/master-backoffice/office-390-menu.png`

L'e-mail du compte affiché dans le header a été remplacé par « masqué » avant capture. Les pages qui listent des voyageurs n'ont pas été capturées.

## K. Bloqué

| Fonctionnalité | Cause | Dépendance | Manque | Suite |
|---|---|---|---|---|
| Rapport `POST /analytics/hotels` | La simulation intercepte tous les POST | `NUITEE_DRY_RUN` | Autoriser ce POST de lecture, ou couper la simulation en connaissance de cause | Décompte local déjà affiché |
| Facture fiscale | Pas de raison sociale, d'adresse, d'identifiant fiscal, ni de registre de numéros | Variables `AGENCY_*` et une table de séquence | Décision juridique et migration locale vérifiée | Confirmation et reçu imprimables |
| PDF | Aucune librairie PDF | Décision de dépendance | Librairie compatible Next | Impression navigateur |
| Numéro de billet et fichier | Le dossier confirmé consulté n'en renvoie pas | Réponse `GET /flights/bookings/{id}` | Un dossier réellement émis | L'écran refuse de l'inventer |
| Fidélité | Contrat : programme introuvable | `GET /loyalties` | Produit activé chez Nuitée | État indisponible |
| Scoring | Cache client isolé exigé | En-tête dont la valeur n'est pas connue | Valeur autorisée | Pas d'en-tête inventé |
| Invitation utilisateur | Aucun jeton ni durée dans le modèle | Schéma `AdminUser` | Règle métier | Création directe par un ADMIN |
| Montants de remboursement | `Payment.refundAmount` vide | Écriture locale au moment d'une annulation réelle | Hors mission | Le statut fournisseur « remboursé » est compté à part |
| Build de production | Serveur de dev en cours | `.next` | Fenêtre sans `next dev` | À lancer à part |

## L. Verdict

**PARTIAL.** Consultation des séjours, vols, clients, documents de confirmation, bons, paiements locaux, utilisateurs et réglages : utilisable dans le bureau, sur données fournisseur et base locale, en sandbox simulé. Facture fiscale, PDF, billet électronique, analytique fournisseur, fidélité et scoring d'écriture : bloqués pour les raisons ci-dessus, et signalés dans l'interface.
