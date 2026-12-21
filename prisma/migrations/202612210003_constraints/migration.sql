-- Enforce the same invariants when writes come from outside the application.
CREATE UNIQUE INDEX "Listing_active_vin_key" ON "Listing" ("vin") WHERE "status" NOT IN ('delivered', 'cancelled');
ALTER TABLE "Listing" ADD CONSTRAINT "Listing_price_range" CHECK ("price" BETWEEN 1 AND 100000);
ALTER TABLE "Driver" ADD CONSTRAINT "Driver_capacity_range" CHECK ("capacity" BETWEEN 1 AND 20);
ALTER TABLE "Driver" ADD CONSTRAINT "Driver_price_range" CHECK ("price" BETWEEN 1 AND 100000);
ALTER TABLE "Offer" ADD CONSTRAINT "Offer_price_range" CHECK ("price" BETWEEN 1 AND 100000);
