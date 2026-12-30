-- Free-text details the owner adds to a booking's invoice (additive, no data changes).
ALTER TABLE "Booking" ADD COLUMN "invoiceNote" VARCHAR(2000) NOT NULL DEFAULT '';
