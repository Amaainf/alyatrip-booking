-- Local Voyage organisé + Omra catalogue (not Nuitee).

CREATE TYPE "TravelService" AS ENUM ('ORGANIZED', 'OMRA');
CREATE TYPE "TravelTransport" AS ENUM ('FLIGHT', 'BUS');
CREATE TYPE "TravelInquiryStatus" AS ENUM ('NEW', 'CONTACTED', 'CLOSED');
CREATE TYPE "TravelReservationStatus" AS ENUM ('PENDING', 'CONFIRMED', 'CANCELLED', 'PAID');
CREATE TYPE "TravelPayMode" AS ENUM ('TRANSFER', 'AGENCY');

CREATE TABLE "TravelOffer" (
    "id" TEXT NOT NULL,
    "service" "TravelService" NOT NULL,
    "title" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "destination" TEXT NOT NULL,
    "country" TEXT NOT NULL,
    "transport" "TravelTransport" NOT NULL,
    "carrierName" TEXT,
    "hotelName" TEXT,
    "hotelDistanceMeters" INTEGER,
    "omraCities" TEXT,
    "roomType" TEXT,
    "priceAdult" DECIMAL(18,3) NOT NULL,
    "priceChild" DECIMAL(18,3) NOT NULL,
    "priceInfant" DECIMAL(18,3) NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'DZD',
    "summary" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "itinerary" TEXT NOT NULL,
    "included" TEXT NOT NULL,
    "excluded" TEXT NOT NULL,
    "conditions" TEXT NOT NULL,
    "meals" TEXT,
    "guide" TEXT,
    "lodgingNote" TEXT,
    "coverImage" TEXT,
    "images" TEXT,
    "published" BOOLEAN NOT NULL DEFAULT false,
    "featured" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "TravelOffer_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "TravelOffer_slug_key" ON "TravelOffer"("slug");
CREATE INDEX "TravelOffer_service_published_idx" ON "TravelOffer"("service", "published");
CREATE INDEX "TravelOffer_featured_idx" ON "TravelOffer"("featured");
CREATE INDEX "TravelOffer_destination_idx" ON "TravelOffer"("destination");

CREATE TABLE "TravelDeparture" (
    "id" TEXT NOT NULL,
    "offerId" TEXT NOT NULL,
    "departAt" TIMESTAMP(3) NOT NULL,
    "returnAt" TIMESTAMP(3),
    "seatsTotal" INTEGER NOT NULL,
    "seatsLeft" INTEGER NOT NULL,
    "label" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "TravelDeparture_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "TravelDeparture_offerId_departAt_idx" ON "TravelDeparture"("offerId", "departAt");
CREATE INDEX "TravelDeparture_seatsLeft_idx" ON "TravelDeparture"("seatsLeft");

CREATE TABLE "TravelInquiry" (
    "id" TEXT NOT NULL,
    "offerId" TEXT NOT NULL,
    "departureId" TEXT,
    "fullName" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "email" TEXT,
    "message" TEXT,
    "adults" INTEGER NOT NULL DEFAULT 1,
    "children" INTEGER NOT NULL DEFAULT 0,
    "infants" INTEGER NOT NULL DEFAULT 0,
    "status" "TravelInquiryStatus" NOT NULL DEFAULT 'NEW',
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "TravelInquiry_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "TravelInquiry_offerId_status_idx" ON "TravelInquiry"("offerId", "status");
CREATE INDEX "TravelInquiry_createdAt_idx" ON "TravelInquiry"("createdAt");

CREATE TABLE "TravelReservation" (
    "id" TEXT NOT NULL,
    "offerId" TEXT NOT NULL,
    "departureId" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "email" TEXT,
    "adults" INTEGER NOT NULL,
    "children" INTEGER NOT NULL DEFAULT 0,
    "infants" INTEGER NOT NULL DEFAULT 0,
    "amount" DECIMAL(18,3) NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'DZD',
    "status" "TravelReservationStatus" NOT NULL DEFAULT 'PENDING',
    "payMode" "TravelPayMode",
    "paidAt" TIMESTAMP(3),
    "note" TEXT,
    "reference" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "TravelReservation_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "TravelReservation_reference_key" ON "TravelReservation"("reference");
CREATE INDEX "TravelReservation_offerId_status_idx" ON "TravelReservation"("offerId", "status");
CREATE INDEX "TravelReservation_departureId_idx" ON "TravelReservation"("departureId");
CREATE INDEX "TravelReservation_createdAt_idx" ON "TravelReservation"("createdAt");

ALTER TABLE "TravelDeparture" ADD CONSTRAINT "TravelDeparture_offerId_fkey" FOREIGN KEY ("offerId") REFERENCES "TravelOffer"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "TravelInquiry" ADD CONSTRAINT "TravelInquiry_offerId_fkey" FOREIGN KEY ("offerId") REFERENCES "TravelOffer"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "TravelInquiry" ADD CONSTRAINT "TravelInquiry_departureId_fkey" FOREIGN KEY ("departureId") REFERENCES "TravelDeparture"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "TravelReservation" ADD CONSTRAINT "TravelReservation_offerId_fkey" FOREIGN KEY ("offerId") REFERENCES "TravelOffer"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "TravelReservation" ADD CONSTRAINT "TravelReservation_departureId_fkey" FOREIGN KEY ("departureId") REFERENCES "TravelDeparture"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
