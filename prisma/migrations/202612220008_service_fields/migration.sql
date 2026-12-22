ALTER TABLE "Booking" ADD COLUMN "serviceDetails" JSONB NOT NULL DEFAULT '{}';

UPDATE "Service" SET "imagePath" = '/services/sos.svg' WHERE "code"='SOS' AND "imagePath"='/images/about/vehicle-carrier.webp';
UPDATE "Service" SET "imagePath" = '/services/fuel.svg' WHERE "code"='FUEL' AND "imagePath"='/images/about/vehicle-carrier.webp';
UPDATE "Service" SET "imagePath" = '/services/tow.svg' WHERE "code"='TOW' AND "imagePath"='/images/about/vehicle-carrier.webp';
UPDATE "Service" SET "imagePath" = '/services/driver.svg' WHERE "code"='DRIVER' AND "imagePath"='/images/about/vehicle-carrier.webp';
