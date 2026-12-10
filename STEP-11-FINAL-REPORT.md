# STEP 11 — Rapport final

Date : 2026-12-10. Dépôt `C:\Users\asus\Downloads\NUITEE API\nuitee-docs`, paquet `alyatrip-booking`, branche `main`, remote `booking` vers `https://github.com/Amaainf/alyatrip-booking.git`. Aucun commit, aucun push, aucun déploiement, aucune migration distante, aucune écriture fournisseur. `DRY_RUN` reste actif.

## Architecture des deux environnements

| | PostgreSQL (référence) | MariaDB (Hostinger) |
| --- | --- | --- |
| Schéma | `prisma/schema.prisma`, provider `postgresql` | `prisma/mariadb/schema.prisma`, provider `mysql` |
| Client généré | `src/generated/prisma` | `src/generated/prisma-mariadb` (non généré dans cette étape) |
| Migrations | `prisma/migrations` | `prisma/mariadb/migrations/0001_init/migration.sql` |
| URL | `postgresql://` sur `localhost` | absente. Aucun serveur MariaDB local |
| Moteur installé | Prisma 7.10.1, adaptateur `pg` | Adaptateur MariaDB non installé |

Les deux schémas ont été validés par `prisma validate`. Le fichier MariaDB est produit par `node prisma/mariadb/sync-schema.mjs`. Les charges utiles marquées `payload` y deviennent `LongText`. Le charset du SQL est `utf8mb4`. Les dates sont `DATETIME(3)`. Les montants restent `DOUBLE`, comme le `Float` PostgreSQL.

Ne pas rejouer `prisma/migrations` sur MariaDB. Ne pas rejouer `prisma/mariadb/migrations` sur PostgreSQL. La base PostgreSQL locale n'a pas été migrée ni recréée.

## Fichiers

| Fichier | Rôle |
| --- | --- |
| `src/lib/db/dialect.ts` | Choix du moteur, numéro `AT-AAAA-0000`, `GET_LOCK` / `RELEASE_LOCK` |
| `src/lib/db/dialect.test.ts` | Texte SQL et libération du verrou sur un faux client |
| `src/lib/auth/users.ts` | Dernier ADMIN : verrou Postgres inchangé, branche MariaDB |
| `src/lib/actions/runAction.ts` | Même partage pour l'audit |
| `src/lib/booking/doc-store.ts` | Compteur : `ON CONFLICT` ou `ON DUPLICATE KEY UPDATE` |
| `prisma/schema.prisma` | `@db.Text` sur les textes longs. Provider inchangé |
| `prisma/mariadb/schema.prisma` | Copie `mysql` |
| `prisma/mariadb/sync-schema.mjs` | Recopie contrôlée |
| `prisma/mariadb/migrations/0001_init/migration.sql` | SQL MariaDB seul, `utf8mb4` |
| `.env.example` | Les deux URL sont commentées. Aucun secret |

Le client actif reste celui de PostgreSQL. Une URL `mysql://` avec ce client enverrait encore des paramètres PostgreSQL. Le basculement exige une génération du second client et l'adaptateur `@prisma/adapter-mariadb`. Ce paquet n'a pas été installé, faute de serveur pour le prouver.

## Compatibilité MariaDB

Partielle, non prouvée sur un serveur.

| Point | État |
| --- | --- |
| Schéma et migration SQL | Générés et validés. Non appliqués |
| `VARCHAR(191)` sur les charges | Évité : `LONGTEXT` pour les payloads, `JSON` pour les documents et l'audit |
| Factures | `INSERT ... ON DUPLICATE KEY UPDATE value = value + 1`, puis `SELECT` dans la même transaction. Pas de `LAST_INSERT_ID` : la table n'a pas d'auto-incrément |
| Dernier ADMIN | `GET_LOCK('alya-last-admin', 10)` puis `RELEASE_LOCK` dans un `finally` si le verrou a été pris. Le refus ne libère pas un verrou non détenu |
| Actions | Nom de verrou `alya-` + 32 caractères d'empreinte, sous la limite de 64 |
| Invitations, documents, audit | Mêmes tables. Pas de syntaxe `ON CONFLICT` ni `pg_advisory_xact_lock` sur cette branche |
| Arabe et français | `utf8mb4_unicode_ci` dans le SQL. Non exécuté |
| Fuseau | L'application écrit en UTC. Le serveur Hostinger doit rester en UTC |

`GET_LOCK` est un verrou de session, pas de transaction. Il est pris et rendu dans le même callback Prisma, donc sur la connexion de la transaction. S'il n'est pas rendu, la connexion remise au pool garderait le verrou. Le `finally` couvre l'erreur applicative. Une coupure de connexion libère le verrou côté serveur. Ce comportement n'a pas été observé sur MariaDB.

## Tests MariaDB

Non exécutés. `docker` est absent. Aucun binaire `mysql` ou `mariadb`, aucun service de ce nom.

Impossible de prouver ici : connexion Prisma, écriture, 12 factures simultanées, deux rétrogradations d'ADMIN, invitation, audit, persistance. Un test PostgreSQL ne remplace pas ces preuves.

Le test unitaire du verrou utilise un faux client. Il vérifie que `RELEASE_LOCK` part après une erreur, et qu'il ne part pas si `GET_LOCK` rend 0. Ce n'est pas une base MariaDB.

## Tests PostgreSQL

Exécutés après la branche, sur la base locale :

| Test | Résultat |
| --- | --- |
| `dialect.test.ts` | 5 tests, passés |
| `runAction.test.ts` | 10 tests, passés |
| `step8.test.ts` | 7 tests, passés |
| `step9.test.ts` | 12 numéros de facture distincts, un ADMIN conservé sur deux rétrogradations, invitation à usage unique. Passés |
| `tsc --noEmit` | 0 erreur |
| ESLint des fichiers touchés | 0 erreur |
| `prisma validate` des deux schémas | valides |
| Build de production | Non lancé. `next dev` occupe `.next`. Pas de dossier de build séparé sans modifier `next.config.ts` sous le serveur |

## Pages

| Page | Cette étape |
| --- | --- |
| Séjours | 1440, 1366, 1024, 768, 390 : pas de débordement de page. 360 non mesuré |
| Vols | 360 : 9 lignes, pas de débordement |
| Menu réduit | Après navigation, largeur 76 px et `sessionStorage` = `narrow`. Remis à `wide` ensuite |
| 1366, 1024, 768, 390 sur les autres pages | Non mesurés |
| Bons, matching, prix, analytique | Non réécrits. Les règles métier existantes restent |
| `prefers-reduced-motion` | La règle CSS existe. Le navigateur n'était pas en mode réduit (`false`) |

## Risques

- Le client généré est encore PostgreSQL. Déployer ce build sur MariaDB échoue.
- Les 12 factures et le dernier ADMIN MariaDB ne sont pas prouvés.
- `GET_LOCK` peut rester sur une connexion de pool si le processus meurt entre la prise et le `finally`.
- `TEXT` MariaDB est limité à 64 Ko pour les messages d'erreur. Les payloads passent en `LONGTEXT`.
- Les montants `DOUBLE` ne sont pas des décimaux exacts, comme aujourd'hui.
- `@db.Text` est ajouté au schéma PostgreSQL. Aucune migration PostgreSQL n'a été créée ni appliquée. Les colonnes locales sont déjà du texte.

## Plan Hostinger TEST

1. Créer une base MariaDB vide, hors production. Ne pas y importer les migrations PostgreSQL.
2. Appliquer uniquement `prisma/mariadb/migrations/0001_init/migration.sql`.
3. Installer `@prisma/adapter-mariadb`, générer `prisma/mariadb/schema.prisma`, brancher le client si l'URL commence par `mysql:`.
4. Rejouer sur cette base : 12 factures concurrentes, deux rétrogradations du dernier ADMIN, une invitation expirée et une invitation déjà utilisée.
5. Exporter PostgreSQL vers MariaDB seulement après ce vert, en UTF-8, sans copier de secrets dans un dépôt. Ne pas additionner les devises pendant la reprise.
6. Garder `DRY_RUN`. Ne pas pointer le trafic tant que l'étape 4 n'est pas verte.

## Verdict

Non prêt.

La voie MariaDB est écrite et le PostgreSQL local fonctionne encore. Le déploiement Hostinger TEST attend une base MariaDB réelle et les tests qui n'ont pas pu tourner ici.
