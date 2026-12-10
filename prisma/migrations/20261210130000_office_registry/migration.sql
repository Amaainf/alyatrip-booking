-- Office documents, invitations and the atomic invoice counter.
-- Local persistence. These rows are not public files.

CREATE TABLE "OfficeCounter" (
    "id" TEXT NOT NULL,
    "value" INTEGER NOT NULL,
    CONSTRAINT "OfficeCounter_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "OfficeDocument" (
    "id" TEXT NOT NULL,
    "bookingId" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "product" TEXT NOT NULL,
    "number" TEXT NOT NULL,
    "locale" TEXT NOT NULL,
    "body" JSONB NOT NULL,
    "legal" JSONB NOT NULL,
    "note" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "OfficeDocument_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "OfficeDocument_number_key" ON "OfficeDocument"("number");
CREATE UNIQUE INDEX "OfficeDocument_kind_product_bookingId_key" ON "OfficeDocument"("kind", "product", "bookingId");
CREATE INDEX "OfficeDocument_bookingId_idx" ON "OfficeDocument"("bookingId");
CREATE INDEX "OfficeDocument_createdAt_idx" ON "OfficeDocument"("createdAt");

CREATE TABLE "OfficeInvite" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL DEFAULT '',
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "usedAt" TIMESTAMP(3),
    "revokedAt" TIMESTAMP(3),
    "delivery" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "OfficeInvite_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "OfficeInvite_email_idx" ON "OfficeInvite"("email");
CREATE INDEX "OfficeInvite_tokenHash_idx" ON "OfficeInvite"("tokenHash");
