# STEP 13 — Financial precision, GitHub delivery, Hostinger TEST

## A. Executive summary

Money columns now use `DECIMAL(18, 3)` on the local PostgreSQL reference and on an isolated MariaDB 11.4.8 database. TypeScript, ESLint, the critical tests, and an isolated production build passed. The commit is pushed to `booking` (`main`). No Hostinger site was deployed and no Hostinger database was migrated. `booking.alyatrip.com` is the live booking site. The only database whose name contains "test" belongs to a different application.

## B. Financial migration

Monetary fields moved from `Float` to `Decimal`:

- `PrebookSession.price`
- `Booking.totalAmount`, `taxAmount`, `feesAmount`
- `Payment.amount`, `refundAmount`
- `Voucher.totalValue`, `usedValue`

`commissionPct` and `rating` stay `Float`.

PostgreSQL migration: `prisma/migrations/20261210140000_money_decimal`. Applied to the local database `booking` at `localhost`. Existing values were cast with `::numeric`.

MariaDB migration: `prisma/mariadb/migrations/0002_money_decimal`. Applied only to the isolated database `alyatrip_step12` on `127.0.0.1:3307`. The PostgreSQL file was not run there.

JSON responses use a decimal string (`moneyJson`). A Prisma `Decimal` is not placed in a response. Sums use `Prisma.Decimal` and stay inside one currency. Display no longer rounds every amount to two digits.

## C. Precision and currencies

`DECIMAL(18, 3)` stores ISO 4217 amounts with 0, 2, or 3 minor units (for example JPY, EUR, KWD). Eighteen digits leave fifteen digits before the decimal point. This is the column scale, not a new commercial rounding rule.

Nuitee prices arrive as JSON numbers, so they are already IEEE floats before they are stored. The column keeps the decimal string of that value. It does not recover digits the JSON number never had.

Checked locally: `0.1 + 0.1 + 0.1` is `0.3`; `19.99 * 3` is `59.97`; `10.125` KWD round-trips; `120` equals `120.000`.

## D. PostgreSQL

`prisma validate` passed. Migration `20261210140000_money_decimal` applied. A prebook row stored `10.125` and read it back as the JSON string `"10.125"`. Twelve concurrent invoices, one remaining admin, and a single-use invite passed when run on their own. A parallel run with the money test once dropped the Postgres connection (`prepared statement does not exist`). The same invoice test passed immediately afterwards, alone.

## E. MariaDB

Portable MariaDB `11.4.8-MariaDB`, charset `utf8mb4`. `PrebookSession.price` is `decimal` scale 3. `10.125` KWD was stored and returned as `"10.125"`. The step 12 suite passed 9/9: French and Arabic text, foreign key, decimal versus double probe (`0.30` versus `0.30000000000000004`), twelve invoices, two admin demotions, lock release, invite race, expired invite, bcrypt, and `DRY_RUN`. The test password file was deleted after the run.

## F. Tests

Unit money tests passed. Checkout price comparison and `formatMoney` passed. DRY_RUN tests passed. `runAction` tests passed. No Nuitee write was sent.

## G. Build

Production build ran with `NEXT_DIST_DIR=.next-build`, so it did not replace the `.next` folder used by `next dev`. Both Prisma clients were generated. `next build` compiled and generated 44 pages. `tsc --noEmit` passed. ESLint on the money files passed. The dev server was still answering `http://localhost:3000/login` with status 200 after the build.

## H. Back-office audit

This step did not change the Premium Travel shell, navigation, icons, roles, or table behaviour. Office routes are present in the production build: dashboard, stays, flights, clients, documents, payments, refunds, vouchers, matching, pricing, users, settings. Login still responds. A fresh click-through of every office module was not repeated in this step; the authenticated screens were already captured in the step 8–10 artifacts, which stay untracked.

## I. Commit

Recorded in git history on `main` after this report. The SHA is the commit that contains this file.

## J. GitHub

Remote `booking`: `https://github.com/Amaainf/alyatrip-booking.git`, branch `main`. Push is a normal push. `gitAutoDeployment` is null on `booking.alyatrip.com`, so the push does not deploy the live site.

## K. Hostinger environment

Account username `u869888345`. Node.js 22, npm, Next.js, build script `build`.

`booking.alyatrip.com` is the live booking site. Its last deploy was an archive on 2026-12-09, message "Deploy the live backoffice and Payment SDK checkout". It has no Git auto-deploy. No database in the account list is assigned to this domain.

`trusted-papayawhip-raccoon-18.hostingersite.com` is a Node.js site whose last archive name is `ALYA-INTERNATIONAL-BOOKING-HOSTINGER-TEST`. That is a different project. Database `u869888345_alya_test` is assigned to that site. It was not used.

`docs.alyatrip.com` is a separate Node.js site and was not touched.

## L. Version actually deployed

None. No Hostinger deploy ran.

## M. Post-deployment

Not run. There is no new deployment to validate.

## N. DRY_RUN

`NUITEE_DRY_RUN` stays `true` in `.env.example`. The MariaDB audit row and the dry-run tests still see the simulation guard. It was not set to `false`.

## O. Still blocked

- No Hostinger TEST site belongs to this repository. Deploying `booking.alyatrip.com` would overwrite the live site.
- No Hostinger database is assigned to `booking.alyatrip.com`. The named test database belongs to another project, so it was not migrated.
- Fiscal invoices stay blocked until `AGENCY_LEGAL_NAME`, `AGENCY_ADDRESS`, and `AGENCY_TAX_ID` are set. Those values were not invented.
- Supplier ticket numbers, local payments, and refund amounts stay "Non disponible" when the supplier does not send them.
- Arabic PDF text stays refused. The PDF font has no Arabic glyphs.
- Production needs a separate explicit authorization.

## P. Verdict

GitHub livré, Hostinger TEST non validé.
