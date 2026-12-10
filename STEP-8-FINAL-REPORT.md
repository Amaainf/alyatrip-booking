# STEP 8 — Rapport final

Date : 2026-12-10. Dépôt local `nuitee-docs`, branche `main` (suivi `booking/main`). Aucun commit, aucun push, aucun déploiement, aucune migration distante, aucune écriture réelle chez le fournisseur.

## A. Résumé exécutif

Avant cette étape, le back-office de l'étape 7 consultait déjà les séjours, les vols, les clients, les bons, les paiements locaux et les documents imprimables. La facture fiscale, le PDF, le rapprochement, les remboursements, les invitations et le filtre de période n'existaient pas. Une réservation confirmée et payée pouvait encore être lue comme un billet si le payload ne distinguait pas l'absence de champ billet.

Cette étape ajoute le journal fichier des documents, la génération PDF latin, le rapprochement fournisseur/local, le suivi des remboursements, les invitations sans jeton quand l'e-mail n'est pas configuré, et le verrou transactionnel du dernier administrateur. Les compteurs du tableau de bord se filtrent par date de création, devise par devise.

Résultat : les parcours locaux demandés existent et ont été exercés sur le sandbox en lecture. Les écritures fournisseur restent en simulation. Le logiciel n'est pas commercialisable.

Verdict général : PARTIEL.

Verdict commercial : PARTIELLEMENT PRÊT.

## B. Tableau des fonctionnalités

| Fonctionnalité | État initial | Travail réalisé | Tests | État final |
| --- | --- | --- | --- | --- |
| Factures | Confirmation et reçu imprimables. Facture fiscale absente. | Journal fichier. Numéro `AT-AAAA-0001` seulement si raison sociale, adresse et identifiant fiscal sont configurés. Sinon la génération est refusée et la liste des champs manquants est affichée. TVA non inventée. | Test unitaire : facture refusée sans identité légale. Navigateur : facture FR refusée, champs `AGENCY_*` listés. | PARTIAL |
| PDF | Non généré. | `pdf-lib`, police Helvetica. Confirmation, reçu, facture, bon et note de remboursement. Français et anglais. Téléchargement authentifié. | Test : en-tête `%PDF-`. Navigateur : confirmation d'un séjour, 1465 octets, `application/pdf`. Arabe refusé. | PARTIAL |
| Billets d'avion | Réservation confirmée parfois présentée sans preuve d'émission. | Si aucun champ billet n'est dans le payload : « Émission du billet non vérifiable avec les données disponibles. » Aucun numéro inventé. Aucune émission déclenchée. | Les 9 vols sandbox affichaient cette phrase. | PARTIAL |
| Paiements | Table `Payment` vide. Pas de rapprochement. | Liste locale inchangée. Rapprochement de chaque dossier fournisseur. Statut inconnu reste `unknown`. Confirmation n'implique pas un paiement réussi. | Navigateur : 0 paiement local, chaque dossier « paiement local absent ». Statuts `succeeded`, `pending`, `failed`, `refunded`, `unknown` observés. | PARTIAL |
| Remboursements | Statuts fournisseur partiels. | Liste séparée. Annulation sans mot refund : non confirmé. `refunded` : confirmé par le statut, montant non renvoyé. Échec de paiement : pas un remboursement. Aucun remboursement lancé. | Navigateur. PDF de remboursement refusé sur un dossier annulé dont le paiement reste `succeeded`. | PARTIAL |
| Utilisateurs | Liste et création. Dernier admin vérifié hors transaction. | Invitation. Jeton hashé seulement si `SMTP_HOST` est défini. Sans SMTP : `email_not_configured`, aucun jeton créé ni affiché. Modification de rôle dans `pg_advisory_xact_lock` puis recomptage. | Tests : hash, expiration, réutilisation, absence de jeton. Navigateur : message sans jeton, ligne visible après rechargement. Le verrou Postgres n'a pas été exécuté. | PARTIAL |
| Annulations | Boutons existants, non cliqués. | Hôtel et vol restent séparés. Devis vol lu. Bouton hôtel masqué si le statut n'est pas `CONFIRMED`. Libellé vol sans numéro : « Annuler la réservation ». Aucun clic d'annulation. | Lecture navigateur d'un séjour non confirmé : annulation non proposée. Écriture non testée. | PARTIAL |
| Amendements | Nom du titulaire hôtel seulement. | Le formulaire existant est conservé. Dates, occupants, chambre et passager aérien ne sont pas branchés. Le texte le dit. | Bouton vu. Non soumis. | PARTIAL |
| Analytique | Compteurs locaux. POST analytics simulé par DRY_RUN. | Filtres aujourd'hui, 7 jours, 30 jours, mois, année, période libre. Date de création seulement. Vols sans date exclus et comptés à part. Devises séparées. | Navigateur, période du jour : 0 séjour, 9 vols sans date, aucun montant. Le POST fournisseur reste simulé. | PARTIAL |
| Responsive | Coque vérifiée à l'étape 7. Table vol débordante. | Cartes vol sous `md`. Mesures sans débordement : 1440, 1366, 1024, 768, 390, 360 sur les pages ouvertes. Menu 360 avec Fermer. | Captures. Toutes les pages métier n'ont pas été ouvertes à chaque taille. | PARTIAL |

## C. Fichiers principaux

Créés :

- `src/lib/booking/doc-store.ts` — journal fichier, numéro de facture, idempotence par type et dossier.
- `src/lib/booking/pdf-doc.ts` — PDF latin.
- `src/lib/booking/money-state.ts` — statut de paiement et lecture de remboursement.
- `src/lib/auth/invites.ts` — invitation, hash, expiration, usage unique.
- `src/lib/booking/step8.test.ts` — règles commerciales.
- `src/app/api/office/documents/route.ts` et `src/app/api/office/documents/[id]/pdf/route.ts`.
- `src/app/api/ops/users/invites/route.ts`, `src/app/api/ops/users/invites/[id]/route.ts`, `src/app/api/auth/invite/route.ts`.
- `src/app/booking/office/refunds/page.tsx`.
- `src/components/booking/office/IssueDocument.tsx`, `src/components/booking/office/InviteForm.tsx`.

Modifiés : `office.ts` (preuve billet), `tickets.ts`, `dashboard.ts`, `documents.ts`, `users.ts`, `middleware.ts`, page d'accueil du bureau, paiements, factures, vols, séjour, utilisateurs, bons, cadre de navigation. `pdf-lib` ajouté aux dépendances.

## D. Base de données

Aucun modèle Prisma ajouté. Aucune migration créée. Aucune migration exécutée.

Les documents et les invitations sont des fichiers sous `storage/office`, déjà ignoré par Git. Le compteur de facture est un fichier. Deux émissions simultanées peuvent prendre le même numéro.

Le verrou du dernier administrateur utilise Postgres (`pg_advisory_xact_lock`). Une base `file:` ne prend pas ce verrou. La base locale configurée n'est pas un fichier SQLite. Le verrou n'a pas été joué sur cette base pendant l'étape.

## E. Tests

- Unitaires ciblés : `office-core.test.ts` 9 tests, `step8.test.ts` 7 tests. 16 réussites. La suite complète n'a pas été relancée.
- ESLint sur les fichiers de l'étape : aucune erreur.
- TypeScript projet entier : non relancé. Le validateur `.next/types` pointe encore d'anciens chemins de pages publiques déplacées à l'étape 7. Le serveur `next dev` occupe `.next`.
- Build de production : non lancé, pour la même raison.
- Playwright : pas de dépendance. Vérification dans le navigateur de l'IDE.
- Intégration du verrou admin et de l'acceptation d'invitation avec création de compte : non exécutées.

## F. Sécurité

- Les routes documents exigent `office.read`. Le middleware couvre `/api/office`.
- Les invitations exigent `users.manage`. L'acceptation est publique, mais aucun jeton n'existe tant que `SMTP_HOST` est absent.
- Le rôle accepté vient de l'invitation, pas du corps de la requête.
- `commitUserChange` refuse l'auto-promotion et le dernier administrateur actif dans la transaction. Ce chemin n'a pas été appelé.
- DRY_RUN reste actif. L'écran affiche `SANDBOX · simulation`. Aucune annulation, aucun amendement, aucun paiement et aucun remboursement n'a été soumis.
- Le PDF et les journaux ne reçoivent pas de secret PaymentIntent. Le jeton d'invitation n'est pas renvoyé au navigateur.
- Les captures copiées masquent les lignes `data-pii`.

## G. Blocages externes

- Facture conforme : renseigner `AGENCY_LEGAL_NAME`, `AGENCY_ADDRESS`, `AGENCY_TAX_ID`. Aucun taux de TVA n'est fourni par les réservations lues.
- PDF arabe : police RTL à embarquer. Helvetica ne couvre pas l'arabe. Le PDF est refusé plutôt que remplacé par des points d'interrogation.
- E-mail d'invitation : `SMTP_HOST` absent. Aucun envoi.
- Billet : les 9 dossiers lus n'exposent pas de champ billet. L'émission n'a pas d'appel branché et ne doit pas être lancée en DRY_RUN.
- Paiement : la table locale est vide. Le statut texte fournisseur n'est pas un identifiant de paiement. Pas d'API de règlement branchée.
- Remboursement : le montant remboursé n'est pas dans les dossiers lus. Aucune API d'exécution n'a été appelée.
- Analytique fournisseur : `POST /analytics/hotels` reste simulé tant que DRY_RUN est actif.
- Amendement de dates, d'occupants, de chambre et de passager aérien : endpoints non branchés volontairement.
- Annulation réelle : non testée.

## H. Captures

Dossier : `artifacts/step-8-final-validation/`.

- `dashboard-1440.png` — tableau de bord, devises séparées.
- `flights-390.png` — cartes, phrase d'émission non vérifiable.
- `payments-1366.png` — rapprochement, paiement local absent.
- `users-1024.png` — invitation sans jeton.
- `refunds-768.png` — annulation distincte d'un remboursement indiqué par le fournisseur.

Pages ouvertes en plus, sans capture pour ne pas figer de données personnelles : liste des séjours à 360 px avec menu, documents à 768 px (référence `DOC-` visible), fiche séjour avec boutons PDF.

Tailles mesurées sans débordement horizontal : 1440, 1366, 1024, 768, 390, 360. Pages non recontrôlées à toutes ces tailles : matching, prix, fidélité, scoring, réglages, journal, clients, bons.

## I. État Git

Branche `main`, suivi `booking/main`. Modifications locales nombreuses, héritées des étapes précédentes et de celle-ci. Fichiers non suivis présents, dont ce rapport et `artifacts/`. Aucun commit. Aucun push.

## J. Verdict commercial

PARTIELLEMENT PRÊT.

Le bureau sert à consulter le sandbox, rapprocher les statuts et produire une confirmation PDF. Il ne sert pas encore à facturer, encaisser, rembourser, émettre un billet ou inviter un agent par e-mail. DRY_RUN reste obligatoire.
