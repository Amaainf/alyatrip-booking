# STEP 0 — Rapport

## A. Résumé

Le socle du back-office est en place : comptes `AdminUser`, journal `AuditLog`, session signée, permissions, environnement Nuitée, moteur `runAction`, et les quatre boutons d'écriture passent par ce moteur.

Les écritures Nuitée sont bloquées tant que `NUITEE_DRY_RUN` n'est pas exactement `false`. Cette valeur ne peut pas venir du navigateur.

La migration SQL pour une base vide est écrite. Elle n'a pas été appliquée : Docker n'est pas installé sur cette machine et PostgreSQL local est arrêté. Aucun déploiement, aucun commit, aucune écriture réelle vers Nuitée.

## Diagnostic (avant codage)

1. Next.js 16 App Router. Pages sous `/booking` et `/ops`. API sous `src/app/api`. Le middleware ne faisait que le routage d'hôte.
2. Prisma 7, provider `postgresql`, client dans `src/generated/prisma`. Aucune migration versionnée avant STEP 0. L'adaptateur utilise Postgres, ou SQLite si `DATABASE_URL` commence par `file:`.
3. `OpsEvent` existait déjà : modèle Prisma lié à `OpsTransaction`, plus un journal fichier `appendOpsEvent` dans `src/lib/booking/record.ts`.
4. `OpsTransaction` existait déjà, lié à `Agent`.
5. `nuiteeFetch` envoyait les écritures pour de vrai. Défaut `sandbox`. Hôtels `book.liteapi.travel/v3.0`, vols `api.liteapi.travel/v3.0`, vouchers `da.liteapi.travel` sans `/v3.0`.
6. `LITEAPI_API_KEY` pour sandbox. `LITEAPI_PROD_API_KEY` seulement si l'appelant passe `environment: "production"`. Le préfixe de clé n'est pas vérifié dans le code. `liteapiFetch` ne passait pas l'environnement.
7. Les quatre boutons étaient des server actions sans session, avec redirection après annulation.
8. `User` a un `passwordHash` et les rôles `OWNER | ADMIN | AGENT | CUSTOMER`. Aucun login, aucun cookie.
9. Annulations et vouchers ouverts. Le checkout accepte `environment` depuis le navigateur. `secretKey` est stocké sur `PrebookSession`.
10. Plan exécuté : `AdminUser`, `AuditLog`, migration, seed, login jose + bcryptjs, `runAction`, DRY_RUN dans le client, bandeau, `ActionButton`, page d'audit, migration des quatre boutons. `OpsEvent` et `OpsTransaction` inchangés.

Choix d'auth : **jose** pour le cookie de session et **bcryptjs** pour le mot de passe, parce que le dépôt n'avait pas Auth.js et qu'un module natif Argon2 aurait ajouté une compilation.

## B. Fichiers

### Créés

- `docker-compose.yml`
- `prisma/migrations/migration_lock.toml`
- `prisma/migrations/20261209170000_init/migration.sql`
- `prisma/seed.ts`
- `vitest.config.ts`
- `src/lib/auth/token.ts`
- `src/lib/auth/password.ts`
- `src/lib/auth/rate-limit.ts`
- `src/lib/auth/guard.ts`
- `src/lib/actions/permissions.ts`
- `src/lib/actions/types.ts`
- `src/lib/actions/runAction.ts`
- `src/lib/actions/http.ts`
- `src/lib/actions/runAction.test.ts`
- `src/lib/audit/mask.ts`
- `src/lib/audit/mask.test.ts`
- `src/lib/nuitee/environment.ts`
- `src/lib/nuitee/dry-run.test.ts`
- `src/components/actions/ActionButton.tsx`
- `src/components/EnvironmentBanner.tsx`
- `src/hooks/useAction.ts`
- `src/app/login/page.tsx`
- `src/app/api/auth/login/route.ts`
- `src/app/api/auth/logout/route.ts`
- `src/app/ops/audit/page.tsx`
- `src/app/ops/vouchers/voucher-actions.tsx`
- `src/app/api/ops/stays/[bookingId]/cancel/route.ts`
- `src/app/api/ops/flights/[bookingId]/cancel/route.ts`
- `STEP0_REPORT.md`

Le client Prisma généré a aussi reçu `src/generated/prisma/models/AdminUser.ts` et `AuditLog.ts`.

### Modifiés

- `prisma/schema.prisma` — `AdminUser`, `AuditLog`, enums. `OpsEvent` et `OpsTransaction` conservés.
- `prisma.config.ts` — commande de seed.
- `package.json`, `package-lock.json` — `jose`, `bcryptjs`, `vitest`, `@types/bcryptjs`.
- `.env.example` — placeholders uniquement.
- `src/lib/nuitee/client.ts` — DRY_RUN et identifiant de requête sur l'erreur.
- `src/lib/liteapi.ts` — environnement optionnel sur les écritures voucher.
- `src/middleware.ts` — session sur `/booking/office`, `/ops`, `/api/ops`, y compris en local.
- `src/app/booking/office/layout.tsx`, `src/app/ops/layout.tsx` — session, bandeau, déconnexion.
- `src/app/booking/office/stays/[bookingId]/page.tsx`
- `src/app/booking/office/flights/[bookingId]/page.tsx`
- `src/app/ops/vouchers/page.tsx`
- `src/app/api/ops/vouchers/route.ts`
- `src/app/api/ops/vouchers/[id]/status/route.ts`
- `src/app/api/ops/vouchers/[id]/route.ts` — le PUT existant exige `voucher.write` et un environnement connu, pour ne pas contourner l'admin.
- Fichiers générés Prisma régénérés.

### Supprimés

Aucun.

## C. Architecture

Session : JWT HS256 dans le cookie `alya_office_session`, 8 heures, `httpOnly`, `SameSite=lax`, `Secure` seulement en production. Le middleware renouvelle le cookie s'il reste moins de 2 heures. Le rôle effectif est relu en base (`active` inclus) dans les layouts et dans `runAction`. Le middleware Next.js ne peut pas interroger Prisma ; il ne vérifie que la signature.

Permissions centralisées dans `src/lib/actions/permissions.ts` :

| Rôle | Droits |
| --- | --- |
| AGENT | lecture |
| SUPERVISOR | lecture, annulation séjour et billet, audit |
| ADMIN | droits SUPERVISOR, vouchers, gestion des utilisateurs (constante seulement, pas d'écran) |

`getNuiteeEnvironment()` lit `LITEAPI_ENV`. Toute autre valeur, ou une clé manquante pour l'environnement déclaré, donne `UNKNOWN` et `runAction` refuse l'écriture. Pas de repli vers la production.

`runAction` : session, permission, environnement, confirmation `confirmText === targetId` en production, verrou `pg_advisory_xact_lock` puis ligne `PENDING` (les PENDING de plus de 60 secondes ne bloquent plus), exécution, puis `SUCCESS`, `FAILED` ou `DRY_RUN`. Si l'insert d'audit échoue, l'action n'est pas exécutée. Les snapshots passent par `maskSnapshot`. Une annulation de séjour ou de billet appelle aussi `appendOpsEvent`.

Le bandeau des layouts `/booking/office` et `/ops` appelle `getNuiteeEnvironment()` et `isNuiteeDryRun()` côté serveur. Production est rouge. UNKNOWN indique que les écritures sont bloquées. La simulation est affichée quand le drapeau serveur est actif.

## D. Base de données

Modèles ajoutés : `AdminUser`, `AuditLog`. Index d'audit : `(targetType, targetId)`, `createdAt`, `actorId`.

Migration : `prisma/migrations/20261209170000_init/migration.sql`, produite par `prisma migrate diff --from-empty`. C'est la première migration du dépôt : elle crée aussi les tables déjà présentes dans le schéma, pour une base vide.

Seed : `prisma/seed.ts`. Refuse de démarrer sans `ADMIN_EMAIL` et `ADMIN_PASSWORD` (12 caractères minimum). Hash bcrypt 12 tours. Si l'e-mail existe déjà, le mot de passe n'est pas réécrit. Aucun mot de passe par défaut.

Application réelle de la migration : **non exécutée**. `docker` est absent du PATH. Aucun fichier `.env` n'est présent. PostgreSQL local n'a pas été démarré.

## E. Nuitée

| Famille | URL constatée dans le code | Clé utilisée par une écriture du back-office |
| --- | --- | --- |
| Annulation séjour | `PUT https://book.liteapi.travel/v3.0/bookings/{id}` | `LITEAPI_API_KEY` si `LITEAPI_ENV=sandbox`, `LITEAPI_PROD_API_KEY` si `production` |
| Annulation billet | `POST https://api.liteapi.travel/v3.0/flights/bookings/{id}/cancellations` | idem |
| Vouchers | `https://da.liteapi.travel/vouchers` (sans `/v3.0`) | idem, via `liteapiFetch` quand l'action passe l'environnement |

Les hôtes ne distinguent pas sandbox et production. Le code ne vérifie pas le préfixe `sand_` ou `prod_`. `LITEAPI_ENV` est donc obligatoire. S'il manque, l'environnement est `UNKNOWN` et `runAction` n'appelle pas Nuitée.

Les lectures existantes qui n'ont pas reçu d'environnement (liste des séjours, liste des vouchers) continuent d'utiliser le défaut du client, c'est-à-dire la clé sandbox. Ce n'est pas un repli d'écriture vers la production.

Aucune clé complète n'est écrite ici.

## F. Quatre boutons

1. Séjour : `src/app/booking/office/stays/[bookingId]/page.tsx` rend `ActionButton` vers `POST /api/ops/stays/{id}/cancel`, qui appelle `runAction` avec `booking.cancel`. La pénalité affichée est « Pénalité inconnue » quand `policies` est vide. Pas de redirection après succès.
2. Billet : `src/app/booking/office/flights/[bookingId]/page.tsx` garde la case à cocher dans `ActionButton` et appelle `POST /api/ops/flights/{id}/cancel`. Le serveur exige `confirm: "yes"`.
3. Création de voucher : `src/app/ops/vouchers/voucher-actions.tsx` poste vers `POST /api/ops/vouchers`. Le statut envoyé au moteur est forcé à `inactive`. Permission `voucher.write`.
4. Activation / désactivation : `PUT /api/ops/vouchers/{id}/status` via `runAction`. Le snapshot `after` contient le statut précédent et le nouveau.

## G. Tests

Commande : `npx vitest run`

Résultat du 9 décembre 2026, 17:03 :

```
Test Files  3 passed (3)
Tests  14 passed (14)
```

`npx tsc --noEmit` : exit 0.

`npx eslint` sur les fichiers STEP 0 : exit 0, aucune sortie.

Couverture des cas demandés :

| Cas | Test |
| --- | --- |
| AGENT ne peut pas annuler, pas d'exécution, DENIED | `refuses an agent cancellation without calling the action` |
| Deux clics, une exécution | `runs one of two concurrent clicks` |
| Erreur Nuitée 404, `ok: false`, FAILED | `records a Nuitee failure without throwing` |
| Échec d'écriture d'audit, pas d'exécution | `does not execute when the pending audit row cannot be written` |
| Production sans le bon `confirmText` | `refuses production without the target id` |
| Pas de secret dans le snapshot ni dans les sources navigateur listées | `stores no secrets in the before snapshot`, `mask.test.ts` |
| UNKNOWN refuse | `refuses an unknown environment` |
| DRY_RUN n'appelle pas `fetch` ; `false` l'appelle | `dry-run.test.ts` |
| ADMIN peut créer un voucher, AGENT non | `lets an admin create a voucher and refuses an agent` |
| Session absente : 401 | `returns 401 when the session is missing` |
| PENDING de plus de 60 s | `allows a new action after a pending row expires` |

Le test de double clic simule le verrou dans le mock de `$transaction`, parce que PostgreSQL n'était pas démarré. Le code de production appelle `pg_advisory_xact_lock` dans cette transaction. Ce verrou n'a pas été exécuté sur un vrai Postgres.

## H. Critères

| Critère | Résultat | Preuve |
| --- | --- | --- |
| 1. Protection sans connexion | OUI pour `runAction` | Test `returns 401 when the session is missing`. La redirection des pages est dans le middleware et `requirePageUser`. Elle n'a pas été exercée par un navigateur. |
| 2. AGENT incapable d'annuler | OUI | Test agent : `executed === 0`, ligne `DENIED`. |
| 3. Quatre boutons sur `runAction` | OUI | Les quatre écrans appellent les routes qui appellent `runAction` (section F). |
| 4. Audit de chaque action | OUI | Les tests créent des lignes `DENIED`, `FAILED` et `DRY_RUN`. Les quatre routes passent par `runAction`. |
| 5. Erreur visible et double clic bloqué | OUI côté serveur | Test des deux appels concurrents. `ActionButton` garde l'erreur dans son état et ne redirige pas. Pas d'essai navigateur. |
| 6. Bandeau fiable | OUI pour la source | `EnvironmentBanner` lit `getNuiteeEnvironment()` sur le serveur. Pas de capture d'écran. |
| 7. Aucun secret dans le navigateur ou les logs d'audit | OUI | `mask.test.ts` et le snapshot du test `runAction`. |
| 8. Tests et migration sur base vide | NON VÉRIFIÉ pour la migration | 14 tests passés. La migration n'a pas été appliquée : Docker absent, Postgres arrêté. |

## I. Risques non traités

- Le checkout public `POST /api/checkout/book` accepte encore `environment` dans le corps envoyé par le navigateur. Non modifié, comme demandé.
- `PrebookSession.secretKey` reste stocké. Le checkout n'a pas été réécrit.
- `liteapiFetch` masque encore le corps avant l'envoi (`redact`). Comportement préexistant, laissé tel quel.
- Tant que `NUITEE_DRY_RUN` n'est pas `false`, le client commun simule aussi les écritures du checkout public, parce que le blocage est dans `nuiteeFetch`. Le fichier de checkout n'a pas été modifié. Avec `NUITEE_DRY_RUN=false`, le checkout retrouve son comportement précédent.
- `PUT /api/ops/vouchers/{id}` n'est pas un des quatre boutons. Il est maintenant refusé sans la permission voucher et sans environnement connu, mais il n'a pas le verrou `PENDING` de `runAction`.
- `POST /api/ops/hotels/book` et `POST /api/ops/flights/book` exigent une session via le middleware. Ils n'utilisent pas `runAction`. En DRY_RUN le client ne les envoie pas. Hors périmètre fonctionnel.
- Les lectures du back-office (liste des séjours, liste des vouchers) utilisent encore la clé sandbox par défaut du client.
- Pas d'écran de gestion des utilisateurs. La permission `users.manage` existe seulement dans la table des droits.
- Next.js 16 signale que le fichier `middleware` est déprécié au profit de `proxy`. Le projet utilisait déjà `middleware.ts`. La session est aussi vérifiée dans les layouts et les handlers.
- Le verrou anti-double-envoi n'a pas été prouvé sur un PostgreSQL réel.

## J. Commandes

Docker n'est pas installé ici. Les commandes ci-dessous sont celles à lancer sur une machine qui a Docker.

```powershell
# 1. Mot de passe local, non commité
$env:POSTGRES_PASSWORD = "un-mot-de-passe-local"
$env:POSTGRES_USER = "booking"
$env:POSTGRES_DB = "booking"

# 2. PostgreSQL
docker compose up -d

# 3. Dépendances
npm install

# 4. .env à partir de .env.example
#    DATABASE_URL=postgresql://booking:<le même mot de passe>@localhost:5432/booking
#    LITEAPI_ENV=sandbox
#    NUITEE_DRY_RUN=true
#    AUTH_SECRET=<au moins 32 caractères>
#    ADMIN_EMAIL=
#    ADMIN_PASSWORD=<au moins 12 caractères>
#    Ne pas mettre de vraie clé de production dans un fichier commité.

# 5. Migration sur la base locale vide
npx prisma migrate deploy

# 6. Seed
npm run db:seed

# 7. Serveur
npm run dev

# 8. Tests
npx vitest run
npx tsc --noEmit

# 9. Arrêt de PostgreSQL, sans supprimer le volume
docker compose stop
```

Ne pas lancer `docker compose down -v` : cela efface le volume.

## K. État de sécurité

Les écritures réelles vers Nuitée sont bloquées.

`isNuiteeDryRun()` est vrai pour toute valeur autre que la chaîne exacte `false`. Le test `does not send a write when the flag is on, even if the body asks for a real call` montre que `fetch` n'est pas appelé. Aucun paramètre de requête ne peut changer ce drapeau.
