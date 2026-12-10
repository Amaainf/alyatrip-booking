# STEP 6 — Corrections de sécurité et techniques

Date : 9 décembre 2026. Travail local uniquement. Aucun commit, aucun push, aucun déploiement, aucune migration appliquée, aucune écriture Nuitée, aucun paiement.

Verdict : **PARTIAL**.

Les trous de code identifiés par l'audit (environnement choisi par le navigateur, relecture du client secret, plafond d'appels, devise inventée, statut confirmé sans réponse fournisseur) sont corrigés et couverts par des tests. Le parcours Stripe n'a pas été rejoué avec une carte, et la migration nouvelle n'a pas été appliquée à une base. La préparation Hostinger ne doit pas commencer sur ce seul rapport.

## A. Résumé exécutif

Le checkout public ne lit plus `environment` dans le corps ou la query. L'environnement et la clé viennent de `LITEAPI_ENV` sur le serveur. Une valeur absente ou invalide refuse l'appel. Il n'y a pas de repli vers la production.

Le client secret du PaymentIntent n'est plus renvoyé à qui connaît seulement `clientReference`. La création de session le renvoie une fois, avec un jeton aléatoire de 32 octets. Une relecture exige ce jeton, le consomme, et ne le sert qu'une fois. Le book exige le même jeton. Le secret n'est plus écrit dans `sessionStorage`. En base il est chiffré avec `AUTH_SECRET`. Il est effacé quand la réservation fournisseur est traitée.

`CONFIRMED` n'est enregistré que si Nuitée renvoie un identifiant de réservation et le statut exact `CONFIRMED`, et si le montant renvoyé ne contredit pas la session. `SUCCEEDED` n'est enregistré que si le statut de paiement fournisseur est présent et déjà reconnu par le bureau (`succeed`, `paid`, `captured`, `completed`). Une réponse simulée reste `SIMULATED` et n'écrit pas `CONFIRMED`.

`npm test` : 81/81. `tsc`, `lint` et `build` : code 0.

## B. Corrections réalisées

### 1. Environnement de paiement choisi par le navigateur

Cause. `POST /api/checkout/prebook` et `POST /api/checkout/book` validaient `environment` dans le corps, avec défaut `sandbox`, et le passaient à `prebookRate` / `bookRate`. Le prebook vol forçait `sandbox`. Le book vol ne passait rien, donc le client Nuitée retombait aussi sur `sandbox`. Les recherches publiques faisaient la même chose avec le paramètre du navigateur.

Fichiers. `src/lib/http/public-guard.ts` (`serverCheckoutEnvironment`), les deux routes checkout hôtel, les deux routes checkout vol, les recherches hôtels, tarifs, filtres, vols, références, lookup, fiche hôtel et avis.

Correction. Le champ navigateur est retiré du contrat. Le serveur appelle `getNuiteeEnvironment()`. `sandbox` utilise `LITEAPI_API_KEY`. `production` utilise `LITEAPI_PROD_API_KEY`, sans repli sandbox. Toute autre valeur, ou une clé manquante, répond 503 `environment_unavailable` avant l'appel fournisseur. Les écritures bureau STEP 1 restent forcées en sandbox par `assertStep1Write`.

Résultat. Un corps `environment: "production"` avec `LITEAPI_ENV=sandbox` appelle le fournisseur en sandbox. L'inverse utilise la configuration serveur. Les tests ne lancent pas `fetch`.

### 2. Relecture du client secret par `clientReference`

Cause. Un second `POST /api/checkout/prebook` avec la même référence renvoyait `secretKey` sans preuve que l'appelant était le navigateur qui venait de créer la session. La référence était aussi générée côté navigateur avec l'horloge et `Math.random`.

Fichiers. `src/lib/booking/checkout-guard.ts`, `src/lib/booking/prebook.ts`, les quatre routes checkout, `CheckoutClient.tsx`, `FlightCheckout.tsx`, `HotelConfirmation.tsx`, `FlightConfirmation.tsx`.

Correction. Un seul mécanisme : un jeton de 32 octets (`crypto.randomBytes`), renvoyé uniquement dans la réponse de création. Seul son SHA-256 est stocké (`checkoutTokenHash`), avec une expiration (défaut 30 minutes, `CHECKOUT_TOKEN_TTL_SECONDS`, minimum 60). La relecture du secret fait un `updateMany` conditionnel (`secretRetrievedAt` vide, jeton non expiré, non consommé). Deux appels concurrents ne peuvent pas tous les deux recevoir le secret. Le book vérifie le même jeton, la même référence, le même `prebookId` et le même environnement serveur. Le `transactionId` du corps est ignoré : seul celui de la session est envoyé à Nuitée. Les références acceptées font 20 à 80 caractères `[A-Za-z0-9_-]`. Le navigateur envoie `crypto.randomUUID()`.

Compromis. Le jeton n'est pas brûlé au premier appel book. Nuitée demande de réessayer un 503 avec le même prebook. Le brûler au premier essai casserait ce retry et un double rendu React. Il est brûlé quand le statut local devient `CONFIRMED`. La relecture du secret, elle, est à usage unique. Le jeton reste dans `sessionStorage` pour le retour Stripe. Il n'est pas mis dans l'URL.

Résultat. Sans jeton, la réponse de replay n'a pas de `secretKey`. Un jeton déjà consommé, expiré, ou issu d'une autre session, répond 403 `checkout_forbidden` sans le secret. Les erreurs de validation ne renvoient plus le détail Zod, pour ne pas renvoyer le jeton.

### 3. Stockage du client secret

Cause. `PrebookSession.secretKey` était en clair. Le navigateur le copiait dans `sessionStorage` (`alya-hotel-pay`, `alya-flight-pay`).

Fichiers. `src/lib/booking/secret-box.ts`, `src/lib/booking/prebook.ts`, `src/lib/audit/mask.ts`, les composants de checkout et de confirmation.

Correction. AES-256-GCM, clé dérivée par SHA-256 de `AUTH_SECRET` (32 caractères minimum, déjà exigé pour la session bureau). Le préfixe stocké est `enc:v1:`. Si `AUTH_SECRET` ne peut pas sceller, la session n'est pas enregistrée et la réponse 503 ne contient pas le secret. Le Payment SDK reçoit encore le secret dans la réponse de création, puis dans l'état React de la page de paiement. Il n'est plus écrit dans `sessionStorage`. La confirmation retire une éventuelle ancienne copie, puis efface la clé de stockage après un book terminé (un 503 la conserve pour le retry). Après une réponse fournisseur non rejouable, `secretKey` est mis à `null`. `logCall`, `maskText` et les messages d'erreur masquent `pi_…_secret_…`. `AuditLog` n'est pas utilisé par ce parcours. Les snapshots de `runAction` passent toujours par `maskSnapshot`.

Compromis. Le secret doit exister dans la réponse HTTP et dans la mémoire de la page, sinon Stripe.js ne peut pas monter. Une ligne ancienne sans préfixe `enc:v1:` reste lisible par le serveur : ce n'est pas réécrit, aucune donnée distante n'est migrée. Le chiffrement ne protège pas contre un vol de `AUTH_SECRET` en même temps que la base.

### 4. Plafond des routes publiques

Cause. Le login comptait les échecs en mémoire, sans en-tête `Retry-After`. Recherche et checkout n'avaient pas de plafond.

Fichiers. `src/lib/auth/rate-limit.ts`, `src/lib/http/public-guard.ts`, login, recherches, fiche hôtel, avis, checkout.

Correction. Compteurs en mémoire, par route et par empreinte SHA-256 de l'adresse (l'adresse brute n'est pas gardée). Le login continue de compter par compte (empreinte de l'adresse et de l'e-mail), donc un échec ne bloque pas les autres comptes de la même adresse. Réponse 429, `Retry-After`, `X-RateLimit-Limit`, `X-RateLimit-Remaining`.

### 5. Devise inventée

Cause. `formatMoney` dans `src/lib/booking/stay.ts` passait `EUR` à `Intl` quand la devise manquait. `HotelDetail` avait une copie locale qui faisait la même chose. La liste des vols du bureau ajoutait `EUR` avant l'affichage.

Correction. Un montant fini sans devise est formaté en nombre, sans code. Une devise qui n'est pas trois lettres, ou que `Intl` refuse, est affichée à côté du montant, sans substitution. Un montant non fini donne « — ». Zéro reste zéro. Aucune conversion. Le paramètre de recherche `currency: "EUR"` envoyé à Nuitée n'est pas changé : c'est une demande de tarif, pas un affichage.

### 6. Statut confirmé et payé

Cause. Le book hôtel écrivait `CONFIRMED` et le paiement `SUCCEEDED` dès qu'une réponse non simulée arrivait, y compris sans statut. Le book vol faisait `status: record.status || "CONFIRMED"`. Le `transactionId` du navigateur pouvait remplacer celui de la session si la lecture base échouait.

Correction. `supplierDecision` n'accepte `CONFIRMED` que pour le texte exact `CONFIRMED` accompagné d'un identifiant de réservation. C'est le même test que le bureau (`office.ts`). Le paiement n'est `SUCCEEDED` que si le statut de paiement fournisseur matche le motif déjà utilisé par le bureau. Sinon le paiement reste `CREATED` et la réservation locale `PENDING`, avec l'identifiant fournisseur conservé. Un écart de montant ou de devise entre la session et la réponse bloque `CONFIRMED` et renvoie `amountMismatch`. Deux books concurrents passent par `bookingStartedAt` (verrou 60 secondes, comme le `PENDING` de `runAction`). Une session expirée répond 410 et n'appelle pas Nuitée. `DRY_RUN` répond `SIMULATED` avant toute écriture `CONFIRMED`, et `fetch` n'est pas appelé.

Limite. Le contrat `POST /rates/book` consulté ne documente pas l'énumération de statut de la réponse. Le code ne traduit donc pas d'autres valeurs en `CONFIRMED`. S'il existe un statut fournisseur de succès orthographié autrement, il restera `PENDING` jusqu'à une preuve du contrat. Il n'y a pas de clé secrète Stripe dans ce dépôt : Nuitée tient le compte. Le serveur ne peut pas interroger le PaymentIntent avant le book. La preuve de paiement est le statut renvoyé par le book, pas `redirect_status`.

## C. Sécurité Stripe

Nature. `secretKey` est le client secret d'un PaymentIntent (`pi_…_secret_…`). Ce n'est pas une clé `sk_`. La clé publique Stripe reste `NEXT_PUBLIC_LITEAPI_STRIPE_PUBLISHABLE_KEY`.

Protection. Jeton de checkout à haute entropie, lié à une session, exigé pour relire le secret et pour book. Relecture atomique et unique. Book refusé si le jeton, le prebook ou l'environnement ne correspondent pas.

Durée de vie. 30 minutes par défaut, côté serveur, sur le jeton et sur `PrebookSession.expiresAt`. Configurable par `CHECKOUT_TOKEN_TTL_SECONDS`.

Stockage. Empreinte du jeton en base. Secret scellé en base pendant la fenêtre, puis effacé. Plus de secret dans `sessionStorage`. Le secret voyage dans le JSON de création et dans la mémoire du composant Stripe.

Transmission. Pas d'URL, pas de journal `sessionLog` en clair, pas de message d'erreur, pas d'`AuditLog`. Les tests vérifient que la chaîne du secret n'est ni dans la ligne stockée, ni dans les logs, ni dans une réponse 403.

Risques restants. Voir la section I. Le secret reste visible pour le navigateur qui paie, c'est le fonctionnement du Payment SDK. Un script injecté dans cette page peut encore le lire en mémoire.

## D. Environnement fournisseur

`getNuiteeEnvironment()` lit `LITEAPI_ENV`.

| Valeur serveur | Clé | Effet sur le checkout public |
| --- | --- | --- |
| `sandbox` et `LITEAPI_API_KEY` présente | `LITEAPI_API_KEY` | sandbox |
| `production` et `LITEAPI_PROD_API_KEY` présente | `LITEAPI_PROD_API_KEY` | production |
| absente, autre mot, ou clé vide | aucune | 503, aucun appel |

Le corps, la query et un défaut silencieux ne choisissent plus la clé. Les lectures de tarifs sous `NUITEE_DRY_RUN` restent forcées sandbox dans `nuiteeFetch`, comme avant : un paramètre navigateur ne les envoie pas en production. Les écritures checkout sous `DRY_RUN` retournent avant `fetch`. `NUITEE_DRY_RUN` n'a pas été mis à `false`.

## E. Rate limiting

Limiteurs en mémoire, dans le processus Node. Ils repartent à zéro au redémarrage. Plusieurs instances Hostinger ne partagent pas le compteur. Ce n'est pas une protection distribuée.

| Route | Seuil par défaut | Fenêtre | Variable |
| --- | --- | --- | --- |
| Login (échecs, par compte) | 5 | 15 min | `RATE_LIMIT_LOGIN_MAX`, `RATE_LIMIT_LOGIN_WINDOW_MS` |
| Recherche, fiche, avis, références | 40 | 60 s | `RATE_LIMIT_SEARCH_MAX`, `RATE_LIMIT_SEARCH_WINDOW_MS` |
| Prebook hôtel et vol | 6 | 10 min | `RATE_LIMIT_PREBOOK_MAX`, `RATE_LIMIT_PREBOOK_WINDOW_MS` |
| Book hôtel et vol | 8 | 10 min | `RATE_LIMIT_BOOK_MAX`, `RATE_LIMIT_BOOK_WINDOW_MS` |

L'identifiant est une empreinte, pas l'adresse en clair. Deux empreintes ne partagent pas un seau. Le login ne bloque pas un autre e-mail sur la même adresse. Une adresse partagée (NAT) partage le seau de recherche et de checkout : un seuil trop bas peut gêner plusieurs voyageurs derrière le même accès. Les défauts laissent une recherche normale et un checkout court.

## F. Base de données

Migration ajoutée, non appliquée : `prisma/migrations/20261209170000_init` inchangée, plus `prisma/migrations/20261209193000_checkout_access/migration.sql`.

Colonnes nullables sur `PrebookSession` :

- `checkoutTokenHash`
- `checkoutTokenExpiresAt` (index)
- `secretRetrievedAt`
- `checkoutTokenUsedAt`
- `bookingStartedAt`

Aucune colonne supprimée. Aucune donnée réécrite. Le client Prisma a été régénéré localement (`prisma generate`). `migrate deploy` n'a pas été lancé. Docker n'a pas été démarré. Aucune base distante n'a été touchée.

Le commentaire de schéma qui disait encore de passer le provider à Postgres est aligné : le provider est déjà `postgresql`.

Rollback, seulement après sauvegarde, et seulement sur une base où cette migration a été appliquée :

```sql
DROP INDEX IF EXISTS "PrebookSession_checkoutTokenExpiresAt_idx";
ALTER TABLE "PrebookSession" DROP COLUMN IF EXISTS "bookingStartedAt";
ALTER TABLE "PrebookSession" DROP COLUMN IF EXISTS "checkoutTokenUsedAt";
ALTER TABLE "PrebookSession" DROP COLUMN IF EXISTS "secretRetrievedAt";
ALTER TABLE "PrebookSession" DROP COLUMN IF EXISTS "checkoutTokenExpiresAt";
ALTER TABLE "PrebookSession" DROP COLUMN IF EXISTS "checkoutTokenHash";
```

Risque. Sur une base qui a déjà le schéma initial, appliquer l'init échoue. Appliquer seulement la migration checkout sur une base sans `PrebookSession` échoue aussi. Il faut savoir si la base cible est vide avant `migrate deploy`. Ce choix n'est pas fait ici.

`secretKey` existant, s'il y a des lignes, reste lisible tant qu'il n'a pas le préfixe `enc:v1:`. Les nouvelles lignes sont scellées. Pas de réécriture des anciennes.

## G. Tests

Commandes du 9 décembre 2026, après les corrections, sans `NUITEE_DRY_RUN=false` et sans appel fournisseur.

| Commande | Résultat |
| --- | --- |
| `npm test` | PASS. 81/81, 11 fichiers, 19:47:56, durée 5,30 s, code 0 |
| `npx tsc --noEmit` | PASS. code 0 |
| `npm run lint` | PASS. code 0, aucune sortie |
| `npm run build` | PASS. code 0. Next.js 16.5.1, compilation 11,8 s, TypeScript 20,6 s, 38 pages. Avertissement préexistant : `middleware` vers `proxy` |

Tests ajoutés.

| Fichier | Cas |
| --- | --- |
| `src/lib/booking/step6.test.ts` | Serveur sandbox malgré un appel « production ». Serveur production malgré un appel « sandbox », sans `fetch`. Valeur absente ou invalide : pas de repli production. Jeton, empreinte, expiration, jeton consommé, autre session. Secret scellé, autre clé qui ne l'ouvre pas. Secret absent des logs masqués. Pas de `CONFIRMED` ni de paiement réussi sans statut fournisseur. `formatMoney` avec devise, sans devise, à zéro, invalide, code inconnu. Plafonds et isolation des seaux. Login par compte. |
| `src/lib/booking/step6-checkout.test.ts` | Route prebook : le corps `production` part en sandbox. Le corps `sandbox` part en production quand le serveur est en production. Clé absente du JSON. Secret stocké `enc:v1:`, pas en clair. Replay sans jeton, jeton réutilisé, autre session, jeton expiré : pas de secret. Book simulé : pas `CONFIRMED`, `transactionId` du navigateur ignoré. Book sans statut `CONFIRMED` : pas payé. Book `CONFIRMED` et paiement `succeeded` : secret effacé, paiement `SUCCEEDED`. `fetch` non appelé. |
| `src/lib/booking/step6-dry-run.test.ts` | Prebook avec `environment: "production"` dans le corps, `NUITEE_DRY_RUN=true` : statut `SIMULATED`, pas de secret, `fetch` non appelé, clés absentes du JSON. |

Les suites déjà présentes passent dans le même `npm test` : `runAction` 10, `dry-run` 4, `step1` 11, `step3` 11, `matching` 9, `party` 9, `flight-search` 2, `mask` 2.

Navigateur, le 9 décembre 2026, sur le serveur de dev déjà ouvert pour ce dépôt (`http://localhost:3000`), sans soumettre de recherche, sans prebook, sans book, sans carte :

- `/booking/confirmation` sans session affiche « Paiement incomplet » et « Paiement introuvable. Reprenez la chambre. » Le texte de la page ne contient pas de secret.
- `/booking/flights/confirmation` affiche « Paiement incomplet » et « Paiement introuvable. Reprenez le vol. »
- `/booking` affiche le formulaire hôtels / vols. Le bouton Search n'a pas été utilisé.

Non exécuté : carte Stripe de test, retour 3-D Secure, book réel ou sandbox, double clic dans le navigateur, Postgres réel, Nuitée live.

## H. Non-régression

STEP 0. Session, permissions, `runAction`, `AuditLog`, `maskSnapshot` et `DRY_RUN` sont inchangés dans leur contrat. Les tests `runAction`, `mask` et `dry-run` passent. Le checkout public ne peut pas couper `DRY_RUN`.

STEP 1. Annulations, amend, fidélité, supply et bons passent toujours par `runAction` et `assertStep1Write` (sandbox + simulation). `step1.test.ts` : 11 passés. Les routes ops prebook/book n'acceptent pas un environnement navigateur : elles restent en sandbox simulé.

STEP 2. Matching, scoring, jobs et polling non modifiés. `matching.test.ts` : 9 passés. Aucun job lancé.

STEP 3. Prix et bons non réécrits. `step3.test.ts` : 11 passés, y compris le montant bureau sans devise. `formatMoney` public ne fabrique plus d'euro, ce qui était le point laissé ouvert. La recherche demande encore `EUR` au fournisseur quand le formulaire l'envoie. Ce n'est pas une conversion locale.

STEP 4. Les lectures de bons gardent `office.read`. Le lint checkout reste vert, sans `eslint-disable`. Les confirmations ne disent « confirmé » que si `json.confirmed === true`. Une simulation affiche que Nuitée n'a pas confirmé.

Toutes les écritures fournisseur testées ici sont des simulations. `NUITEE_DRY_RUN` n'a pas été désactivé.

## I. Risques restants

| Niveau | Risque |
| --- | --- |
| CRITIQUE | Aucun constaté dans le code corrigé. Aucune clé `sk_` n'est envoyée au navigateur. |
| ÉLEVÉ | Le paiement Stripe n'a pas été rejoué dans le navigateur (carte de test, échec, retour, book, double soumission). Le book réel, le jour où `DRY_RUN` sera coupé, dépend de Nuitée pour refuser un `transactionId` non encaissé. Ce dépôt n'a pas de clé Stripe serveur pour le vérifier avant l'appel. |
| ÉLEVÉ | PostgreSQL n'est pas prouvé sur l'hébergement. La migration checkout n'a pas été appliquée, même en local. L'appliquer sur une base dont on ne connaît pas l'état peut échouer ou diverger. |
| MOYEN | Le plafond est en mémoire : redémarrage ou plusieurs processus le remettent à zéro. |
| MOYEN | Le client secret reste dans la réponse de création et dans la mémoire de la page. C'est nécessaire au Payment SDK. Une XSS sur cette page le lit. |
| MOYEN | Un statut fournisseur de succès autre que le texte exact `CONFIRMED` ne sera pas marqué confirmé. Le contrat de réponse ne donne pas la liste des statuts. |
| FAIBLE | Les titres de page « Hotel confirmed » et « Flight confirmed » restent ceux de la route, même quand le corps dit que le paiement est incomplet. |
| FAIBLE | L'avertissement Next.js `middleware` vers `proxy` est inchangé. Le build passe. |
| FAIBLE | Les avis `npm audit` signalés par l'audit CTO n'ont pas été modifiés. Pas de `npm audit fix`. |

## J. Verdict

**PARTIAL**

Le code des points P0 et P1 de l'audit est corrigé localement et les tests automatiques passent. Ce n'est pas un feu vert de préparation au déploiement : la migration n'a pas été exécutée sur une base, et le parcours de paiement n'a pas été fait avec Stripe, même en simulation de carte.

Ne pas déployer. Ne pas appliquer la migration sur une base distante. Ne pas couper `NUITEE_DRY_RUN`. Ne pas encaisser. La suite attend la revue de ce rapport.
