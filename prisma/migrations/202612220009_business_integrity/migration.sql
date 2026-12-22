CREATE INDEX "Booking_customerId_createdAt_idx" ON "Booking"("customerId", "createdAt");
CREATE INDEX "Booking_serviceId_transportationDate_idx" ON "Booking"("serviceId", "transportationDate");
CREATE INDEX "Booking_priceSnapshot_idx" ON "Booking"("priceSnapshot");
CREATE INDEX "BookingFinance_currency_completedAt_idx" ON "BookingFinance"("currency", "completedAt");
ALTER TABLE "BookingFinance" ADD CONSTRAINT "BookingFinance_nonnegative" CHECK ("grossAmount" >= 0 AND "companyCommission" >= 0 AND "driverPayout" >= 0);
ALTER TABLE "BookingFinance" ADD CONSTRAINT "BookingFinance_balanced" CHECK ("grossAmount" = "companyCommission" + "driverPayout");
ALTER TABLE "BookingFinance" ADD CONSTRAINT "BookingFinance_valid_rate" CHECK ("commissionRate" BETWEEN 0 AND 1);
