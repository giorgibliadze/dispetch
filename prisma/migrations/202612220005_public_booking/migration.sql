BEGIN;
-- CreateEnum
CREATE TYPE "DriverAvailability" AS ENUM ('AVAILABLE', 'BUSY', 'UNAVAILABLE');

-- CreateEnum
CREATE TYPE "PublicReviewStatus" AS ENUM ('DRAFT', 'PENDING_REVIEW', 'PUBLISHED', 'REJECTED');

-- CreateEnum
CREATE TYPE "VehicleCondition" AS ENUM ('RUNNING', 'NON_RUNNING', 'DAMAGED');

-- CreateEnum
CREATE TYPE "DriverPhotoKind" AS ENUM ('PROFILE', 'TRANSPORTER');

-- CreateEnum
CREATE TYPE "ImageProvider" AS ENUM ('POSTGRES', 'S3');

-- CreateEnum
CREATE TYPE "ContactMessageStatus" AS ENUM ('NEW', 'READ', 'ARCHIVED');

-- AlterTable
ALTER TABLE "Booking" ADD COLUMN     "manufacturer" VARCHAR(80) NOT NULL DEFAULT '',
ADD COLUMN     "model" VARCHAR(80) NOT NULL DEFAULT '',
ADD COLUMN     "preferredDriverId" TEXT,
ADD COLUMN     "preferredTime" VARCHAR(5),
ADD COLUMN     "productionYear" INTEGER,
ADD COLUMN     "submissionKey" VARCHAR(36),
ADD COLUMN     "submissionPayloadHash" VARCHAR(64),
ADD COLUMN     "vehicleAdditionalInfo" VARCHAR(2000) NOT NULL DEFAULT '',
ADD COLUMN     "vehicleCategoryId" TEXT,
ADD COLUMN     "vehicleCondition" "VehicleCondition";

-- AlterTable
ALTER TABLE "Driver" ADD COLUMN     "availability" "DriverAvailability" NOT NULL DEFAULT 'UNAVAILABLE',
ADD COLUMN     "publicConsent" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "publicDescription" VARCHAR(2000) NOT NULL DEFAULT '',
ADD COLUMN     "publicDisplayName" VARCHAR(120) NOT NULL DEFAULT '',
ADD COLUMN     "publicListingAuthorized" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "publicReviewStatus" "PublicReviewStatus" NOT NULL DEFAULT 'DRAFT',
ADD COLUMN     "publicReviewedAt" TIMESTAMP(3),
ADD COLUMN     "serviceAreas" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- CreateTable
CREATE TABLE "VehicleCategory" (
    "id" TEXT NOT NULL,
    "slug" VARCHAR(40) NOT NULL,
    "nameKa" VARCHAR(80) NOT NULL,
    "nameEn" VARCHAR(80) NOT NULL,
    "nameRu" VARCHAR(80) NOT NULL,
    "descriptionKa" VARCHAR(500) NOT NULL,
    "descriptionEn" VARCHAR(500) NOT NULL,
    "descriptionRu" VARCHAR(500) NOT NULL,
    "vehicleTypesKa" VARCHAR(300) NOT NULL,
    "vehicleTypesEn" VARCHAR(300) NOT NULL,
    "vehicleTypesRu" VARCHAR(300) NOT NULL,
    "builtinImage" VARCHAR(100) NOT NULL DEFAULT '',
    "imageId" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "version" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "VehicleCategory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DriverVehicleCategory" (
    "driverId" TEXT NOT NULL,
    "categoryId" TEXT NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DriverVehicleCategory_pkey" PRIMARY KEY ("driverId","categoryId")
);

-- CreateTable
CREATE TABLE "StoredImage" (
    "id" TEXT NOT NULL,
    "provider" "ImageProvider" NOT NULL,
    "objectKey" TEXT NOT NULL,
    "data" BYTEA,
    "mimeType" VARCHAR(40) NOT NULL DEFAULT 'image/webp',
    "byteSize" INTEGER NOT NULL,
    "width" INTEGER NOT NULL,
    "height" INTEGER NOT NULL,
    "sha256" VARCHAR(64) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StoredImage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DriverPhoto" (
    "id" TEXT NOT NULL,
    "driverId" TEXT NOT NULL,
    "imageId" TEXT NOT NULL,
    "kind" "DriverPhotoKind" NOT NULL,
    "hiddenAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DriverPhoto_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BookingPhoto" (
    "id" TEXT NOT NULL,
    "bookingId" TEXT NOT NULL,
    "imageId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BookingPhoto_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ContactMessage" (
    "id" TEXT NOT NULL,
    "fullName" VARCHAR(160) NOT NULL,
    "phone" VARCHAR(30) NOT NULL,
    "email" VARCHAR(254) NOT NULL,
    "subject" VARCHAR(160) NOT NULL,
    "message" VARCHAR(4000) NOT NULL,
    "status" "ContactMessageStatus" NOT NULL DEFAULT 'NEW',
    "version" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ContactMessage_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "VehicleCategory_slug_key" ON "VehicleCategory"("slug");

-- CreateIndex
CREATE INDEX "VehicleCategory_isActive_sortOrder_idx" ON "VehicleCategory"("isActive", "sortOrder");

-- CreateIndex
CREATE INDEX "DriverVehicleCategory_categoryId_enabled_idx" ON "DriverVehicleCategory"("categoryId", "enabled");

-- CreateIndex
CREATE UNIQUE INDEX "StoredImage_objectKey_key" ON "StoredImage"("objectKey");

-- CreateIndex
CREATE UNIQUE INDEX "DriverPhoto_imageId_key" ON "DriverPhoto"("imageId");

-- CreateIndex
CREATE INDEX "DriverPhoto_driverId_kind_hiddenAt_idx" ON "DriverPhoto"("driverId", "kind", "hiddenAt");

-- CreateIndex
CREATE UNIQUE INDEX "BookingPhoto_imageId_key" ON "BookingPhoto"("imageId");

-- CreateIndex
CREATE INDEX "BookingPhoto_bookingId_idx" ON "BookingPhoto"("bookingId");

-- CreateIndex
CREATE INDEX "ContactMessage_status_createdAt_idx" ON "ContactMessage"("status", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "Booking_submissionKey_key" ON "Booking"("submissionKey");

-- AddForeignKey
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_vehicleCategoryId_fkey" FOREIGN KEY ("vehicleCategoryId") REFERENCES "VehicleCategory"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_preferredDriverId_fkey" FOREIGN KEY ("preferredDriverId") REFERENCES "Driver"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VehicleCategory" ADD CONSTRAINT "VehicleCategory_imageId_fkey" FOREIGN KEY ("imageId") REFERENCES "StoredImage"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DriverVehicleCategory" ADD CONSTRAINT "DriverVehicleCategory_driverId_fkey" FOREIGN KEY ("driverId") REFERENCES "Driver"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DriverVehicleCategory" ADD CONSTRAINT "DriverVehicleCategory_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "VehicleCategory"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DriverPhoto" ADD CONSTRAINT "DriverPhoto_driverId_fkey" FOREIGN KEY ("driverId") REFERENCES "Driver"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DriverPhoto" ADD CONSTRAINT "DriverPhoto_imageId_fkey" FOREIGN KEY ("imageId") REFERENCES "StoredImage"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BookingPhoto" ADD CONSTRAINT "BookingPhoto_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "Booking"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BookingPhoto" ADD CONSTRAINT "BookingPhoto_imageId_fkey" FOREIGN KEY ("imageId") REFERENCES "StoredImage"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


INSERT INTO "VehicleCategory" ("id","slug","nameKa","nameEn","nameRu","descriptionKa","descriptionEn","descriptionRu","vehicleTypesKa","vehicleTypesEn","vehicleTypesRu","builtinImage","sortOrder","updatedAt") VALUES ('category-small','small','პატარა','Small','Малый','ჰეჩბეკი / კომპაქტური ავტომობილი','Hatchback / compact vehicle','Хэтчбек / компактный автомобиль','ჰეჩბეკი, კომპაქტური','Hatchback, Compact','Хэтчбек, Компактный','/vehicles/small.svg','0',CURRENT_TIMESTAMP) ON CONFLICT ("slug") DO NOTHING;

INSERT INTO "VehicleCategory" ("id","slug","nameKa","nameEn","nameRu","descriptionKa","descriptionEn","descriptionRu","vehicleTypesKa","vehicleTypesEn","vehicleTypesRu","builtinImage","sortOrder","updatedAt") VALUES ('category-medium','medium','საშუალო','Medium','Средний','სედანი / კუპე','Sedan / coupe','Седан / купе','სედანი, კუპე','Sedan, Coupe','Седан, Купе','/vehicles/medium.svg','10',CURRENT_TIMESTAMP) ON CONFLICT ("slug") DO NOTHING;

INSERT INTO "VehicleCategory" ("id","slug","nameKa","nameEn","nameRu","descriptionKa","descriptionEn","descriptionRu","vehicleTypesKa","vehicleTypesEn","vehicleTypesRu","builtinImage","sortOrder","updatedAt") VALUES ('category-large','large','დიდი','Large','Большой','SUV / კროსოვერი','SUV / crossover','Внедорожник / кроссовер','SUV, კროსოვერი','SUV, Crossover','Внедорожник, Кроссовер','/vehicles/large.svg','20',CURRENT_TIMESTAMP) ON CONFLICT ("slug") DO NOTHING;

INSERT INTO "VehicleCategory" ("id","slug","nameKa","nameEn","nameRu","descriptionKa","descriptionEn","descriptionRu","vehicleTypesKa","vehicleTypesEn","vehicleTypesRu","builtinImage","sortOrder","updatedAt") VALUES ('category-oversized','oversized','არაგაბარიტული','Oversized','Крупногабаритный','პიკაპი / ვენი / მიკროავტობუსი','Pickup / van / minibus','Пикап / фургон / микроавтобус','პიკაპი, ვენი, მიკროავტობუსი','Pickup, Van, Minibus','Пикап, Фургон, Микроавтобус','/vehicles/oversized.svg','30',CURRENT_TIMESTAMP) ON CONFLICT ("slug") DO NOTHING;

CREATE UNIQUE INDEX "DriverPhoto_one_active_profile" ON "DriverPhoto" ("driverId") WHERE "kind"='PROFILE' AND "hiddenAt" IS NULL;
ALTER TABLE "StoredImage" ADD CONSTRAINT "StoredImage_valid_size" CHECK ("byteSize">0 AND "byteSize"<=5242880 AND "width">0 AND "height">0);
ALTER TABLE "StoredImage" ADD CONSTRAINT "StoredImage_provider_data" CHECK (("provider"='POSTGRES' AND "data" IS NOT NULL) OR ("provider"='S3' AND "data" IS NULL));
ALTER TABLE "Driver" ADD CONSTRAINT "Driver_public_consent" CHECK (NOT "publicListingAuthorized" OR ("publicConsent" AND "publicReviewStatus"='PUBLISHED'));
CREATE INDEX "Driver_public_directory_idx" ON "Driver" ("publicListingAuthorized","approvalStatus","availability");
CREATE INDEX "Booking_vehicleCategoryId_idx" ON "Booking" ("vehicleCategoryId");
CREATE INDEX "Booking_preferredDriverId_idx" ON "Booking" ("preferredDriverId");

COMMIT;
