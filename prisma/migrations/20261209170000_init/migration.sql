-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "Product" AS ENUM ('HOTEL', 'FLIGHT', 'EXPERIENCE', 'ESIM');

-- CreateEnum
CREATE TYPE "BookingStatus" AS ENUM ('PENDING', 'PREBOOKED', 'AWAITING_PAYMENT', 'PAID', 'CONFIRMED', 'CANCELLED', 'FAILED', 'EXPIRED');

-- CreateEnum
CREATE TYPE "PaymentMethod" AS ENUM ('TRANSACTION_ID', 'CREDIT_CARD', 'CREDIT_CARD_SCHEDULED', 'ACC_CREDIT_CARD', 'WALLET', 'CREDIT', 'THIRD_PARTY');

-- CreateEnum
CREATE TYPE "PaymentStatus" AS ENUM ('CREATED', 'REQUIRES_ACTION', 'SUCCEEDED', 'FAILED', 'CANCELLED', 'REFUNDED', 'PARTIALLY_REFUNDED');

-- CreateEnum
CREATE TYPE "Role" AS ENUM ('OWNER', 'ADMIN', 'AGENT', 'CUSTOMER');

-- CreateEnum
CREATE TYPE "OpsProduct" AS ENUM ('HOTEL', 'FLIGHT');

-- CreateEnum
CREATE TYPE "OpsStatus" AS ENUM ('PREBOOKED', 'PAYMENT_PENDING', 'PAID', 'BOOKED', 'FAILED');

-- CreateEnum
CREATE TYPE "OpsStep" AS ENUM ('HOTEL_PREBOOK', 'HOTEL_BOOK', 'FLIGHT_PREBOOK', 'FLIGHT_BOOK', 'VOUCHER_CREATE', 'VOUCHER_UPDATE');

-- CreateEnum
CREATE TYPE "AdminRole" AS ENUM ('AGENT', 'SUPERVISOR', 'ADMIN');

-- CreateEnum
CREATE TYPE "AuditEnvironment" AS ENUM ('SANDBOX', 'PRODUCTION', 'UNKNOWN');

-- CreateEnum
CREATE TYPE "AuditStatus" AS ENUM ('PENDING', 'SUCCESS', 'FAILED', 'DENIED', 'DRY_RUN');

-- CreateTable
CREATE TABLE "PrebookSession" (
    "id" TEXT NOT NULL,
    "product" "Product" NOT NULL,
    "environment" TEXT NOT NULL DEFAULT 'sandbox',
    "clientReference" TEXT NOT NULL,
    "prebookId" TEXT,
    "transactionId" TEXT,
    "secretKey" TEXT,
    "offerId" TEXT,
    "hotelId" TEXT,
    "rateId" TEXT,
    "price" DOUBLE PRECISION,
    "currency" TEXT,
    "requestPayload" TEXT,
    "status" "BookingStatus" NOT NULL DEFAULT 'PENDING',
    "expiresAt" TIMESTAMP(3),
    "bookingId" TEXT,
    "errorCode" INTEGER,
    "errorMessage" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PrebookSession_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Booking" (
    "id" TEXT NOT NULL,
    "prebookSessionId" TEXT,
    "clientReference" TEXT NOT NULL,
    "product" "Product" NOT NULL,
    "status" "BookingStatus" NOT NULL DEFAULT 'PENDING',
    "environment" TEXT NOT NULL DEFAULT 'sandbox',
    "supplierBookingId" TEXT,
    "hotelId" TEXT,
    "hotelName" TEXT,
    "rateId" TEXT,
    "offerId" TEXT,
    "totalAmount" DOUBLE PRECISION,
    "currency" TEXT,
    "taxAmount" DOUBLE PRECISION,
    "feesAmount" DOUBLE PRECISION,
    "checkin" TIMESTAMP(3),
    "checkout" TIMESTAMP(3),
    "guests" TEXT,
    "holder" TEXT,
    "customTags" TEXT,
    "metadata" TEXT,
    "flightDetails" TEXT,
    "experienceDetails" TEXT,
    "esimDetails" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "customerId" TEXT,

    CONSTRAINT "Booking_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Payment" (
    "id" TEXT NOT NULL,
    "paymentIntentId" TEXT,
    "transactionId" TEXT,
    "method" "PaymentMethod" NOT NULL,
    "status" "PaymentStatus" NOT NULL DEFAULT 'CREATED',
    "amount" DOUBLE PRECISION,
    "currency" TEXT,
    "billingInfo" TEXT,
    "refundAmount" DOUBLE PRECISION,
    "refundCurrency" TEXT,
    "refundedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "prebookId" TEXT,
    "bookingId" TEXT,

    CONSTRAINT "Payment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Customer" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "firstName" TEXT,
    "lastName" TEXT,
    "phone" TEXT,
    "nationality" TEXT,
    "loyaltyPoints" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Customer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "name" TEXT,
    "passwordHash" TEXT,
    "role" "Role" NOT NULL DEFAULT 'AGENT',
    "tenantId" TEXT,
    "locale" TEXT NOT NULL DEFAULT 'fr',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Tenant" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "branding" TEXT,
    "commissionPct" DOUBLE PRECISION,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Tenant_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HotelCache" (
    "id" TEXT NOT NULL,
    "hotelId" TEXT NOT NULL,
    "name" TEXT,
    "description" TEXT,
    "mainPhoto" TEXT,
    "thumbnail" TEXT,
    "videoUrl" TEXT,
    "images" TEXT,
    "facilities" TEXT,
    "rating" DOUBLE PRECISION,
    "reviewCount" INTEGER,
    "stars" INTEGER,
    "address" TEXT,
    "city" TEXT,
    "country" TEXT,
    "language" TEXT NOT NULL DEFAULT 'en',
    "fetchedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "HotelCache_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Voucher" (
    "id" TEXT NOT NULL,
    "voucherId" TEXT,
    "code" TEXT,
    "customerId" TEXT,
    "totalValue" DOUBLE PRECISION,
    "currency" TEXT,
    "usedValue" DOUBLE PRECISION,
    "status" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Voucher_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SessionLog" (
    "id" TEXT NOT NULL,
    "prebookId" TEXT,
    "bookingId" TEXT,
    "step" TEXT NOT NULL,
    "endpoint" TEXT,
    "method" TEXT,
    "requestBody" TEXT,
    "responseBody" TEXT,
    "statusCode" INTEGER,
    "errorCode" INTEGER,
    "errorMessage" TEXT,
    "durationMs" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SessionLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Agent" (
    "id" TEXT NOT NULL,
    "email" TEXT,
    "name" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Agent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OpsTransaction" (
    "id" TEXT NOT NULL,
    "productType" "OpsProduct" NOT NULL,
    "agentId" TEXT NOT NULL,
    "clientReference" TEXT,
    "prebookId" TEXT NOT NULL,
    "transactionId" TEXT NOT NULL,
    "bookingId" TEXT,
    "voucherCode" TEXT,
    "status" "OpsStatus" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "OpsTransaction_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OpsEvent" (
    "id" TEXT NOT NULL,
    "opsTransactionId" TEXT NOT NULL,
    "step" "OpsStep" NOT NULL,
    "requestJson" TEXT NOT NULL,
    "responseJson" TEXT NOT NULL,
    "httpStatus" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "OpsEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AdminUser" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "role" "AdminRole" NOT NULL DEFAULT 'AGENT',
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastLoginAt" TIMESTAMP(3),

    CONSTRAINT "AdminUser_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AuditLog" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actorId" TEXT,
    "actorEmail" TEXT,
    "actorRole" "AdminRole",
    "action" TEXT NOT NULL,
    "targetType" TEXT NOT NULL,
    "targetId" TEXT NOT NULL,
    "environment" "AuditEnvironment" NOT NULL,
    "status" "AuditStatus" NOT NULL,
    "httpStatus" INTEGER,
    "errorCode" TEXT,
    "errorMessage" TEXT,
    "before" JSONB,
    "after" JSONB,
    "requestId" TEXT NOT NULL,

    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "PrebookSession_clientReference_key" ON "PrebookSession"("clientReference");

-- CreateIndex
CREATE INDEX "PrebookSession_prebookId_idx" ON "PrebookSession"("prebookId");

-- CreateIndex
CREATE INDEX "PrebookSession_transactionId_idx" ON "PrebookSession"("transactionId");

-- CreateIndex
CREATE INDEX "PrebookSession_status_idx" ON "PrebookSession"("status");

-- CreateIndex
CREATE INDEX "PrebookSession_createdAt_idx" ON "PrebookSession"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "Booking_prebookSessionId_key" ON "Booking"("prebookSessionId");

-- CreateIndex
CREATE UNIQUE INDEX "Booking_clientReference_key" ON "Booking"("clientReference");

-- CreateIndex
CREATE INDEX "Booking_product_idx" ON "Booking"("product");

-- CreateIndex
CREATE INDEX "Booking_status_idx" ON "Booking"("status");

-- CreateIndex
CREATE INDEX "Booking_createdAt_idx" ON "Booking"("createdAt");

-- CreateIndex
CREATE INDEX "Booking_supplierBookingId_idx" ON "Booking"("supplierBookingId");

-- CreateIndex
CREATE UNIQUE INDEX "Payment_prebookId_key" ON "Payment"("prebookId");

-- CreateIndex
CREATE UNIQUE INDEX "Payment_bookingId_key" ON "Payment"("bookingId");

-- CreateIndex
CREATE INDEX "Payment_transactionId_idx" ON "Payment"("transactionId");

-- CreateIndex
CREATE INDEX "Payment_paymentIntentId_idx" ON "Payment"("paymentIntentId");

-- CreateIndex
CREATE UNIQUE INDEX "Customer_email_key" ON "Customer"("email");

-- CreateIndex
CREATE INDEX "Customer_email_idx" ON "Customer"("email");

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE INDEX "User_tenantId_idx" ON "User"("tenantId");

-- CreateIndex
CREATE UNIQUE INDEX "HotelCache_hotelId_key" ON "HotelCache"("hotelId");

-- CreateIndex
CREATE INDEX "HotelCache_hotelId_idx" ON "HotelCache"("hotelId");

-- CreateIndex
CREATE INDEX "HotelCache_city_idx" ON "HotelCache"("city");

-- CreateIndex
CREATE UNIQUE INDEX "Voucher_voucherId_key" ON "Voucher"("voucherId");

-- CreateIndex
CREATE INDEX "Voucher_code_idx" ON "Voucher"("code");

-- CreateIndex
CREATE INDEX "SessionLog_prebookId_idx" ON "SessionLog"("prebookId");

-- CreateIndex
CREATE INDEX "SessionLog_step_idx" ON "SessionLog"("step");

-- CreateIndex
CREATE INDEX "SessionLog_createdAt_idx" ON "SessionLog"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "Agent_email_key" ON "Agent"("email");

-- CreateIndex
CREATE INDEX "OpsTransaction_transactionId_idx" ON "OpsTransaction"("transactionId");

-- CreateIndex
CREATE INDEX "OpsTransaction_prebookId_idx" ON "OpsTransaction"("prebookId");

-- CreateIndex
CREATE INDEX "OpsTransaction_bookingId_idx" ON "OpsTransaction"("bookingId");

-- CreateIndex
CREATE INDEX "OpsTransaction_agentId_createdAt_idx" ON "OpsTransaction"("agentId", "createdAt");

-- CreateIndex
CREATE INDEX "OpsEvent_opsTransactionId_createdAt_idx" ON "OpsEvent"("opsTransactionId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "AdminUser_email_key" ON "AdminUser"("email");

-- CreateIndex
CREATE INDEX "AuditLog_targetType_targetId_idx" ON "AuditLog"("targetType", "targetId");

-- CreateIndex
CREATE INDEX "AuditLog_createdAt_idx" ON "AuditLog"("createdAt");

-- CreateIndex
CREATE INDEX "AuditLog_actorId_idx" ON "AuditLog"("actorId");

-- AddForeignKey
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_prebookSessionId_fkey" FOREIGN KEY ("prebookSessionId") REFERENCES "PrebookSession"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "Customer"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_prebookId_fkey" FOREIGN KEY ("prebookId") REFERENCES "PrebookSession"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "Booking"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Voucher" ADD CONSTRAINT "Voucher_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "Customer"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SessionLog" ADD CONSTRAINT "SessionLog_prebookId_fkey" FOREIGN KEY ("prebookId") REFERENCES "PrebookSession"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SessionLog" ADD CONSTRAINT "SessionLog_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "Booking"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OpsTransaction" ADD CONSTRAINT "OpsTransaction_agentId_fkey" FOREIGN KEY ("agentId") REFERENCES "Agent"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OpsEvent" ADD CONSTRAINT "OpsEvent_opsTransactionId_fkey" FOREIGN KEY ("opsTransactionId") REFERENCES "OpsTransaction"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

