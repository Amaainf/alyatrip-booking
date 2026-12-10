# Audit CTO — booking.alyatrip.com

Date : 9 décembre 2026. Lecture du code et des rapports STEP 0 à 4. Aucune modification applicative, aucun déploiement, aucune écriture Nuitée, aucune migration, aucun commit.

Décision : **NOT READY — MAJOR TECHNICAL ISSUES**.

Le build passe. Le projet n'est pas prêt pour Hostinger en mode réel. `secretKey` n'est pas une clé secrète Stripe `sk_`. C'est un client secret de PaymentIntent. Ce n'est pas un blocage critique de type clé serveur exposée. Les blocages sont ailleurs : base PostgreSQL non prouvée sur l'hébergement, environnement de prebook choisi par le navigateur, paiement non rejoué, et toutes les écritures fournisseur encore simulées.

## 1. Résumé exécutif

Ce qui fonctionne dans le code, sous tests unitaires :

- Session bureau signée, cookie `httpOnly` / `SameSite=lax`, rôles AGENT, SUPERVISOR, ADMIN.
- Écritures back-office via `runAction`, journal `AuditLog`, refus si le compte est inactif ou si l'audit ne s'écrit pas.
- `NUITEE_DRY_RUN` différent de la chaîne exacte `false` court-circuite POST, PUT, PATCH et DELETE avant `fetch`.
- Une réponse simulée du checkout public est renvoyée avec `status: "SIMULATED"` et n'est pas enregistrée `CONFIRMED`.
- Espaces matching, prix et bons branchés sur les chemins déjà décrits dans les STEP 2 et 3.
- `npm test` 47/47, `tsc` 0, `npm run lint` 0, `npm run build` 0.

Ce qui n'est pas prouvé :

- Aucun paiement Stripe, aucune réservation, aucune lecture live Nuitée dans cet audit.
- Aucun écran ouvert dans un navigateur.
- Aucune base PostgreSQL joignable, aucune migration appliquée.
- Le site Hostinger n'a pas été interrogé.

## 2. Matrice STEP 0 à STEP 4

| Étape | Présent dans le code | Tests réexécutés ici | Risque | Non vérifié |
| --- | --- | --- | --- | --- |
| 0 Fondations | Session, permissions, `runAction`, DRY_RUN, bannière | `runAction.test.ts` 10, `dry-run.test.ts` 2, `mask.test.ts` 2 | Cookie renouvelé depuis le JWT, pas depuis la base | Durée réelle de session, déconnexion dans un navigateur |
| 1 Back-office | Annulations, amend, recherche vol, fidélité, supply | `step1.test.ts` 11, `flight-search.test.ts` 2 | Simulations correctes dans les tests, pas sur un dossier live | Parcours agent dans le navigateur |
| 2 Matching | Partenaires, matches, scoring, job par UUID | `matching.test.ts` 9 | Pas de liste de jobs. Polling local seulement | Réponses réelles du fournisseur |
| 3 Prix et bons | Trois lectures de prix, bons avec création simulée | `step3.test.ts` 11 | Pagination des bons sans total. `formatMoney` public peut encore afficher EUR | Lectures live |
| 4 Qualité | Lint checkout corrigé, lectures bons gardées par `office.read` | Les 47 tests incluent ce correctif | Checkout non rejoué après le déplacement des effets | Navigateur |

Les rapports précédents sont cohérents avec le code relu. Ils disaient déjà PARTIEL. Rien dans le dépôt ne contredit ce statut.

## 3. Audit sécurité

| Description | Lieu | Niveau | Conséquence | Correction STEP 6 |
| --- | --- | --- | --- | --- |
| Le corps public `environment` peut valoir `production` et est passé à `prebookRate` / `bookRate` | `src/app/api/checkout/prebook/route.ts`, `src/app/api/checkout/book/route.ts` | ÉLEVÉ dès que DRY_RUN est coupé | Un visiteur choisirait la clé de production | Forcer l'environnement serveur `LITEAPI_ENV`. Ignorer le champ du navigateur |
| Relecture du client secret par `clientReference`, sans session | `POST /api/checkout/prebook` si la ligne existe | ÉLEVÉ | L'URL de retour contient `clientReference`. Un tiers peut redemander le client secret | Ne renvoyer le secret qu'au navigateur qui vient de créer la session, ou exiger un jeton à usage unique |
| Client secret en base et dans `sessionStorage` | `PrebookSession.secretKey`, clés `alya-hotel-pay` et `alya-flight-pay` | ÉLEVÉ | Fuite base, XSS ou poste partagé | Durée de vie courte, pas de secret dans les logs (déjà le cas des `logCall` relus), chiffrement au repos à trancher |
| Pas de plafond d'appels sur login, recherche et checkout | Routes publiques | MOYEN | Bourrage de mot de passe, coût API | Limiter login et prebook |
| `formatMoney` remplace une devise absente par EUR sur le site public | `src/lib/booking/stay.ts` | MOYEN | Prix affiché dans une devise non renvoyée | Afficher le montant sans devise inventée |
| Le middleware ne revérifie pas `AdminUser.active` | `src/middleware.ts` | FAIBLE | Les pages et `runAction` relisent la base. Le cookie seul ne suffit pas pour écrire | Acceptable si les écritures restent sur `runAction` |
| CSRF | Cookie `SameSite=lax`, `httpOnly` | FAIBLE | Un POST cross-site simple n'envoie pas le cookie | Pas de jeton CSRF en plus |
| Login `next` | `src/app/login/page.tsx` | FAIBLE | Ouvert seulement vers `/booking/office` et `/ops` | Déjà borné |

Secrets, emplacements seulement, aucune valeur :

| Secret | Emplacement | Type | Risque |
| --- | --- | --- | --- |
| `AUTH_SECRET` | Environnement serveur, signature JWT dans `src/lib/auth/token.ts` | Clé de signature, 32 caractères minimum | Vol du secret = forge de session |
| `LITEAPI_API_KEY` / `LITEAPI_PROD_API_KEY` | Serveur, `apiKeyFor` | Clé fournisseur | Jamais préfixée `NEXT_PUBLIC_` dans `.env.example` |
| `LITEAPI_HMAC_SECRET` | `.env.example`, optionnel | HMAC | Non utilisé comme clé navigateur dans le code relu |
| `NEXT_PUBLIC_LITEAPI_STRIPE_PUBLISHABLE_KEY` | Navigateur, `CheckoutForm.tsx` | Clé publique `pk_` | Normal pour Stripe.js |
| `secretKey` de prebook | Voir section 4 | Client secret PaymentIntent | ÉLEVÉ, pas `sk_` |
| `DATABASE_URL`, `POSTGRES_PASSWORD` | Environnement | Connexion Postgres | Ne pas les committer |
| `ADMIN_PASSWORD` | Seed uniquement | Mot de passe initial | Le seed refuse un mot de passe court et n'écrase pas un compte existant |

`maskSnapshot` retire les champs dont le nom ressemble à un secret, masque e-mails et téléphones, et les chaînes `sk_live_` / `sk_test_` dans le texte. Les `logCall` de prebook enregistrent `prebookId` et `price`, pas `secretKey`.

Les écritures `/api/ops` relues passent par `runAction`. Les GET bons et le GET de job exigent `office.read` et un compte actif. Il n'y a pas de limite de débit.

## 4. Audit Stripe

**Nature : client secret de PaymentIntent Stripe. Pas une clé `sk_`. Pas une clé `pk_`.**

Preuves dans le code, sans valeur réelle :

- `POST /rates/prebook` et `POST /flights/prebooks`, avec `usePaymentSdk: true`, documentés comme renvoyant `transactionId` et `secretKey`.
- Commentaires de `src/lib/nuitee/hotels.ts`, `src/lib/nuitee/flights.ts` et `prisma/schema.prisma` : « Stripe PaymentIntent client secret ».
- `src/app/api/checkout/book/route.ts` calcule `paymentIntentId` par `secretKey.split("_secret_")[0]`. C'est le format documenté par Stripe pour un client secret (`pi_…_secret_…`), pas le format `sk_live_` / `sk_test_`.
- `CheckoutForm` le passe à `<Elements options={{ clientSecret }}>`. C'est l'API Stripe.js prévue pour ce jeton.
- La clé publique est une autre variable, `NEXT_PUBLIC_LITEAPI_STRIPE_PUBLISHABLE_KEY`, commentée `pk_test_` / `pk_live_`.

Circuit :

1. Le navigateur appelle `POST /api/checkout/prebook` ou `POST /api/flights/checkout/prebook`.
2. Le serveur appelle Nuitée. Aujourd'hui DRY_RUN renvoie une simulation et **aucun** secret n'est produit.
3. Hors simulation, le serveur enregistre `PrebookSession.secretKey` et le renvoie en JSON.
4. `CheckoutClient` et `FlightCheckout` le mettent dans `sessionStorage` (`alya-hotel-pay`, `alya-flight-pay`).
5. `CheckoutForm` le donne à Stripe.js.
6. Le retour Stripe met `prebookId` et `clientReference` dans l'URL, pas le secret lui-même.
7. Un second `POST /api/checkout/prebook` avec le même `clientReference` renvoie le secret stocké, sans authentification.

**Niveau : ÉLEVÉ.**

Ce n'est pas CRITIQUE au sens « clé secrète serveur `sk_` dans le navigateur ». Le client secret est fait pour le navigateur du payeur. L'accès est trop large : persistance en base, `sessionStorage`, et relecture par quiconque connaît `clientReference`.

Aucune clé `sk_` n'est lue depuis Nuitée ni envoyée au navigateur dans le code applicatif. Le test `mask.test.ts` utilise une chaîne factice `sk_live_` pour vérifier le masquage. Ce n'est pas une clé.

Le paiement n'a pas été exécuté. Cette classification vient du code et du format, pas d'une transaction.

## 5. Audit Nuitée / LiteAPI

DRY_RUN : `isNuiteeDryRun()` est vrai tant que `NUITEE_DRY_RUN` n'est pas exactement `false`. `nuiteeFetch` retourne alors `{ simulated, status: "SIMULATED" }` **avant** `fetch` pour POST, PUT, PATCH, DELETE. Un paramètre du navigateur ne coupe pas ce drapeau. Les GET ne sont pas simulés : une recherche live part vraiment si l'application tourne avec une clé. Cet audit n'a lancé aucune recherche.

Hôtes dans `src/lib/nuitee/client.ts` :

- Hôtels book : `https://book.liteapi.travel/v3.0`
- Vols et matching : `https://api.liteapi.travel/v3.0`
- Bons : `https://da.liteapi.travel` sans `/v3.0`
- Défaut des appels : `environment = "sandbox"`, clé `LITEAPI_API_KEY`
- Production seulement si l'option vaut `production`, clé `LITEAPI_PROD_API_KEY`, sans repli sandbox

| Famille | État dans le code |
| --- | --- |
| Recherche hôtels / vols | GET/POST de lecture. Réelle si le serveur tourne. Non appelée ici |
| Prebook / book public | Écriture. Simulée tant que DRY_RUN est actif. Le succès simulé n'écrit pas `CONFIRMED` |
| Annulation, amend, fidélité, supply, bons, scoring | `runAction` + `assertStep1Write` (sandbox et DRY_RUN). Refus si le corps n'est pas simulé |
| Prix | GET seulement. Pas d'écriture |
| Matching | Lectures. Pas de lancement ni de suppression de job |
| Clés `sand_` / `prod_` | Non vérifiées. `LITEAPI_ENV` décide |

À activer seulement après validation fournisseur : couper DRY_RUN, prebook réel, PaymentIntent réel, book, annulation, création de bon.

## 6. Audit réservations et paiements

Fonctionne dans le code, pas en conditions réelles :

- Recherche, fiche hôtel, offre vol, formulaires de passager.
- Prebook simulé : réponse `SIMULATED`, pas de session de paiement.
- Book simulé : `bookingId: null`, message de simulation, retour avant `prisma.booking.upsert`.
- Confirmation hôtel et vol : si le JSON est simulé, le texte dit que Nuitée n'a pas confirmé. Pas de « séjour confirmé ».
- Idempotence : un `clientReference` déjà `CONFIRMED` renvoie `alreadyBooked` sans rappeler le fournisseur.
- Le serveur ne lit pas `redirect_status` de Stripe. Seul le navigateur le regarde avant d'appeler book. Un POST direct de book est possible. Sous DRY_RUN il reste simulé. Hors DRY_RUN, Nuitée recevrait `payment.method: TRANSACTION_ID` sans preuve serveur que Stripe a encaissé.

Scénarios à faire en sandbox navigateur avant toute prod : carte de test, échec Stripe, retour, book, double clic, prebook expiré, devise absente.

## 7. Audit base de données

Provider Prisma : `postgresql`. Adaptateur `pg`. Le commentaire en tête de schéma qui parle encore de « passer à Postgres » est périmé : le provider est déjà Postgres. Il n'y a pas de chemin MariaDB.

Une seule migration : `prisma/migrations/20261209170000_init`. Elle crée enums et tables, dont `PrebookSession.secretKey`, `AdminUser`, `AuditLog`. C'est une création initiale, pas une altération. Sur une base vide, `migrate deploy` est additif. Sur une base qui a déjà ces tables, elle échouera ou divergera. Elle n'a pas été appliquée ici. Ne pas l'appliquer sur une base de production sans sauvegarde et sans savoir si le schéma y existe déjà.

Contraintes utiles : `clientReference` unique sur session et booking, `prebookSessionId` unique, e-mail admin unique. Index sur statut, dates, `prebookId`. Pas de `onDelete` explicite relu comme dangereux. `secretKey` est en clair. `requestPayload`, `guests` et `holder` sont des JSON texte : données personnelles.

Sauvegarde, restauration et santé Postgres : absentes du dépôt. Docker Compose local existe. Il n'a pas été démarré.

## 8. Audit UX et performances

Constat code seulement. **Aucun écran n'a été ouvert.**

- Checkout, login, office, matching, prix, bons, fiches : états vide, erreur et simulation sont écrits dans les pages des STEP 1 à 4.
- Tableaux bureau : `overflow-x-auto`. Filtres prix et bons : `aria-label`.
- Pas de mesure mobile, tablette, clavier, ni de temps de réponse.
- Recherche hôtel envoie `currency: "EUR"` comme paramètre de requête. Ce n'est pas une conversion des montants reçus.
- `formatMoney` public peut encore peindre EUR.

## 9. Audit Hostinger

Déjà dans le dépôt, non revérifié sur le serveur :

- Domaine `booking.alyatrip.com`, type `nodejs`, dans `.hostinger/site.json`.
- `output: "standalone"`, script `start` : `node .next/standalone/server.js`.
- Node `>=22`.
- Cookie `secure` si `NODE_ENV=production`.

Manquant ou non prouvé sur l'hébergement :

- PostgreSQL joignable depuis le processus Node. Un MySQL d'hébergement mutualisé ne convient pas à ce schéma.
- Variables : `DATABASE_URL`, `AUTH_SECRET`, `LITEAPI_ENV=sandbox`, `LITEAPI_API_KEY`, `NUITEE_DRY_RUN` laissé différent de `false`, clé publique Stripe de **test** tant que le paiement n'est pas validé. `LITEAPI_PROD_API_KEY` doit rester vide jusqu'à la décision de prod.
- `migrate deploy` non joué, sauvegarde inexistante dans le repo.
- Health check, logs, redémarrage, rollback : non décrits et non testés ici.
- Le middleware Next.js affiche un avertissement de dépréciation (`middleware` → `proxy`). Le build réussit quand même.

## 10. Tests

Exécutés le 9 décembre 2026, sans appel fournisseur :

| Commande | Résultat |
| --- | --- |
| `npm test` | PASS. 47/47, 7 fichiers, 18:06:45, 2,48 s |
| `npx tsc --noEmit` | PASS. code 0 |
| `npm run lint` | PASS. code 0 |
| `npm run build` | PASS. code 0. Next.js 16.5.1, compilation 1,8 s, TypeScript 5,0 s. Avertissement middleware |
| `npm audit` | code 1. 6 avis : 2 critiques, 3 hauts, 1 modéré. `npm audit fix` n'a pas été lancé. Le lockfile n'a pas changé |

Les critiques et le modéré viennent de `vitest`, `tinypool` et `@vitest/mocker` (outils de test). Le haut vient de `prisma` / `effect` (outillage CLI). Aucune de ces alertes n'est une preuve que l'application en production est compromise. Elles ne remplacent pas un test de paiement.

Les 47 tests ne couvrent pas Stripe.js, Postgres, ni Nuitée live.

## 11. Corrections STEP 6

**P0 — interdit le déploiement réel**

- Garder `NUITEE_DRY_RUN` différent de `false` tant que les points suivants ne sont pas faits.
- Interdire au navigateur de choisir `environment: production` sur le checkout public.
- Prouver une base PostgreSQL, une sauvegarde, et l'effet de la migration initiale avant de l'appliquer.
- Rejouer en sandbox navigateur : prebook, Stripe test, échec, retour, book, double soumission. Sans cela, ne pas encaisser.

**P1 — sécurité ou fonctionnement**

- Ne plus renvoyer `secretKey` à partir du seul `clientReference`.
- Limiter la durée du client secret en base. Ne pas le journaliser (déjà respecté sur les `logCall` relus).
- Faire vérifier côté serveur que le paiement Stripe est bien passé avant un book réel.
- Remplacer le repli EUR de `formatMoney` sur le site public.
- Plafonner login et checkout.

**P2 — qualité**

- Aligner le commentaire périmé du schéma Prisma.
- Décider du sort de `PricesScreen` / `MatchScreen`, aujourd'hui contournés par les routes `live`, sans les supprimer à l'aveugle.
- Traiter les avis `npm audit` de dev sans `audit fix` automatique.

**P3 — non bloquant**

- Migration middleware → proxy.
- Total de pagination des bons, que l'API ne donne pas.
- Mesures responsive.

## 12. Verdict CTO

**NOT READY — MAJOR TECHNICAL ISSUES.**

Pas **BLOCKED — CRITICAL SECURITY ISSUE** : aucune clé secrète Stripe `sk_` n'est envoyée au navigateur. `secretKey` est un client secret de PaymentIntent, niveau ÉLEVÉ à cause de sa relecture et de son stockage, pas CRITIQUE au sens de cet audit.

Pas **READY FOR FINAL CORRECTIONS** comme feu vert de mise en production après une simple liste de patches. Il reste une base non prouvée, un paiement non exercé, et un interrupteur d'environnement côté client qui devient dangereux le jour où DRY_RUN est coupé.

STEP 6 peut corriger le code. Le déploiement Hostinger attend ces corrections, une validation sandbox, et une autorisation explicite. Rien de tout cela n'est fait ici.
