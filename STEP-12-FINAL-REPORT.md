# STEP 12 — Rapport final

Date : 2026-12-10. Dépôt `alyatrip-booking`, racine `C:\Users\asus\Downloads\NUITEE API\nuitee-docs`, branche `main`, remote `booking` vers `https://github.com/Amaainf/alyatrip-booking.git`. Aucun commit, aucun push, aucun déploiement, aucune migration Hostinger. `DRY_RUN` est resté actif. Aucun secret n'est recopié ici.

## Moteur testé

Docker n'est pas installé. Une MariaDB portable a été extraite dans le dossier temporaire du système, liée à `127.0.0.1:3307`, base `alyatrip_step12`, sans réutiliser PostgreSQL.

| Élément | Valeur |
| --- | --- |
| Serveur | `11.4.8-MariaDB` |
| Jeu de caractères | `utf8mb4` |
| Prisma | `7.10.1` |
| Adaptateur | `@prisma/adapter-mariadb` `7.10.1` |
| Pilote | `mariadb` `3.5.4` |
| Client généré | `src/generated/prisma-mariadb`, Prisma Client 7.10.1 |
| Client PostgreSQL | `src/generated/prisma`, inchangé comme client de référence |

Le script `build` génère les deux clients. Le serveur de développement n'a pas été reconstruit.

## Sélection du client

`driverFor` envoie une URL `mysql://` ou `mariadb://` au client MariaDB, et une URL `postgresql://` au client PostgreSQL. Chaque constructeur refuse l'autre URL avant toute connexion. Le test unitaire couvre ce refus. `DATABASE_URL` n'est pas journalisée.

## Migration

`prisma/mariadb/migrations/0001_init/migration.sql` a été appliquée uniquement à la base de test. Les migrations PostgreSQL n'ont pas été rejouées.

| Contrôle | Résultat |
| --- | --- |
| Connexion | Réussie |
| `OfficeDocument.createdAt` | `datetime`, précision 3 |
| `requestPayload` | `longtext` |
| `OfficeDocument.body` | Déclaré `JSON`. MariaDB 11.4 le rapporte comme `longtext`, son implémentation du JSON. Les factures ont été écrites et relues |
| Texte | `Séjour à l'hôtel — رحلة` relu à l'identique |
| Clé étrangère | Un paiement vers une réservation absente est refusé |
| PostgreSQL local | Non modifié |

## Concurrence, mesurée sur MariaDB 11.4.8

| Test | Résultat |
| --- | --- |
| 12 factures simultanées | 12 numéros distincts, format `AT-AAAA-0000` |
| Rollback | Un incrément annulé par une exception ne change pas le compteur |
| Deux rétrogradations d'ADMIN | Un seul des deux appels réussit. Un ADMIN actif reste parmi les deux comptes |
| Auto-rétrogradation | Refusée |
| Verrou après exception | `GET_LOCK` suivant obtenu (`1`), donc `RELEASE_LOCK` a tourné |
| Déconnexion du client qui tenait le verrou | Le verrou suivant est obtenu (`1`) |
| Invitation | Une seule des deux acceptations simultanées réussit |
| Invitation expirée | Refusée |
| Jeton invalide | Refusé |
| Mot de passe | Hash bcrypt stocké, distinct du mot de passe, vérification positive |
| Audit | Ligne `DRY_RUN` écrite puis relue |
| Écriture fournisseur | `isNuiteeDryRun()` vrai. Aucun appel d'écriture |

## Précision financière

Les montants Prisma restent des `Float`. Ils n'ont pas été convertis. Une table d'essai MariaDB a comparé les deux formes :

| Opération | `DECIMAL(14,2)` | `DOUBLE` |
| --- | --- | --- |
| `0.10 + 0.10 + 0.10` | `0.30` | `0.30000000000000004` |
| `19.99 * 3` | `59.97` | Non utilisé pour les montants métier |

Champs concernés par un futur `DECIMAL(14,2)` : prix de pré-réservation, total, taxes, frais, paiement, remboursement, valeur de bon utilisée et totale. `commissionPct` et `rating` restent des flottants : ce ne sont pas des montants.

Prisma renverrait ces décimaux comme objets `Decimal`, pas comme des nombres. Les lecteurs et le JSON devront être adaptés dans la même migration. Aucune règle d'arrondi n'a été ajoutée. Les données PostgreSQL existantes n'ont pas été réécrites.

## Régression PostgreSQL

| Suite | Résultat |
| --- | --- |
| Moteur et refus d'URL | 5 tests, passés |
| `runAction` | 10 tests, passés |
| `DRY_RUN` | 4 tests, passés |
| Factures, dernier ADMIN, invitation | 3 tests, passés sur la base PostgreSQL locale |
| `tsc --noEmit` | 0 erreur |
| ESLint des fichiers touchés | 0 erreur |
| Build | Non lancé. `next dev` occupe `.next`. Le script de build n'a pas de dossier de sortie séparé |

Les modules bureau, auth, documents, audit et invitations passent par `@/lib/prisma`. Le SQL brut PostgreSQL ne s'exécute que si l'URL n'est pas MySQL. Aucune donnée fournisseur n'a été remplacée.

## Blocages

- La base Hostinger n'a pas été créée ni migrée.
- Les montants métier sont encore des flottants.
- Le build de production n'a pas été exécuté.
- Le serveur de test a été arrêté. Le fichier de mot de passe temporaire a été supprimé.

## Verdict

MariaDB validée localement.

Pas prête pour un déploiement Hostinger TEST : il reste à appliquer la migration MariaDB sur une base Hostinger vide, à lancer le build qui génère les deux clients, et à décider de la migration `DECIMAL` avant de réécrire les montants.
