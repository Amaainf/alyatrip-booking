-- MariaDB / Hostinger only. Never apply this file to PostgreSQL.
-- Charset utf8mb4 covers French and Arabic. Dates are DATETIME(3). The application stores UTC.
-- Money stays DOUBLE, the same Float precision as the PostgreSQL schema.
-- CreateTable
CREATE TABLE `PrebookSession` (
    `id` VARCHAR(191) NOT NULL,
    `product` ENUM('HOTEL', 'FLIGHT', 'EXPERIENCE', 'ESIM') NOT NULL,
    `environment` VARCHAR(191) NOT NULL DEFAULT 'sandbox',
    `clientReference` VARCHAR(191) NOT NULL,
    `prebookId` VARCHAR(191) NULL,
    `transactionId` VARCHAR(191) NULL,
    `secretKey` LONGTEXT NULL,
    `checkoutTokenHash` VARCHAR(191) NULL,
    `checkoutTokenExpiresAt` DATETIME(3) NULL,
    `secretRetrievedAt` DATETIME(3) NULL,
    `checkoutTokenUsedAt` DATETIME(3) NULL,
    `bookingStartedAt` DATETIME(3) NULL,
    `offerId` VARCHAR(191) NULL,
    `hotelId` VARCHAR(191) NULL,
    `rateId` VARCHAR(191) NULL,
    `price` DOUBLE NULL,
    `currency` VARCHAR(191) NULL,
    `requestPayload` LONGTEXT NULL,
    `status` ENUM('PENDING', 'PREBOOKED', 'AWAITING_PAYMENT', 'PAID', 'CONFIRMED', 'CANCELLED', 'FAILED', 'EXPIRED') NOT NULL DEFAULT 'PENDING',
    `expiresAt` DATETIME(3) NULL,
    `bookingId` VARCHAR(191) NULL,
    `errorCode` INTEGER NULL,
    `errorMessage` TEXT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `PrebookSession_clientReference_key`(`clientReference`),
    INDEX `PrebookSession_prebookId_idx`(`prebookId`),
    INDEX `PrebookSession_transactionId_idx`(`transactionId`),
    INDEX `PrebookSession_status_idx`(`status`),
    INDEX `PrebookSession_createdAt_idx`(`createdAt`),
    INDEX `PrebookSession_checkoutTokenExpiresAt_idx`(`checkoutTokenExpiresAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Booking` (
    `id` VARCHAR(191) NOT NULL,
    `prebookSessionId` VARCHAR(191) NULL,
    `clientReference` VARCHAR(191) NOT NULL,
    `product` ENUM('HOTEL', 'FLIGHT', 'EXPERIENCE', 'ESIM') NOT NULL,
    `status` ENUM('PENDING', 'PREBOOKED', 'AWAITING_PAYMENT', 'PAID', 'CONFIRMED', 'CANCELLED', 'FAILED', 'EXPIRED') NOT NULL DEFAULT 'PENDING',
    `environment` VARCHAR(191) NOT NULL DEFAULT 'sandbox',
    `supplierBookingId` VARCHAR(191) NULL,
    `hotelId` VARCHAR(191) NULL,
    `hotelName` VARCHAR(191) NULL,
    `rateId` VARCHAR(191) NULL,
    `offerId` VARCHAR(191) NULL,
    `totalAmount` DOUBLE NULL,
    `currency` VARCHAR(191) NULL,
    `taxAmount` DOUBLE NULL,
    `feesAmount` DOUBLE NULL,
    `checkin` DATETIME(3) NULL,
    `checkout` DATETIME(3) NULL,
    `guests` LONGTEXT NULL,
    `holder` LONGTEXT NULL,
    `customTags` LONGTEXT NULL,
    `metadata` LONGTEXT NULL,
    `flightDetails` LONGTEXT NULL,
    `experienceDetails` LONGTEXT NULL,
    `esimDetails` LONGTEXT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    `customerId` VARCHAR(191) NULL,

    UNIQUE INDEX `Booking_prebookSessionId_key`(`prebookSessionId`),
    UNIQUE INDEX `Booking_clientReference_key`(`clientReference`),
    INDEX `Booking_product_idx`(`product`),
    INDEX `Booking_status_idx`(`status`),
    INDEX `Booking_createdAt_idx`(`createdAt`),
    INDEX `Booking_supplierBookingId_idx`(`supplierBookingId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Payment` (
    `id` VARCHAR(191) NOT NULL,
    `paymentIntentId` VARCHAR(191) NULL,
    `transactionId` VARCHAR(191) NULL,
    `method` ENUM('TRANSACTION_ID', 'CREDIT_CARD', 'CREDIT_CARD_SCHEDULED', 'ACC_CREDIT_CARD', 'WALLET', 'CREDIT', 'THIRD_PARTY') NOT NULL,
    `status` ENUM('CREATED', 'REQUIRES_ACTION', 'SUCCEEDED', 'FAILED', 'CANCELLED', 'REFUNDED', 'PARTIALLY_REFUNDED') NOT NULL DEFAULT 'CREATED',
    `amount` DOUBLE NULL,
    `currency` VARCHAR(191) NULL,
    `billingInfo` LONGTEXT NULL,
    `refundAmount` DOUBLE NULL,
    `refundCurrency` VARCHAR(191) NULL,
    `refundedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    `prebookId` VARCHAR(191) NULL,
    `bookingId` VARCHAR(191) NULL,

    UNIQUE INDEX `Payment_prebookId_key`(`prebookId`),
    UNIQUE INDEX `Payment_bookingId_key`(`bookingId`),
    INDEX `Payment_transactionId_idx`(`transactionId`),
    INDEX `Payment_paymentIntentId_idx`(`paymentIntentId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Customer` (
    `id` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `firstName` VARCHAR(191) NULL,
    `lastName` VARCHAR(191) NULL,
    `phone` VARCHAR(191) NULL,
    `nationality` VARCHAR(191) NULL,
    `loyaltyPoints` INTEGER NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `Customer_email_key`(`email`),
    INDEX `Customer_email_idx`(`email`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `User` (
    `id` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NULL,
    `passwordHash` VARCHAR(191) NULL,
    `role` ENUM('OWNER', 'ADMIN', 'AGENT', 'CUSTOMER') NOT NULL DEFAULT 'AGENT',
    `tenantId` VARCHAR(191) NULL,
    `locale` VARCHAR(191) NOT NULL DEFAULT 'fr',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `User_email_key`(`email`),
    INDEX `User_tenantId_idx`(`tenantId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Tenant` (
    `id` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `branding` LONGTEXT NULL,
    `commissionPct` DOUBLE NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `HotelCache` (
    `id` VARCHAR(191) NOT NULL,
    `hotelId` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NULL,
    `description` LONGTEXT NULL,
    `mainPhoto` TEXT NULL,
    `thumbnail` TEXT NULL,
    `videoUrl` TEXT NULL,
    `images` LONGTEXT NULL,
    `facilities` LONGTEXT NULL,
    `rating` DOUBLE NULL,
    `reviewCount` INTEGER NULL,
    `stars` INTEGER NULL,
    `address` TEXT NULL,
    `city` VARCHAR(191) NULL,
    `country` VARCHAR(191) NULL,
    `language` VARCHAR(191) NOT NULL DEFAULT 'en',
    `fetchedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `HotelCache_hotelId_key`(`hotelId`),
    INDEX `HotelCache_hotelId_idx`(`hotelId`),
    INDEX `HotelCache_city_idx`(`city`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Voucher` (
    `id` VARCHAR(191) NOT NULL,
    `voucherId` VARCHAR(191) NULL,
    `code` VARCHAR(191) NULL,
    `customerId` VARCHAR(191) NULL,
    `totalValue` DOUBLE NULL,
    `currency` VARCHAR(191) NULL,
    `usedValue` DOUBLE NULL,
    `status` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `Voucher_voucherId_key`(`voucherId`),
    INDEX `Voucher_code_idx`(`code`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `SessionLog` (
    `id` VARCHAR(191) NOT NULL,
    `prebookId` VARCHAR(191) NULL,
    `bookingId` VARCHAR(191) NULL,
    `step` VARCHAR(191) NOT NULL,
    `endpoint` VARCHAR(191) NULL,
    `method` VARCHAR(191) NULL,
    `requestBody` LONGTEXT NULL,
    `responseBody` LONGTEXT NULL,
    `statusCode` INTEGER NULL,
    `errorCode` INTEGER NULL,
    `errorMessage` TEXT NULL,
    `durationMs` INTEGER NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `SessionLog_prebookId_idx`(`prebookId`),
    INDEX `SessionLog_step_idx`(`step`),
    INDEX `SessionLog_createdAt_idx`(`createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Agent` (
    `id` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NULL,
    `name` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `Agent_email_key`(`email`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `OpsTransaction` (
    `id` VARCHAR(191) NOT NULL,
    `productType` ENUM('HOTEL', 'FLIGHT') NOT NULL,
    `agentId` VARCHAR(191) NOT NULL,
    `clientReference` VARCHAR(191) NULL,
    `prebookId` VARCHAR(191) NOT NULL,
    `transactionId` VARCHAR(191) NOT NULL,
    `bookingId` VARCHAR(191) NULL,
    `voucherCode` VARCHAR(191) NULL,
    `status` ENUM('PREBOOKED', 'PAYMENT_PENDING', 'PAID', 'BOOKED', 'FAILED') NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `OpsTransaction_transactionId_idx`(`transactionId`),
    INDEX `OpsTransaction_prebookId_idx`(`prebookId`),
    INDEX `OpsTransaction_bookingId_idx`(`bookingId`),
    INDEX `OpsTransaction_agentId_createdAt_idx`(`agentId`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `OpsEvent` (
    `id` VARCHAR(191) NOT NULL,
    `opsTransactionId` VARCHAR(191) NOT NULL,
    `step` ENUM('HOTEL_PREBOOK', 'HOTEL_BOOK', 'FLIGHT_PREBOOK', 'FLIGHT_BOOK', 'VOUCHER_CREATE', 'VOUCHER_UPDATE') NOT NULL,
    `requestJson` LONGTEXT NOT NULL,
    `responseJson` LONGTEXT NOT NULL,
    `httpStatus` INTEGER NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `OpsEvent_opsTransactionId_createdAt_idx`(`opsTransactionId`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `AdminUser` (
    `id` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `passwordHash` VARCHAR(191) NOT NULL,
    `role` ENUM('AGENT', 'SUPERVISOR', 'ADMIN') NOT NULL DEFAULT 'AGENT',
    `active` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `lastLoginAt` DATETIME(3) NULL,

    UNIQUE INDEX `AdminUser_email_key`(`email`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `AuditLog` (
    `id` VARCHAR(191) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `actorId` VARCHAR(191) NULL,
    `actorEmail` VARCHAR(191) NULL,
    `actorRole` ENUM('AGENT', 'SUPERVISOR', 'ADMIN') NULL,
    `action` VARCHAR(191) NOT NULL,
    `targetType` VARCHAR(191) NOT NULL,
    `targetId` VARCHAR(191) NOT NULL,
    `environment` ENUM('SANDBOX', 'PRODUCTION', 'UNKNOWN') NOT NULL,
    `status` ENUM('PENDING', 'SUCCESS', 'FAILED', 'DENIED', 'DRY_RUN') NOT NULL,
    `httpStatus` INTEGER NULL,
    `errorCode` VARCHAR(191) NULL,
    `errorMessage` TEXT NULL,
    `before` JSON NULL,
    `after` JSON NULL,
    `requestId` VARCHAR(191) NOT NULL,

    INDEX `AuditLog_targetType_targetId_idx`(`targetType`, `targetId`),
    INDEX `AuditLog_createdAt_idx`(`createdAt`),
    INDEX `AuditLog_actorId_idx`(`actorId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `OfficeCounter` (
    `id` VARCHAR(191) NOT NULL,
    `value` INTEGER NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `OfficeDocument` (
    `id` VARCHAR(191) NOT NULL,
    `bookingId` VARCHAR(191) NOT NULL,
    `kind` VARCHAR(191) NOT NULL,
    `product` VARCHAR(191) NOT NULL,
    `number` VARCHAR(191) NOT NULL,
    `locale` VARCHAR(191) NOT NULL,
    `body` JSON NOT NULL,
    `legal` JSON NOT NULL,
    `note` TEXT NOT NULL DEFAULT '',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `OfficeDocument_number_key`(`number`),
    INDEX `OfficeDocument_bookingId_idx`(`bookingId`),
    INDEX `OfficeDocument_createdAt_idx`(`createdAt`),
    UNIQUE INDEX `OfficeDocument_kind_product_bookingId_key`(`kind`, `product`, `bookingId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `OfficeInvite` (
    `id` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `role` VARCHAR(191) NOT NULL,
    `tokenHash` VARCHAR(191) NOT NULL DEFAULT '',
    `expiresAt` DATETIME(3) NOT NULL,
    `usedAt` DATETIME(3) NULL,
    `revokedAt` DATETIME(3) NULL,
    `delivery` VARCHAR(191) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `OfficeInvite_email_idx`(`email`),
    INDEX `OfficeInvite_tokenHash_idx`(`tokenHash`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `Booking` ADD CONSTRAINT `Booking_prebookSessionId_fkey` FOREIGN KEY (`prebookSessionId`) REFERENCES `PrebookSession`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Booking` ADD CONSTRAINT `Booking_customerId_fkey` FOREIGN KEY (`customerId`) REFERENCES `Customer`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Payment` ADD CONSTRAINT `Payment_prebookId_fkey` FOREIGN KEY (`prebookId`) REFERENCES `PrebookSession`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Payment` ADD CONSTRAINT `Payment_bookingId_fkey` FOREIGN KEY (`bookingId`) REFERENCES `Booking`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `User` ADD CONSTRAINT `User_tenantId_fkey` FOREIGN KEY (`tenantId`) REFERENCES `Tenant`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Voucher` ADD CONSTRAINT `Voucher_customerId_fkey` FOREIGN KEY (`customerId`) REFERENCES `Customer`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `SessionLog` ADD CONSTRAINT `SessionLog_prebookId_fkey` FOREIGN KEY (`prebookId`) REFERENCES `PrebookSession`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `SessionLog` ADD CONSTRAINT `SessionLog_bookingId_fkey` FOREIGN KEY (`bookingId`) REFERENCES `Booking`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `OpsTransaction` ADD CONSTRAINT `OpsTransaction_agentId_fkey` FOREIGN KEY (`agentId`) REFERENCES `Agent`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `OpsEvent` ADD CONSTRAINT `OpsEvent_opsTransactionId_fkey` FOREIGN KEY (`opsTransactionId`) REFERENCES `OpsTransaction`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
