-- MariaDB only. Do not run the PostgreSQL money migration on this engine.
-- DECIMAL(18, 3) stores ISO 4217 amounts with 0, 2 or 3 minor units.
-- Existing DOUBLE values are cast by MariaDB into that scale.

ALTER TABLE `PrebookSession` MODIFY `price` DECIMAL(18,3) NULL;
ALTER TABLE `Booking` MODIFY `totalAmount` DECIMAL(18,3) NULL;
ALTER TABLE `Booking` MODIFY `taxAmount` DECIMAL(18,3) NULL;
ALTER TABLE `Booking` MODIFY `feesAmount` DECIMAL(18,3) NULL;
ALTER TABLE `Payment` MODIFY `amount` DECIMAL(18,3) NULL;
ALTER TABLE `Payment` MODIFY `refundAmount` DECIMAL(18,3) NULL;
ALTER TABLE `Voucher` MODIFY `totalValue` DECIMAL(18,3) NULL;
ALTER TABLE `Voucher` MODIFY `usedValue` DECIMAL(18,3) NULL;
