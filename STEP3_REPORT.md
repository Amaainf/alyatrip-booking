# STEP 3 — Pricing & Voucher Management

Périmètre : dépôt local uniquement. STEP 0, STEP 1 et STEP 2 sont conservés. Aucun commit, push, merge, déploiement, migration, ni écriture réelle chez Nuitée.

## 1. Résumé exécutif

L'espace Prix consulte les trois lectures officielles de l'indice : ville, hôtels (50 identifiants maximum) et prix public en cache. Aucun montant n'est inventé, aucune devise absente n'est remplacée, et des devises différentes ne sont ni triées ensemble, ni additionnées, ni moyennées.

L'espace Bons réutilise la fiche `/ops/vouchers/[id]`, la création, le changement de statut et l'historique de STEP 1. La liste pagine avec `page` et `limit`, qui existent sur `GET /vouchers`. La création passe par un récapitulatif, `voucher.write` (ADMIN), `runAction` et DRY_RUN. Une réponse qui n'est pas une simulation n'est pas présentée comme un bon créé ou activé.

Les lectures live et le navigateur restent non vérifiés. STEP 3 est **partiellement terminé**.

## 2. Diagnostic initial

Contrats lus dans le catalogue, sans appel live. Les corps de réponse ne sont pas publiés.

Prix, tous en GET sur `https://api.liteapi.travel/v3.0` :

| Chemin | Paramètres |
| --- | --- |
| `/prices/city` | `countryCode` ISO-2 et `cityName` obligatoires. `fromDate` et `toDate` facultatifs, format date. |
| `/prices/hotels` | `hotelIds` obligatoire, 50 maximum. Dates facultatives. |
| `/prices/public` | `hotelId`, `checkin`, `checkout`, `adults` obligatoires. `childrenAges` facultatif. `currency` facultatif et, s'il est envoyé, seulement `USD`. |

Aucune écriture de prix n'existe. Le module reste en consultation.

Bons, sur `https://da.liteapi.travel` :

| Méthode | Chemin | Rôle |
| --- | --- | --- |
| GET | `/vouchers` | Liste. `page` et `limit` facultatifs. Pas de filtre statut ni de total. |
| GET | `/vouchers/{voucherID}` | Fiche. L'identifiant est un entier dans le contrat. |
| POST | `/vouchers` | Création. Champs requis : code, type, valeur, minimum, plafond, usages, devise, début, fin, statut. |
| PUT | `/vouchers/{id}/status` | Corps `{ status: "active" \| "inactive" }`. |
| GET | `/vouchers/history` | Historique global. Aucun paramètre d'identifiant. |
| PUT | `/vouchers/{id}` | Mise à jour générale, déjà branchée en STEP 1. Pas de nouveau formulaire : le corps n'est pas un schéma fermé. |
| DELETE | `/vouchers/{id}/` | Suppression. Non exposée. |

`discount_type` est une chaîne (« percentage » ou « points_redemption » sont des exemples, pas une énumération). Le schéma ne fixe pas de minimum numérique. Les descriptions parlent d'une remise à partir de zéro : les montants négatifs sont refusés localement pour cette raison. `usages_limit` doit être un entier supérieur ou égal à zéro. La devise est trois lettres. Elle n'est jamais remplacée par EUR.

## 3. Module Pricing

`/booking/office/pricing` interroge la ville. `/booking/office/pricing/hotels` interroge les identifiants. `/booking/office/pricing/public` interroge le cache.

- Montant, devise, période, catégorie et date de récupération seulement s'ils sont dans la charge utile.
- Le libellé du champ (`price`, `amount`, `average`, etc.) est affiché avec l'origine « fournisseur ». Un `average` renvoyé reste un champ fournisseur. Aucune moyenne n'est calculée.
- Devise absente : « — ». Elle n'est pas remplacée.
- Devises différentes : message explicite, tri par montant refusé, pas de total.
- Tri par montant seulement si chaque ligne a un nombre et une seule devise, ou aucune devise du tout.
- Filtre texte et filtre devise sur la page déjà reçue.
- Pagination : découpe serveur de 20. Ces GET n'ont pas de `page`. Le texte de l'écran le dit.
- Erreur fournisseur et liste vide sont affichées. Sans critères, aucun appel n'est fait.
- Le prix public refuse une devise autre que USD avant l'appel.

`/booking/office/map/prices` redirige vers ce nouvel espace. `PricesScreen` reste dans le fichier.

## 4. Module Voucher

`/booking/office/vouchers` et `/ops/vouchers` partagent la même liste.

- Code, identifiant, statut, valeur, devise, création, expiration et type seulement s'ils sont renvoyés.
- Recherche et filtre de statut sur la page demandée. L'API ne filtre pas.
- Pagination native `page` / `limit` (10, 20 ou 50). Le total n'est pas renvoyé : « Suivant » n'apparaît que si la page reçue est pleine.
- Le lien ouvre `/ops/vouchers/[id]`.
- L'historique de la fiche passe par `voucherHistoryFor` : une ligne n'est gardée que si son identifiant est exactement celui du bon. Date, action et statut sont affichés quand ils existent.
- L'historique global `/ops/vouchers/history` reste le flux du compte. Chaque ligne montre son propre identifiant. Elle n'est pas rattachée à un autre bon.
- Création : récapitulatif, puis « Confirmer la simulation ». Statut forcé à `inactive`. ADMIN seulement. `runAction`, journal, sandbox, DRY_RUN. Si le corps n'est pas simulé, l'action échoue et le bon n'est pas annoncé comme créé.
- Activation et désactivation seulement depuis `active` ou `inactive`. Un autre statut n'affiche pas de bouton. Le texte dit que Nuitée ne reçoit rien en simulation. Le succès de `useAction` dit que Nuitée n'a pas confirmé.
- Le bouton est masqué pour AGENT et SUPERVISOR. L'API refuse quand même sans `voucher.write`.

## 5. Endpoints réellement utilisés

Lectures :

- `GET /prices/city`
- `GET /prices/hotels`
- `GET /prices/public`
- `GET /vouchers`
- `GET /vouchers/{voucherID}`
- `GET /vouchers/history`

Écritures, simulées uniquement :

- `POST /vouchers` via `POST /api/ops/vouchers`
- `PUT /vouchers/{id}/status` via `PUT /api/ops/vouchers/{id}/status`

`PUT /vouchers/{id}` reste le chemin de STEP 1. `DELETE /vouchers/{id}/` n'est pas appelé.

## 6. Fichiers créés et modifiés

Créés :

- `src/lib/booking/pricing.ts`
- `src/lib/booking/vouchers.ts`
- `src/lib/booking/step3.test.ts`
- `src/components/booking/office/PriceNav.tsx`
- `src/components/booking/office/PriceTable.tsx`
- `src/components/booking/office/VoucherBoard.tsx`
- `src/app/booking/office/pricing/page.tsx`
- `src/app/booking/office/pricing/loading.tsx`
- `src/app/booking/office/pricing/hotels/page.tsx`
- `src/app/booking/office/pricing/hotels/loading.tsx`
- `src/app/booking/office/pricing/public/page.tsx`
- `src/app/booking/office/pricing/public/loading.tsx`
- `STEP3_REPORT.md`

Modifiés :

- `src/lib/booking/office-tools.ts` — dates sur l'indice ville, chargeurs hôtels et prix public.
- `src/lib/booking/office.ts` — `loadVouchers` n'ajoute plus EUR quand la devise manque.
- `src/lib/booking/endpoint-map.ts` — le groupe Prix ouvre `/booking/office/pricing`.
- `src/app/api/ops/vouchers/route.ts` — validation métier et refus d'une réponse non simulée.
- `src/app/api/ops/vouchers/[id]/status/route.ts` — même refus hors simulation.
- `src/app/ops/vouchers/voucher-actions.tsx` — récapitulatif, devise saisie, statut hors contrat sans bouton.
- `src/app/ops/vouchers/page.tsx` et `src/app/booking/office/vouchers/page.tsx` — liste partagée.
- `src/app/ops/vouchers/[id]/page.tsx` et `src/app/ops/vouchers/history/page.tsx` — date, action, statut.

## 7. Permissions et sécurité

- Lecture office et ops : session déjà exigée.
- AGENT : `office.read` seulement. Pas de `voucher.write`.
- SUPERVISOR : pas de `voucher.write`.
- ADMIN : création et statut.
- Les deux écritures passent par `runAction` : permission, validation, environnement UNKNOWN refusé par le moteur, confirmation de production si elle était un jour ouverte, verrou de double action, `AuditLog`.
- `assertStep1Write` exige DRY_RUN et sandbox. `nuiteeFetch` n'envoie pas POST/PUT tant que `NUITEE_DRY_RUN` n'est pas exactement `false`.
- Les secrets de paiement restent retirés par `redact` avant un corps de voucher.
- Aucun prix ni bon d'un autre filtre n'est mélangé : le filtre compare le statut et le texte de la ligne, l'historique compare l'identifiant exact.

## 8. Validations métier

Vérifiées dans le code et le contrat, pas supposées au-delà :

- Valeur, minimum et plafond : nombres finis, refusés s'ils sont négatifs, parce que la description parle d'une remise à partir de zéro. Le schéma OpenAPI ne publie pas `minimum: 0`.
- `usages_limit` : entier ≥ 0. Zéro n'est pas interdit par le contrat.
- Devise : trois lettres, mise en majuscules. Vide refusée. Pas de liste inventée. Le prix public n'envoie que USD ou rien.
- Dates `YYYY-MM-DD`, fin ≥ début. Pour le prix public, check-out > check-in.
- Pays ville : ISO-2. Hôtels : 1 à 50 identifiants.
- Statut de création : `inactive`. Statut modifiable : seulement `active` et `inactive`.
- Double envoi : le formulaire ignore un second clic pendant `pending`. `runAction` renvoie `DUPLICATE` si une action identique est déjà en cours sur la même cible. Le test moteur « runs one of two concurrent clicks » a été réexécuté.
- Pas de seconde création côté Nuitée : la réponse non simulée est rejetée.

## 9. Tests avec résultats exacts

`npm test` — 9 décembre 2026, 17:52:17 — **46/46 passés**, 7 fichiers, durée 1,79 s.

`src/lib/booking/step3.test.ts` (10) :

1. Recherche ville acceptée, pays invalide refusé, dates d'hôtels inversées refusées, devise EUR du prix public refusée.
2. Charge de prix vide.
3. Erreur fournisseur `price down`, aucun prix inventé.
4. Devise EUR affichée, devise absente laissée vide.
5. Deux devises : pas de tri, pas de propriété `total` ni `average`.
6. Liste de bons et charge vide.
7. Historique isolé sur l'identifiant `1`, date et action lues, `other` absent.
8. Création : négatif, devise vide et dates inversées refusés. Brouillon valide en `inactive`, devise `EUR`, résultat stable d'un appel à l'autre.
9. Filtre qui ne renvoie pas l'autre bon. Page et limite normalisées.
10. `voucher.write` faux pour AGENT et SUPERVISOR, vrai pour ADMIN. `expired` ne propose pas de statut.

Réexécutés dans le même `npm test` :

- `src/lib/nuitee/dry-run.test.ts` (2) : aucune écriture HTTP quand le drapeau est actif.
- `src/lib/booking/step1.test.ts` : `assertStep1Write` bloque une écriture réelle ou de production. L'historique de bon ignore un autre identifiant.
- `src/lib/actions/runAction.test.ts` (10) : journal, refus si l'insert d'audit échoue, un seul des deux clics concurrents, création de bon refusée à un agent.

Navigateur : **non exécuté**. Lectures Nuitée live : **non exécutées**. Aucun insert `AuditLog` n'a été observé sur une base réelle. Le verrou et le journal sont couverts par le moteur en mémoire.

## 10. Résultats TypeScript, ESLint et build

- `npx tsc --noEmit` : code 0.
- ESLint des fichiers STEP 3 : code 0.
- `npm run lint` (projet entier) : code 1. **8 erreurs** `react-hooks/set-state-in-effect` et **1 avertissement** `formatPrice` inutilisé, tous dans `src/components/booking/` (checkout public, déjà présents avant STEP 3). Aucun fichier STEP 3. Non corrigés.
- `npm run build` : code 0. Next.js 16.5.1, compilation 4,5 s, TypeScript 10,8 s. Routes présentes : `/booking/office/pricing`, `.../hotels`, `.../public`, `/booking/office/vouchers`, `/ops/vouchers`, `/ops/vouchers/[id]`, `/ops/vouchers/history`.

## 11. Limitations des API

- Pas de corps de réponse documenté pour les prix ni pour l'historique.
- Pas de page sur les indices de prix.
- Pas de filtre ni de total sur `GET /vouchers`.
- Pas de filtre d'identifiant sur `GET /vouchers/history`.
- Pas d'écriture de prix.
- `discount_type` n'est pas une énumération fermée.
- Le statut modifiable ne décrit que `active` et `inactive`.
- `DELETE` existe et n'est pas proposé.
- La mise à jour générale `PUT /vouchers/{id}` n'a pas de formulaire nouveau.

## 12. Fonctionnalités PASS / PARTIAL / BLOCKED

| Fonction | État |
| --- | --- |
| Prix ville, hôtels, public | PASS en local. Lecture live NON VÉRIFIÉE. |
| Devises, vide, erreur, absence de mélange | PASS |
| Écriture de prix | BLOCKED. Aucun endpoint. |
| Liste, filtre, page native des bons | PASS en local. Lecture live NON VÉRIFIÉE. |
| Fiche et historique isolé | PASS en local. Lecture live NON VÉRIFIÉE. |
| Création | PARTIAL. Chemin ADMIN + simulation. Nuitée ne crée pas le bon. |
| Activation / désactivation | PARTIAL. Même limite. Un statut hors `active`/`inactive` n'est pas changé. |
| Suppression | BLOCKED. Endpoint non exposé. |
| Navigateur | NON VÉRIFIÉ. |

## 13. Anomalies restantes

- Les 8 erreurs ESLint du checkout public restent. Elles sont antérieures à STEP 3.
- `loadVouchers` dans `office.ts` n'est plus la source des écrans. Il ne substitue plus EUR. Les séjours continuent d'utiliser `money()`, qui met EUR si la devise d'une réservation manque. Ce n'est pas l'écran Prix.
- Le « Suivant » des bons suppose qu'une page pleine a une suite. L'API ne donne pas le total, donc la dernière page pleine peut encore proposer un lien vide.
- Aucune session navigateur n'a été ouverte.

## 14. Checklist avec preuves

| Contrôle | Preuve |
| --- | --- |
| Prix par ville | `step3.test.ts` « accepts a city lookup » — passé |
| Réponse vide | `priceRows({})` et `voucherRows({})` — passé |
| Erreur fournisseur | `price down` — passé |
| Devises | EUR gardé, vide laissé vide — passé |
| Pas de mélange | tri refusé, pas de `total` ni `average` — passé |
| Liste et détail bons | lignes + `voucherFields` de STEP 1 réexécuté — passé |
| Isolation historique | identifiant `1` seulement — passé |
| Validation création | négatif, devise, dates — passé |
| Permission ADMIN | AGENT et SUPERVISOR faux — passé |
| Activation | `active` ↔ `inactive`, `expired` nul — passé |
| Double soumission | `runAction.test.ts` un seul des deux clics — passé |
| AuditLog | tests moteur, pas d'insert réel — PASS moteur / NON VÉRIFIÉ en base |
| DRY_RUN | `dry-run.test.ts` — passé |
| Pas d'écriture réelle | `assertStep1Write` + court-circuit `nuiteeFetch` — passé |
| `npm test` | 46/46 |
| `tsc` | code 0 |
| ESLint STEP 3 | code 0 |
| `npm run lint` | code 1, hors STEP 3 |
| `npm run build` | code 0 |
| Navigateur | NON VÉRIFIÉ |
| Commit, push, déploiement | non faits |

## 15. Conclusion

STEP 3 est **partiellement terminé**.

Le back-office local consulte les indices de prix sans inventer de tarif ni mélanger les devises, et gère les bons avec la liste, la fiche, l'historique exact, la création simulée et le changement de statut simulé. Les écritures restent sandbox, DRY_RUN, réservées à un administrateur et journalisées par le moteur existant.

Il reste hors de portée : les lectures live, la vérification dans le navigateur, une persistance réelle des bons, un total de pagination, et toute suppression. STEP 4 n'est pas commencé.
