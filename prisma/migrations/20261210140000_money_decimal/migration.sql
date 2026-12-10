-- Money columns become DECIMAL(18, 3).
-- Scale 3 stores ISO 4217 amounts with 0, 2 or 3 minor units.
-- PostgreSQL rounds the existing float into that scale. This is the column scale, not a business rule.
-- Do not run this file on MariaDB.

ALTER TABLE "PrebookSession"
  ALTER COLUMN "price" TYPE DECIMAL(18,3) USING "price"::numeric;

ALTER TABLE "Booking"
  ALTER COLUMN "totalAmount" TYPE DECIMAL(18,3) USING "totalAmount"::numeric,
  ALTER COLUMN "taxAmount" TYPE DECIMAL(18,3) USING "taxAmount"::numeric,
  ALTER COLUMN "feesAmount" TYPE DECIMAL(18,3) USING "feesAmount"::numeric;

ALTER TABLE "Payment"
  ALTER COLUMN "amount" TYPE DECIMAL(18,3) USING "amount"::numeric,
  ALTER COLUMN "refundAmount" TYPE DECIMAL(18,3) USING "refundAmount"::numeric;

ALTER TABLE "Voucher"
  ALTER COLUMN "totalValue" TYPE DECIMAL(18,3) USING "totalValue"::numeric,
  ALTER COLUMN "usedValue" TYPE DECIMAL(18,3) USING "usedValue"::numeric;
