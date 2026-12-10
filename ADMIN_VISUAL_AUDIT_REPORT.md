# Audit visuel et fonctionnel du back-office

Date : 10 décembre 2026. Branche `main`. Serveur local déjà en écoute sur le port 3000. Base locale Prisma Postgres en écoute. Compte ADMIN de démonstration utilisé par le formulaire de connexion. Aucun mot de passe dans ce rapport.

Lecture seule. Aucun bouton d'annulation, de modification, de création de bon ou de paiement n'a été actionné. `NUITEE_DRY_RUN` n'a pas été coupé. Aucune migration, aucun commit.

Playwright n'est pas une dépendance du dépôt. Il n'a pas été installé, pour ne pas modifier le projet. La visite a été faite dans le navigateur Chromium intégré, aux tailles demandées.

Verdict : **FAIL**. Les listes Nuitée s'affichent, mais le bureau n'est pas un logiciel d'exploitation séparé, et plusieurs modules promis par le menu échouent à l'écran.

## A. Résumé exécutif

Le compte ADMIN entre. Le bandeau indique SANDBOX et simulation active.

Le bureau est dessiné à l'intérieur du site public. Header anglais, téléphone et e-mail fictifs, bouton « Book your stay », pied de page marketing. Le menu bureau est une liste de mots, sans icône et sans page active. L'accueil répète ces liens. Il n'y a pas de cartes de chiffres.

Les séjours, les vols, les clients dérivés et les partenaires se chargent. La pagination des séjours et des partenaires répond. Une fiche séjour et une fiche vol s'ouvrent. Les boutons d'écriture y sont visibles et n'ont pas été utilisés.

L'analytique reste vide malgré 37 séjours. La fidélité affiche `loyalty not found`. Le scoring affiche une erreur fournisseur sur un en-tête absent. Il n'existe pas de page utilisateurs ni de page rôles : l'URL essayée renvoie une 404 de documentation, en anglais, hors du bureau.

## B. Pages réellement ouvertes

| URL | Résultat | Visible | Vérifié |
| --- | --- | --- | --- |
| `/booking/office` | 200 | Titre « Backoffice », 9 cartes, menu | Navigation. Pas de statistiques. |
| `/booking/office/stays` | 200 | 37 réservations, page 1/2 puis 2/2 | Pagination. Recherche `__audit_aucun__` : 0 ligne. |
| `/booking/office/stays/{id}` | 200 | Fiche, verdict « Payé et confirmé », politique, boutons Annuler et Modifier le titulaire | Ouverture seule. Boutons non cliqués. |
| `/booking/office/flights` | 200 | 9 lignes, filtres PNR et nom, pas de pagination | Affichage. Recherche non soumise. |
| `/booking/office/flights/{id}` | 200 | Verdict « Payé et confirmé », devis d'annulation lu par GET, bouton Annuler le billet, « Aucun passager renvoyé » | Bouton non cliqué. |
| `/booking/office/clients` | 200 | 26 clients, colonnes Nom, E-mail, Séjours, Vols | Pas de filtre ni de pagination. Absent du menu. |
| `/booking/office/clients/{email}` | 200 | Séjours liés, vols « Aucune donnée », historique local vide, texte qui dit qu'aucun bon ni point n'est rattaché | Ouverture seule. |
| `/booking/office/map/analytics` | 200 | Dates 2026, « Aucun résultat », pas de message d'erreur | Formulaire non resoumis. |
| `/booking/office/map/loyalty` | 200 | 0 client, `loyalty not found`, bouton « Modifier le programme » | Bouton non cliqué. |
| `/booking/office/map/catalog` | 200 | Liste de pays, boutons Pays et Devises | Affichage. Coupure à 80 lignes dans le code, sans compteur. |
| `/booking/office/matching` | 200 | 164 partenaires, page 1/9 puis page 2 après clic | Filtre non soumis. Colonne Statut vide. |
| `/booking/office/matching/matches` | 200 | « Indiquez un hôtel… » | Non soumis. |
| `/booking/office/matching/scoring` | 200 | Erreur cache client | Pas de formulaire de poids. |
| `/booking/office/matching/jobs` | 200 | Champ d'identifiant, « Aucun job consulté » | Non soumis. |
| `/booking/office/pricing` | 200 | Formulaire ville, « Indiquez un pays et une ville. » | Non soumis. |
| `/booking/office/pricing/hotels` | 200 | « Indiquez au moins un identifiant. » | Non soumis. |
| `/booking/office/pricing/public` | 200 | « Hôtel, dates et adultes sont requis. » La devise, si envoyée, doit être USD. | Non soumis. |
| `/booking/office/vouchers` | 200 | « Aucun bon », création marquée inactive, bouton Récapitulatif | Bouton non cliqué. |
| `/ops/vouchers` | 200 | Même écran Bons, sans le site public | Même limite. |
| `/ops/vouchers/history` | 200 | « Aucun usage. » | Lecture. |
| `/booking/office/map/supply` | 200 | Tableau `advancedAccessibility` = non, phrase « non renvoyée », bouton Modifier | Bouton non cliqué. |
| `/ops` | 200 | Filtres, tableau sans ligne | Base locale vide. |
| `/ops/audit` | 200 | « 0 ligne », filtres, page 1/1 | Lecture. |
| `/booking/office/users` | 404 | Page anglaise « This page does not exist », lien vers la référence API | Aucune gestion d'utilisateurs ni de rôles dans les routes. |

Les noms, e-mails et références de clients ne sont pas recopiés ici.

## C. Design et UX

Ce qui tient : fond sable, cartes blanches, bordures fines, texte lisible, boutons noirs, tableaux alignés, états vides explicites sur les bons, les prix et les correspondances.

Ce qui empêche un logiciel commercialisable :

- Deux produits dans le même écran. Le code de `booking/layout.tsx` enveloppe `booking/office`. Le header public est fixe : `+1 (234) 567 89 00`, `ISLADEMARE@EMAIL.COM`, menu anglais.
- Le titre d'onglet devient `AlyaTrip — hotels & flights · AlyaTrip`.
- Le menu bureau n'a pas d'état actif, pas d'icône, et oublie Clients.
- L'accueil n'est pas un tableau de bord.
- Les aides affichent les chemins HTTP (`GET /vouchers`, `GET /prices/city`).
- Les erreurs fournisseur restent en anglais.
- Réglages se contredit : le tableau montre `non`, la phrase dit « non renvoyée ». Le parseur n'accepte qu'un booléen, le tableau affiche la valeur brute.
- `/ops` n'a pas la coquille publique. Le bureau et l'OPS ne se ressemblent pas.
- Une URL inconnue sort du bureau et montre une 404 de documentation.
- Le bouton de développement Next.js recouvre le contenu en local.

## D. Responsive

| Taille | Mesure | Résultat |
| --- | --- | --- |
| 1440 × 900 | Pages métier ouvertes | Menu à gauche, contenu à droite, header et footer publics. |
| 1366 × 768 | Largeur 1366, débordement de page non | Même disposition. |
| 768 × 1024 | Largeur 768, débordement de page non | Le menu bureau passe en ligne et se replie. |
| 390 × 844 | Largeur 390, débordement de page non | Le menu public s'ouvre et se ferme. Le menu bureau reste une grille de mots au-dessus du contenu. Le tableau des séjours mesure 559 px dans un cadre de 356 px : défilement horizontal interne. |

## E. Fonctionnalités

| Parcours | Résultat |
| --- | --- |
| Connexion ADMIN | PASS |
| Navigation du menu et des cartes | PASS |
| Menu mobile public, ouverture et fermeture | PASS |
| Séjours, pagination, recherche sans résultat | PASS |
| Fiche séjour | PASS en lecture. Annulation et amendement NOT TESTED |
| Vols et fiche vol | PASS en lecture. Annulation NOT TESTED |
| Clients et fiche client | PASS en lecture. Pas de recherche. |
| Partenaires et pagination | PASS. Filtre NOT TESTED |
| Correspondances, jobs, prix | PARTIAL : formulaires vides vus, non soumis |
| Analytique | FAIL |
| Fidélité | FAIL |
| Scoring | FAIL |
| Bons, historique, OPS, audit | PASS pour l'état vide. Création et changement de statut NOT TESTED |
| Utilisateurs et rôles | FAIL : page absente, 404 hors produit |
| Permissions d'un rôle non ADMIN | NOT TESTED |

## F. Erreurs

Aucune erreur JavaScript dans le journal de développement de cette visite.

À l'écran :

- Analytique : liste vide, sans erreur, alors que 37 séjours existent.
- Fidélité : `loyalty not found`.
- Scoring : `scoring profiles require an isolated customer cache (X-Customer-Cache: customer)`. Le client HTTP n'envoie pas cet en-tête.
- `/booking/office/users` : HTTP 404, texte de documentation.
- Réglages : « non » et « non renvoyée » en même temps.
- Fiche vol : le titulaire est affiché, la liste passagers dit « Aucun passager renvoyé ».

## G. Captures

Dossier `artifacts/admin-visual-audit/`. Les tableaux de clients et de réservations sont masqués avant capture. Aucun secret.

- `office-dashboard-1440.png` — accueil.
- `office-sidebar-1440.png` — menu.
- `office-stays-empty-1440.png` — recherche sans résultat.
- `office-stays-page2-redacted-1440.png` — page 2, cellules masquées.
- `office-stay-detail-redacted-1440.png` — fiche séjour masquée.
- `office-clients-redacted-1440.png` — clients masqués.
- `office-matching-1440.png` — partenaires.
- `office-pricing-1440.png` — tarification.
- `office-vouchers-1440.png` — bons.
- `office-settings-1440.png` — réglages.
- `office-users-404-1440.png` — absence d'utilisateurs.
- `office-mobile-menu-390.png` — mobile, menu public ouvert.

## H. Corrections recommandées

Aucune correction n'a été faite.

### CRITIQUE

Aucune fuite de clé API n'a été vue. Le défaut majeur est le produit lui-même : le bureau n'est pas une console.

### ÉLEVÉ

- Retirer le layout public de `/booking/office`.
- Ne plus afficher une 404 de documentation pour une route du bureau.
- Corriger l'analytique : si la réponse n'est pas une liste reconnue, le dire, au lieu d'afficher « Aucun résultat ».
- Expliquer `loyalty not found` et l'erreur de scoring sans texte brut. N'ajouter `X-Customer-Cache` que si le contrat et une valeur réelle existent.
- Ajouter Clients au menu. Décider s'il faut un écran utilisateurs. Aujourd'hui les rôles existent seulement dans le code d'authentification.

### MOYEN

- Un seul écran Bons, ou deux écrans clairement distincts.
- Aligner le tableau des réglages et la phrase « non renvoyée ».
- Marquer la page active.
- Retirer les chemins HTTP des textes visibles.
- Sur mobile, garder le tableau lisible sans uniquement un défilement horizontal.

### FAIBLE

- Remplacer le téléphone et l'e-mail fictifs du site public.
- Corriger le titre d'onglet doublé.
- Le format `171,02 €` et `531,29 $US` vient du français. La devise affichée est celle reçue.

## I. Verdict final

**FAIL**

Le compte ADMIN voit de vraies listes sandbox, et la navigation de lecture tient. Le back-office n'est pas validé comme interface d'exploitation : il est pris dans le site public, l'analytique, la fidélité et le scoring échouent, et il n'y a pas de gestion des utilisateurs.

Aucune correction ne sera commencée sans autorisation.
