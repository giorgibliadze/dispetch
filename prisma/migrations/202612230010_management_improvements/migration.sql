-- Additive only: retain all users, prices, bookings and accounting history.
ALTER TABLE "Driver" ADD COLUMN "personalIdCipher" TEXT, ADD COLUMN "personalIdLookup" VARCHAR(64), ADD COLUMN "personalIdLast4" VARCHAR(4);
CREATE UNIQUE INDEX "Driver_personalIdLookup_key" ON "Driver"("personalIdLookup");
ALTER TABLE "ServicePrice" ADD COLUMN "isTemporary" BOOLEAN NOT NULL DEFAULT false, ADD COLUMN "confirmedAt" TIMESTAMP(3);
CREATE INDEX "Booking_completionDate_status_idx" ON "Booking"("completionDate", "status");
CREATE INDEX "Booking_vehicleCategoryId_transportationDate_idx" ON "Booking"("vehicleCategoryId", "transportationDate");
