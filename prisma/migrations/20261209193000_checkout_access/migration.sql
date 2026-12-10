-- Additive checkout protection. Nullable columns only.
-- Rollback: drop the index, then drop these five columns.
-- Do not apply this file to a remote database from STEP 6.

ALTER TABLE "PrebookSession" ADD COLUMN "checkoutTokenHash" TEXT;
ALTER TABLE "PrebookSession" ADD COLUMN "checkoutTokenExpiresAt" TIMESTAMP(3);
ALTER TABLE "PrebookSession" ADD COLUMN "secretRetrievedAt" TIMESTAMP(3);
ALTER TABLE "PrebookSession" ADD COLUMN "checkoutTokenUsedAt" TIMESTAMP(3);
ALTER TABLE "PrebookSession" ADD COLUMN "bookingStartedAt" TIMESTAMP(3);

CREATE INDEX "PrebookSession_checkoutTokenExpiresAt_idx" ON "PrebookSession"("checkoutTokenExpiresAt");
