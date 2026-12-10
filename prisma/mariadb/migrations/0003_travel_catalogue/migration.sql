-- Local Voyage organisé + Omra catalogue (not Nuitee).

CREATE TABLE `TravelOffer` (
    `id` VARCHAR(191) NOT NULL,
    `service` ENUM('ORGANIZED', 'OMRA') NOT NULL,
    `title` VARCHAR(191) NOT NULL,
    `slug` VARCHAR(191) NOT NULL,
    `destination` VARCHAR(191) NOT NULL,
    `country` VARCHAR(191) NOT NULL,
    `transport` ENUM('FLIGHT', 'BUS') NOT NULL,
    `carrierName` VARCHAR(191) NULL,
    `hotelName` VARCHAR(191) NULL,
    `hotelDistanceMeters` INTEGER NULL,
    `omraCities` VARCHAR(191) NULL,
    `roomType` VARCHAR(191) NULL,
    `priceAdult` DECIMAL(18, 3) NOT NULL,
    `priceChild` DECIMAL(18, 3) NOT NULL,
    `priceInfant` DECIMAL(18, 3) NOT NULL,
    `currency` VARCHAR(191) NOT NULL DEFAULT 'DZD',
    `summary` TEXT NOT NULL,
    `description` LONGTEXT NOT NULL,
    `itinerary` LONGTEXT NOT NULL,
    `included` LONGTEXT NOT NULL,
    `excluded` LONGTEXT NOT NULL,
    `conditions` LONGTEXT NOT NULL,
    `meals` TEXT NULL,
    `guide` TEXT NULL,
    `lodgingNote` TEXT NULL,
    `coverImage` TEXT NULL,
    `images` LONGTEXT NULL,
    `published` BOOLEAN NOT NULL DEFAULT false,
    `featured` BOOLEAN NOT NULL DEFAULT false,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    UNIQUE INDEX `TravelOffer_slug_key`(`slug`),
    INDEX `TravelOffer_service_published_idx`(`service`, `published`),
    INDEX `TravelOffer_featured_idx`(`featured`),
    INDEX `TravelOffer_destination_idx`(`destination`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `TravelDeparture` (
    `id` VARCHAR(191) NOT NULL,
    `offerId` VARCHAR(191) NOT NULL,
    `departAt` DATETIME(3) NOT NULL,
    `returnAt` DATETIME(3) NULL,
    `seatsTotal` INTEGER NOT NULL,
    `seatsLeft` INTEGER NOT NULL,
    `label` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    INDEX `TravelDeparture_offerId_departAt_idx`(`offerId`, `departAt`),
    INDEX `TravelDeparture_seatsLeft_idx`(`seatsLeft`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `TravelInquiry` (
    `id` VARCHAR(191) NOT NULL,
    `offerId` VARCHAR(191) NOT NULL,
    `departureId` VARCHAR(191) NULL,
    `fullName` VARCHAR(191) NOT NULL,
    `phone` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NULL,
    `message` TEXT NULL,
    `adults` INTEGER NOT NULL DEFAULT 1,
    `children` INTEGER NOT NULL DEFAULT 0,
    `infants` INTEGER NOT NULL DEFAULT 0,
    `status` ENUM('NEW', 'CONTACTED', 'CLOSED') NOT NULL DEFAULT 'NEW',
    `note` TEXT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    INDEX `TravelInquiry_offerId_status_idx`(`offerId`, `status`),
    INDEX `TravelInquiry_createdAt_idx`(`createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `TravelReservation` (
    `id` VARCHAR(191) NOT NULL,
    `offerId` VARCHAR(191) NOT NULL,
    `departureId` VARCHAR(191) NOT NULL,
    `fullName` VARCHAR(191) NOT NULL,
    `phone` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NULL,
    `adults` INTEGER NOT NULL,
    `children` INTEGER NOT NULL DEFAULT 0,
    `infants` INTEGER NOT NULL DEFAULT 0,
    `amount` DECIMAL(18, 3) NOT NULL,
    `currency` VARCHAR(191) NOT NULL DEFAULT 'DZD',
    `status` ENUM('PENDING', 'CONFIRMED', 'CANCELLED', 'PAID') NOT NULL DEFAULT 'PENDING',
    `payMode` ENUM('TRANSFER', 'AGENCY') NULL,
    `paidAt` DATETIME(3) NULL,
    `note` TEXT NULL,
    `reference` VARCHAR(191) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    UNIQUE INDEX `TravelReservation_reference_key`(`reference`),
    INDEX `TravelReservation_offerId_status_idx`(`offerId`, `status`),
    INDEX `TravelReservation_departureId_idx`(`departureId`),
    INDEX `TravelReservation_createdAt_idx`(`createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `TravelDeparture` ADD CONSTRAINT `TravelDeparture_offerId_fkey` FOREIGN KEY (`offerId`) REFERENCES `TravelOffer`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `TravelInquiry` ADD CONSTRAINT `TravelInquiry_offerId_fkey` FOREIGN KEY (`offerId`) REFERENCES `TravelOffer`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `TravelInquiry` ADD CONSTRAINT `TravelInquiry_departureId_fkey` FOREIGN KEY (`departureId`) REFERENCES `TravelDeparture`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE `TravelReservation` ADD CONSTRAINT `TravelReservation_offerId_fkey` FOREIGN KEY (`offerId`) REFERENCES `TravelOffer`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `TravelReservation` ADD CONSTRAINT `TravelReservation_departureId_fkey` FOREIGN KEY (`departureId`) REFERENCES `TravelDeparture`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
