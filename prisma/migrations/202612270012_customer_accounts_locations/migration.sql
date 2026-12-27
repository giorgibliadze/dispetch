-- Customer accounts, location-based pricing, configurable services and category icons.
-- Additive only: no existing column, row or relationship is removed or rewritten.
-- CreateEnum
CREATE TYPE "LocationZone" AS ENUM ('CITY', 'OUTSIDE_CITY');

-- AlterTable
ALTER TABLE "Booking" ADD COLUMN     "customerUserId" TEXT,
ADD COLUMN     "locationZone" "LocationZone",
ADD COLUMN     "serviceLocationId" TEXT;

-- AlterTable
ALTER TABLE "Service" ADD COLUMN     "locationPricing" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "sortOrder" INTEGER NOT NULL DEFAULT 0,
ALTER COLUMN "code" DROP NOT NULL;

-- AlterTable
ALTER TABLE "ServicePrice" ADD COLUMN     "locationId" TEXT,
ADD COLUMN     "zone" "LocationZone";

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "deletedAt" TIMESTAMP(3),
ADD COLUMN     "lastLoginAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "VehicleCategory" ADD COLUMN     "iconColor" VARCHAR(20) NOT NULL DEFAULT '',
ADD COLUMN     "iconImageId" TEXT,
ADD COLUMN     "iconMonochrome" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "ServiceLocation" (
    "id" TEXT NOT NULL,
    "nameKa" VARCHAR(80) NOT NULL,
    "nameEn" VARCHAR(80) NOT NULL,
    "nameRu" VARCHAR(80) NOT NULL,
    "mapCityId" VARCHAR(40),
    "isActive" BOOLEAN NOT NULL DEFAULT false,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "version" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ServiceLocation_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ServiceLocation_mapCityId_key" ON "ServiceLocation"("mapCityId");

-- CreateIndex
CREATE INDEX "ServiceLocation_isActive_sortOrder_idx" ON "ServiceLocation"("isActive", "sortOrder");

-- CreateIndex
CREATE INDEX "Booking_customerUserId_createdAt_idx" ON "Booking"("customerUserId", "createdAt");

-- CreateIndex
CREATE INDEX "ServicePrice_locationId_zone_isActive_idx" ON "ServicePrice"("locationId", "zone", "isActive");

-- CreateIndex
CREATE INDEX "User_role_createdAt_idx" ON "User"("role", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "VehicleCategory_iconImageId_key" ON "VehicleCategory"("iconImageId");

-- AddForeignKey
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_customerUserId_fkey" FOREIGN KEY ("customerUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_serviceLocationId_fkey" FOREIGN KEY ("serviceLocationId") REFERENCES "ServiceLocation"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VehicleCategory" ADD CONSTRAINT "VehicleCategory_iconImageId_fkey" FOREIGN KEY ("iconImageId") REFERENCES "StoredImage"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ServicePrice" ADD CONSTRAINT "ServicePrice_locationId_fkey" FOREIGN KEY ("locationId") REFERENCES "ServiceLocation"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- A zone is only meaningful together with a location.
ALTER TABLE "ServicePrice" ADD CONSTRAINT "ServicePrice_zone_location_check" CHECK ("zone" IS NULL OR "locationId" IS NOT NULL);
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_zone_location_check" CHECK ("locationZone" IS NULL OR "serviceLocationId" IS NOT NULL);

-- Fuel delivery is priced per location and zone (in the city / outside the city).
UPDATE "Service" SET "locationPricing" = true WHERE "code" = 'FUEL';

-- Display order follows the existing catalogue order (creation order).
UPDATE "Service" s SET "sortOrder" = o.n * 10
FROM (SELECT "id", row_number() OVER (ORDER BY "createdAt", "id") AS n FROM "Service") o
WHERE s."id" = o."id";

-- The coverage-map cities as selectable locations. All start inactive: a city is only
-- shown as served once an administrator confirms coverage by activating it.
INSERT INTO "ServiceLocation" ("id","nameKa","nameEn","nameRu","mapCityId","isActive","sortOrder","updatedAt") VALUES
('location-tbilisi','თბილისი','Tbilisi','Тбилиси','tbilisi',false,10,CURRENT_TIMESTAMP),
('location-batumi','ბათუმი','Batumi','Батуми','batumi',false,20,CURRENT_TIMESTAMP),
('location-kutaisi','ქუთაისი','Kutaisi','Кутаиси','kutaisi',false,30,CURRENT_TIMESTAMP),
('location-rustavi','რუსთავი','Rustavi','Рустави','rustavi',false,40,CURRENT_TIMESTAMP),
('location-gori','გორი','Gori','Гори','gori',false,50,CURRENT_TIMESTAMP),
('location-zugdidi','ზუგდიდი','Zugdidi','Зугдиди','zugdidi',false,60,CURRENT_TIMESTAMP),
('location-poti','ფოთი','Poti','Поти','poti',false,70,CURRENT_TIMESTAMP),
('location-telavi','თელავი','Telavi','Телави','telavi',false,80,CURRENT_TIMESTAMP),
('location-akhaltsikhe','ახალციხე','Akhaltsikhe','Ахалцихе','akhaltsikhe',false,90,CURRENT_TIMESTAMP),
('location-ozurgeti','ოზურგეთი','Ozurgeti','Озургети','ozurgeti',false,100,CURRENT_TIMESTAMP),
('location-khashuri','ხაშური','Khashuri','Хашури','khashuri',false,110,CURRENT_TIMESTAMP),
('location-samtredia','სამტრედია','Samtredia','Самтредиа','samtredia',false,120,CURRENT_TIMESTAMP),
('location-senaki','სენაკი','Senaki','Сенаки','senaki',false,130,CURRENT_TIMESTAMP),
('location-marneuli','მარნეული','Marneuli','Марнеули','marneuli',false,140,CURRENT_TIMESTAMP),
('location-zestaponi','ზესტაფონი','Zestaponi','Зестафони','zestaponi',false,150,CURRENT_TIMESTAMP),
('location-borjomi','ბორჯომი','Borjomi','Боржоми','borjomi',false,160,CURRENT_TIMESTAMP),
('location-mtskheta','მცხეთა','Mtskheta','Мцхета','mtskheta',false,170,CURRENT_TIMESTAMP),
('location-ambrolauri','ამბროლაური','Ambrolauri','Амбролаури','ambrolauri',false,180,CURRENT_TIMESTAMP),
('location-sokhumi','სოხუმი','Sokhumi','Сухуми','sokhumi',false,190,CURRENT_TIMESTAMP),
('location-tskhinvali','ცხინვალი','Tskhinvali','Цхинвали','tskhinvali',false,200,CURRENT_TIMESTAMP)
ON CONFLICT DO NOTHING;

-- Owners hold every permission implicitly; existing dispatchers receive the new
-- registered-customer permissions explicitly (owners can revoke them per employee).
UPDATE "User"
SET "permissions" = ARRAY(SELECT DISTINCT unnest("permissions" || ARRAY['CUSTOMER_ACCOUNT_READ','CUSTOMER_ACCOUNT_WRITE']::"OperationalPermission"[]))
WHERE "role" = 'DISPATCHER';
