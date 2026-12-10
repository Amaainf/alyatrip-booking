# STEP 2 — Supplier Management & Matching

Périmètre : dépôt local uniquement. STEP 0 et STEP 1 sont conservés. Aucun commit, push, merge, déploiement, migration, ni écriture réelle chez Nuitée.

## 1. Résumé exécutif

L'espace Matching du back-office lit les contrats Nuitée réellement décrits : partenaires, correspondances de chambres par hôtel, profil de score, statut et résultat d'un job déjà identifié. Les chemins courts `GET /partners`, `GET /matches` et `GET /scoring-profile` n'existent pas. Aucune liste globale de correspondances ni d'historique de jobs n'est simulée.

La seule écriture branchée est `PUT /rooms/match/async/scoring-profile`. Elle passe par `runAction`, la permission `match.write` (ADMIN), `assertStep1Write` (sandbox + DRY_RUN) et n'est acceptée que si le corps renvoyé est une simulation. Nuitée ne reçoit pas cet appel tant que `NUITEE_DRY_RUN` n'est pas exactement `false`.

Les lectures fournisseur, le navigateur avec session, et la persistance réelle du profil restent non vérifiés. STEP 2 est **partiellement terminé**.

## 2. Diagnostic initial

STEP 0 fournit la session, `runAction`, `AuditLog` et le bandeau d'environnement. STEP 1 fournit `pageSlice`, `assertStep1Write`, `isSimulatedNuiteeBody` et l'écran Matching déjà présent dans `WorkScreens.tsx`. Le schéma Prisma n'a pas été modifié.

Contrats lus dans le catalogue Nuitée (mode wiring, sans appel live) :

| Chemin demandé | Contrat réel |
| --- | --- |
| `GET /partners` | absent. Le chemin est `GET /hotels/match/partners`, sans paramètre de page ni de détail. |
| `GET /matches` | absent. Le chemin est `GET /rooms/match/async/matches/{hotelId}`. `hotelId` est obligatoire. |
| `GET /scoring-profile` | absent. Le chemin est `GET /rooms/match/async/scoring-profile`. |
| Statut de job | `GET /hotels/match/async/jobs/{jobId}/status` (UUID). Résultat : `GET /hotels/match/async/jobs/{jobId}`. Chambre : `GET /rooms/match/async/jobs/{jobId}`. |
| Écriture de profil | `PUT /rooms/match/async/scoring-profile`. Remplacement : `weights`, `softened` (`access`, `outdoor_negated`, `bed_count`, `bedrooms`), `autoThreshold` de 0,90 à 1,00. |

Les corps de réponse ne sont pas dans le catalogue. L'interface n'affiche que les champs scalaires réellement présents. Aucun score n'est calculé localement et présenté comme un score Nuitée.

Existent aussi, et ne sont pas branchés : lancement de job (`POST /hotels/match/async`, `POST /rooms/match`, `POST /rooms/match/async`), création de partenaire avec id, aperçu du profil, suppressions de correspondances et du profil. Un lancement en DRY_RUN ne produirait pas d'identifiant réel. Les suppressions ne sont pas proposées.

## 3. Module fournisseurs

`/booking/office/matching` charge `GET /hotels/match/partners`.

- Liste : nom, id, nombre de correspondances et statut seulement s'ils sont dans la charge utile.
- Détail `/booking/office/matching/partners/{key}` : recherche dans cette même liste. Il n'y a pas d'endpoint de détail.
- Recherche par nom ou id, filtre de statut, pages de 10, 20 ou 50.
- La pagination est une découpe serveur. L'API n'a pas de paramètre de page. Le texte de la page le dit.
- Erreur fournisseur affichée telle que renvoyée. Liste vide : « Aucun partenaire sur cette page. »
- Pas de création, modification ni suppression.

## 4. Module matching

`/booking/office/matching/matches` exige un `hotelId`, puis appelle `GET /rooms/match/async/matches/{hotelId}`.

- Liste et champs renvoyés, filtre texte, pages de 20 (découpe serveur, pas de page native).
- Score affiché uniquement depuis `score`, `confidenceScore` ou `matchScore`.
- Bande (exacte, probable, faible, absente) uniquement si le champ `confidence`, `matchType`, `quality`, `band`, `level` ou `matchQuality` est présent. Un nombre n'est jamais converti en bande.
- Divergence seulement quand les deux côtés d'une paire connue existent et diffèrent. Un côté manquant n'est pas une divergence.
- Sans `hotelId` : demande de l'identifiant. Pas de liste globale inventée.

## 5. Matching asynchrone

`/booking/office/matching/jobs` consulte un job dont l'identifiant est saisi.

- Hôtel : statut, puis résultat CSV ou texte seulement quand le statut n'est plus en cours.
- Chambre : statut et charge utile du même appel.
- UUID invalide : message d'erreur, aucun appel.
- Sans identifiant : « L'API ne fournit pas d'historique. »
- Actualisation manuelle par le formulaire GET.
- Polling client vers `GET /api/ops/matching/jobs/{jobId}` tant que le statut est `pending`, `processing`, `running`, `queued` ou `in_progress`.
- Arrêt sur `done`, `success`, `succeeded`, `failed`, `error`, `completed`, `cancelled`, `canceled`, sur un statut vide ou inconnu, après 6 lectures, ou sur une erreur réseau. Le délai est `min(2000 × tentative, 10000)` ms.
- Erreur réseau : « Réseau indisponible. Utilisez Actualiser. »

## 6. Scoring profile

`/booking/office/matching/scoring` affiche les poids, `softened` et `autoThreshold` renvoyés. Chaque champ absent est nommé (« Aucun poids renvoyé. », « La liste softened est absente. », « autoThreshold est absent. »). L'erreur fournisseur est affichée.

Le formulaire d'enregistrement n'apparaît que pour un ADMIN, et seulement si des poids ont été renvoyés, afin de ne pas remplacer le profil par des valeurs par défaut inventées. Il renvoie ces poids, les valeurs `softened` de l'énumération officielle, et le seuil s'il est présent. Le bouton dit « Enregistrer la simulation ». Hors sandbox ou hors DRY_RUN, `assertStep1Write` refuse l'appel. Une réponse qui n'est pas simulée est rejetée et n'est pas présentée comme enregistrée.

## 7. Endpoints réellement utilisés

Lectures :

- `GET /hotels/match/partners`
- `GET /rooms/match/async/matches/{hotelId}`
- `GET /rooms/match/async/scoring-profile`
- `GET /hotels/match/async/jobs/{jobId}/status`
- `GET /hotels/match/async/jobs/{jobId}`
- `GET /rooms/match/async/jobs/{jobId}`

Écriture, simulée uniquement :

- `PUT /rooms/match/async/scoring-profile` via `POST /api/ops/matching/scoring`

Hôtes inchangés : matching sur `https://api.liteapi.travel/v3.0`. Aucun autre chemin de matching n'est appelé.

## 8. Fichiers créés et modifiés

Créés :

- `src/lib/booking/matching.ts`
- `src/lib/booking/matching.test.ts`
- `src/components/booking/office/MatchNav.tsx`
- `src/components/booking/office/ScoringForm.tsx`
- `src/components/booking/office/JobPoll.tsx`
- `src/app/api/ops/matching/jobs/[jobId]/route.ts`
- `src/app/api/ops/matching/scoring/route.ts`
- `src/app/booking/office/matching/page.tsx`
- `src/app/booking/office/matching/loading.tsx`
- `src/app/booking/office/matching/partners/[key]/page.tsx`
- `src/app/booking/office/matching/matches/page.tsx`
- `src/app/booking/office/matching/matches/loading.tsx`
- `src/app/booking/office/matching/scoring/page.tsx`
- `src/app/booking/office/matching/scoring/loading.tsx`
- `src/app/booking/office/matching/jobs/page.tsx`
- `src/app/booking/office/matching/jobs/loading.tsx`
- `STEP2_REPORT.md`

Modifiés :

- `src/lib/actions/permissions.ts` — permission `match.write`, accordée à ADMIN seulement.
- `src/lib/actions/runAction.test.ts` — le superviseur simulé n'a pas `match.write`.
- `src/lib/booking/office-tools.ts` — `loadHotelJobResult`, `loadRoomJob`.
- `src/lib/booking/endpoint-map.ts` — le groupe Matching ouvre `/booking/office/matching`.
- `src/components/booking/office/WorkScreens.tsx` — lien de navigation sur l'écran existant, qui reste dans le fichier.

`/booking/office/map/match` redirige vers le nouvel espace parce que le groupe a une route `live`. L'ancien écran n'est pas supprimé.

## 9. Permissions et sécurité

- Les pages office passent par la session déjà exigée par le middleware et `requirePageUser`.
- `GET /api/ops/matching/jobs/{jobId}` exige `office.read`. Un identifiant qui n'est pas un UUID est refusé en 400. L'erreur fournisseur est renvoyée en 502, sans corps inventé.
- `POST /api/ops/matching/scoring` passe par `runAction` : permission `match.write`, validation Zod, relecture du rôle en base, journal `AuditLog` (`match.scoring`, cible `MATCH` / `scoring-profile`), `assertStep1Write`, puis `nuiteeFetch` en sandbox. Le moteur existant masque les secrets du snapshot.
- AGENT et SUPERVISOR ne peuvent pas enregistrer le profil. Un AGENT peut lire l'office.
- Aucune donnée d'un autre partenaire n'est affichée sur une fiche : `findPartner` ne retient que la clé ou le nom demandé.
- DRY_RUN court-circuite PUT/POST/PATCH/DELETE dans `nuiteeFetch` avant `fetch`, sauf si `NUITEE_DRY_RUN` vaut exactement `false`. Ce comportement est celui de STEP 0 et n'a pas été relâché.

## 10. Tests avec résultats exacts

`npm test` — 9 décembre 2026, 17:44:24 — **36/36 passés**, 6 fichiers, durée 1,71 s.

`src/lib/booking/matching.test.ts` (9) :

- erreur fournisseur `NuiteeApiError` → `{ ok: false, error: "service down" }`, sans partenaires inventés ;
- liste de partenaires et charge vide ;
- filtre et isolation : la clé `a` ne renvoie pas le partenaire `b` ;
- score `0.99` affiché, bande vide, divergence seulement si les deux noms existent ;
- bande `exact` conservée quand le champ est présent ; liste de matches vide ;
- profil absent et profil renvoyé ;
- corps PUT limité aux champs fournis, `softened` filtré sur l'énumération ;
- polling vrai pour `processing`, faux pour `done`, `failed`, un statut inconnu et à la 6e tentative ; délai borné à 10 s ;
- `match.write` faux pour AGENT et SUPERVISOR, vrai pour ADMIN ; `office.read` vrai pour AGENT.

Déjà couverts et réexécutés dans le même `npm test` :

- `src/lib/nuitee/dry-run.test.ts` (2) : aucune écriture HTTP quand le drapeau est actif ; envoi seulement si le drapeau serveur vaut exactement `false`.
- `src/lib/booking/step1.test.ts` (11) : `assertStep1Write` bloque une écriture réelle ou de production.
- `src/lib/actions/runAction.test.ts` (10) : refus sans permission, journal, échec si l'insert d'audit échoue, secrets absents du snapshot.

`npx tsc --noEmit` — code 0, après l'ajout du test d'erreur fournisseur.

ESLint ciblé sur les fichiers STEP 2 — code 0. Relancé sur `matching.test.ts` après le dernier test — code 0.

`npm run lint` (projet entier) — code 1. **8 erreurs** `react-hooks/set-state-in-effect` et **1 avertissement** `formatPrice` inutilisé, tous dans `src/components/booking/` (checkout public, commit antérieur `385c056`). Aucun fichier STEP 2. Non corrigé, comme en STEP 1.

`npm run build` — code 0. Next.js 16.5.1, compilation 4,8 s, TypeScript 11,3 s. Routes dynamiques présentes : `/booking/office/matching`, `.../partners/[key]`, `.../matches`, `.../scoring`, `.../jobs`, `/api/ops/matching/jobs/[jobId]`, `/api/ops/matching/scoring`.

Navigateur : **non vérifié**. Pas de session office ni de base locale exercée dans cette étape. Les lectures Nuitée live : **non vérifiées**. Aucun appel réel n'a été lancé pour produire ce rapport.

## 11. Limitations API

- Pas de `GET /partners`, `GET /matches`, `GET /scoring-profile`.
- Pas de pagination native des partenaires ni des correspondances.
- Pas de fiche partenaire séparée.
- Pas de liste de correspondances sans `hotelId`.
- Pas de liste de jobs. Seul un UUID fourni est consultable.
- Le contrat de statut ne publie pas d'énumération. Un statut hors des ensembles connus arrête le polling.
- Les corps de réponse ne sont pas spécifiés. Les champs absents restent absents.
- Le PUT de profil est un remplacement. Sans poids renvoyés, le formulaire n'est pas proposé.
- Lancer un job ou supprimer des correspondances créerait un effet fournisseur. Ces endpoints ne sont pas exposés.

## 12. Fonctionnalités PARTIAL ou BLOCKED

| Fonction | État |
| --- | --- |
| Liste, filtre, page et fiche partenaire à partir de la liste | PASS en local. Lecture live NON VÉRIFIÉE. |
| CRUD partenaire | BLOCKED. Aucun endpoint de création, modification ou suppression. |
| Correspondances, score, bande, divergences | PASS en local sur charge utile. Lecture live NON VÉRIFIÉE. Liste globale BLOCKED. |
| Profil de score en lecture | PASS en local. Lecture live NON VÉRIFIÉE. |
| Enregistrement du profil | PARTIAL. Chemin ADMIN + sandbox + DRY_RUN + AuditLog. Nuitée n'enregistre rien. |
| Job par identifiant, polling, arrêt | PASS en local. Lecture live NON VÉRIFIÉE. Historique BLOCKED. |
| Lancement et suppression de jobs ou de matches | BLOCKED. Endpoints non branchés. |
| Vérification navigateur | NON VÉRIFIÉ. |

## 13. Checklist

| Contrôle | Résultat |
| --- | --- |
| Partenaires | PASS (logique). Live NON VÉRIFIÉ. |
| Réponse vide | PASS |
| Erreur fournisseur | PASS |
| Matches liste et détail | PASS (logique). Live NON VÉRIFIÉ. |
| Scoring profile | PASS (lecture). Écriture PARTIAL (simulation). |
| Statuts asynchrones | PASS |
| Polling et arrêt | PASS |
| Permissions | PASS |
| Isolation des fiches | PASS |
| AuditLog | PASS via `runAction` (tests moteur). Pas d'insert observé sur une base réelle. |
| DRY_RUN | PASS |
| Absence d'écriture réelle | PASS |
| `npm test` | PASS 36/36 |
| `tsc --noEmit` | PASS |
| ESLint fichiers STEP 2 | PASS |
| `npm run lint` projet | FAIL préexistant, hors STEP 2 |
| `npm run build` | PASS |
| Navigateur | NON VÉRIFIÉ |
| STEP 0 et STEP 1 | conservés. Tests STEP 1 réexécutés verts. |
| Commit, push, déploiement, écriture Nuitée | non faits |

## 14. Conclusion

STEP 2 est **partiellement terminé**.

Le back-office local sait lister les partenaires, ouvrir une fiche tirée de cette liste, afficher les correspondances d'un hôtel avec les scores et les bandes réellement fournis, expliquer le profil de score, et suivre un job dont l'identifiant est connu, y compris en arrêtant le polling. L'unique écriture est une simulation d'administrateur, journalisée, refusée hors sandbox et hors DRY_RUN.

Il reste hors de portée : les lectures live Nuitée, la vérification dans le navigateur, une pagination native, une liste de jobs, une fiche partenaire dédiée, et toute sauvegarde réelle du profil. STEP 3 n'est pas commencé.
