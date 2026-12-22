-- CreateEnum
CREATE TYPE "VehicleBodyType" AS ENUM ('SEDAN', 'SUV', 'HATCHBACK', 'PICKUP', 'MINIBUS');

-- CreateEnum
CREATE TYPE "ServiceKind" AS ENUM ('TRANSPORT', 'SOS', 'FUEL', 'TOW', 'DRIVER');

-- CreateEnum
CREATE TYPE "DocumentScope" AS ENUM ('DRIVER', 'DISPATCHER', 'CUSTOMER');

-- CreateEnum
CREATE TYPE "DocumentKind" AS ENUM ('IDENTITY_FRONT', 'IDENTITY_BACK', 'LICENSE_FRONT', 'LICENSE_BACK', 'INSURANCE_FRONT', 'INSURANCE_BACK', 'TRANSPORTER');

-- CreateEnum
CREATE TYPE "DocumentReviewStatus" AS ENUM ('SUBMITTED', 'APPROVED', 'REJECTED');

-- AlterTable
ALTER TABLE "Driver" ADD COLUMN     "deletedAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "Booking" ADD COLUMN     "containerNumber" VARCHAR(40),
ADD COLUMN     "customerFirstName" VARCHAR(80),
ADD COLUMN     "customerId" TEXT,
ADD COLUMN     "customerLastName" VARCHAR(80),
ADD COLUMN     "durationMinutes" INTEGER,
ADD COLUMN     "engineStarts" BOOLEAN,
ADD COLUMN     "priceCurrency" VARCHAR(3) NOT NULL DEFAULT 'GEL',
ADD COLUMN     "priceRuleId" TEXT,
ADD COLUMN     "priceSnapshot" DECIMAL(14,2),
ADD COLUMN     "requestedEnd" TIMESTAMPTZ(3),
ADD COLUMN     "requestedStart" TIMESTAMPTZ(3),
ADD COLUMN     "serviceId" TEXT,
ADD COLUMN     "transporterTypeId" TEXT,
ADD COLUMN     "vehicleBodyType" "VehicleBodyType",
ADD COLUMN     "vehicleDrives" BOOLEAN,
ADD COLUMN     "vehicleRecordId" TEXT;

-- AlterTable
ALTER TABLE "FinancialTransaction" ADD COLUMN     "ledgerKey" TEXT;

-- CreateTable
CREATE TABLE "BusinessSettings" (
    "id" TEXT NOT NULL DEFAULT 'default',
    "legalName" VARCHAR(160) NOT NULL DEFAULT 'georgiandispetch',
    "registrationNumber" VARCHAR(80),
    "legalAddress" VARCHAR(240),
    "invoiceLegalConfirmed" BOOLEAN NOT NULL DEFAULT false,
    "taxLabel" VARCHAR(80),
    "taxRate" DECIMAL(5,4),
    "documentRetentionDays" INTEGER,
    "retentionPolicy" VARCHAR(2000),
    "emergencyAlwaysAvailable" BOOLEAN NOT NULL DEFAULT false,
    "version" INTEGER NOT NULL DEFAULT 0,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BusinessSettings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DispatcherProfile" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "personalIdCipher" TEXT,
    "personalIdLookup" VARCHAR(64),
    "personalIdLast4" VARCHAR(4),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DispatcherProfile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Customer" (
    "id" TEXT NOT NULL,
    "firstName" VARCHAR(80) NOT NULL,
    "lastName" VARCHAR(80) NOT NULL,
    "phone" VARCHAR(30) NOT NULL,
    "email" VARCHAR(254),
    "personalIdCipher" TEXT NOT NULL,
    "personalIdLookup" VARCHAR(64) NOT NULL,
    "personalIdLast4" VARCHAR(4) NOT NULL,
    "verifiedAt" TIMESTAMP(3),
    "archivedAt" TIMESTAMP(3),
    "version" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Customer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Vehicle" (
    "id" TEXT NOT NULL,
    "customerId" TEXT NOT NULL,
    "manufacturer" VARCHAR(80) NOT NULL,
    "model" VARCHAR(80) NOT NULL,
    "productionYear" INTEGER,
    "bodyType" "VehicleBodyType",
    "vin" VARCHAR(17),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Vehicle_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PrivateDocument" (
    "id" TEXT NOT NULL,
    "scope" "DocumentScope" NOT NULL,
    "kind" "DocumentKind" NOT NULL,
    "ownerUserId" TEXT,
    "driverId" TEXT,
    "dispatcherId" TEXT,
    "customerId" TEXT,
    "bookingId" TEXT,
    "provider" "ImageProvider" NOT NULL DEFAULT 'POSTGRES',
    "objectKey" TEXT,
    "encryptedData" BYTEA,
    "mimeType" VARCHAR(40) NOT NULL DEFAULT 'image/webp',
    "byteSize" INTEGER NOT NULL,
    "status" "DocumentReviewStatus" NOT NULL DEFAULT 'SUBMITTED',
    "reviewNote" VARCHAR(1000) NOT NULL DEFAULT '',
    "reviewedAt" TIMESTAMP(3),
    "replacedAt" TIMESTAMP(3),
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "purgedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PrivateDocument_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Service" (
    "id" TEXT NOT NULL,
    "code" "ServiceKind" NOT NULL,
    "nameKa" VARCHAR(100) NOT NULL,
    "nameEn" VARCHAR(100) NOT NULL,
    "nameRu" VARCHAR(100) NOT NULL,
    "descriptionKa" VARCHAR(1500) NOT NULL,
    "descriptionEn" VARCHAR(1500) NOT NULL,
    "descriptionRu" VARCHAR(1500) NOT NULL,
    "imagePath" VARCHAR(240) NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT false,
    "requiresVehicle" BOOLEAN NOT NULL DEFAULT true,
    "requiresCategory" BOOLEAN NOT NULL DEFAULT true,
    "requiresContainer" BOOLEAN NOT NULL DEFAULT false,
    "durationMinutes" INTEGER NOT NULL DEFAULT 60,
    "slotIntervalMinutes" INTEGER NOT NULL DEFAULT 30,
    "version" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Service_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TransporterType" (
    "id" TEXT NOT NULL,
    "nameKa" VARCHAR(100) NOT NULL,
    "nameEn" VARCHAR(100) NOT NULL,
    "nameRu" VARCHAR(100) NOT NULL,
    "description" VARCHAR(1000) NOT NULL DEFAULT '',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TransporterType_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DriverCapability" (
    "id" TEXT NOT NULL,
    "capabilityKey" TEXT NOT NULL,
    "driverId" TEXT NOT NULL,
    "serviceId" TEXT NOT NULL,
    "transporterTypeId" TEXT,
    "vehicleTypes" "VehicleBodyType"[] DEFAULT ARRAY[]::"VehicleBodyType"[],
    "supportsNonDriving" BOOLEAN NOT NULL DEFAULT false,
    "supportsNonStarting" BOOLEAN NOT NULL DEFAULT false,
    "maxVehicles" INTEGER NOT NULL DEFAULT 1,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "reviewedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DriverCapability_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DriverWorkingSchedule" (
    "id" TEXT NOT NULL,
    "driverId" TEXT NOT NULL,
    "weekday" INTEGER NOT NULL,
    "startMinute" INTEGER NOT NULL,
    "endMinute" INTEGER NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DriverWorkingSchedule_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DriverUnavailablePeriod" (
    "id" TEXT NOT NULL,
    "driverId" TEXT NOT NULL,
    "startsAt" TIMESTAMPTZ(3) NOT NULL,
    "endsAt" TIMESTAMPTZ(3) NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "reason" VARCHAR(500) NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DriverUnavailablePeriod_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ServicePrice" (
    "id" TEXT NOT NULL,
    "serviceId" TEXT NOT NULL,
    "categoryId" TEXT,
    "transporterTypeId" TEXT,
    "routeKey" VARCHAR(160) NOT NULL DEFAULT '',
    "amount" DECIMAL(14,2) NOT NULL,
    "currency" VARCHAR(3) NOT NULL DEFAULT 'GEL',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "version" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ServicePrice_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BookingFinance" (
    "id" TEXT NOT NULL,
    "bookingId" TEXT NOT NULL,
    "grossAmount" DECIMAL(14,2) NOT NULL,
    "commissionRate" DECIMAL(5,4) NOT NULL,
    "companyCommission" DECIMAL(14,2) NOT NULL,
    "driverPayout" DECIMAL(14,2) NOT NULL,
    "currency" VARCHAR(3) NOT NULL,
    "completedAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BookingFinance_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Invoice" (
    "id" TEXT NOT NULL,
    "bookingId" TEXT NOT NULL,
    "number" VARCHAR(80) NOT NULL,
    "revision" INTEGER NOT NULL,
    "language" VARCHAR(2) NOT NULL,
    "snapshot" JSONB NOT NULL,
    "pdf" BYTEA NOT NULL,
    "issuedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "voidedAt" TIMESTAMP(3),
    "voidReason" VARCHAR(1000),

    CONSTRAINT "Invoice_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "DispatcherProfile_userId_key" ON "DispatcherProfile"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "DispatcherProfile_personalIdLookup_key" ON "DispatcherProfile"("personalIdLookup");

-- CreateIndex
CREATE UNIQUE INDEX "Customer_personalIdLookup_key" ON "Customer"("personalIdLookup");

-- CreateIndex
CREATE INDEX "Customer_phone_idx" ON "Customer"("phone");

-- CreateIndex
CREATE INDEX "Customer_lastName_firstName_idx" ON "Customer"("lastName", "firstName");

-- CreateIndex
CREATE INDEX "Vehicle_customerId_idx" ON "Vehicle"("customerId");

-- CreateIndex
CREATE UNIQUE INDEX "PrivateDocument_objectKey_key" ON "PrivateDocument"("objectKey");

-- CreateIndex
CREATE INDEX "PrivateDocument_driverId_kind_replacedAt_idx" ON "PrivateDocument"("driverId", "kind", "replacedAt");

-- CreateIndex
CREATE INDEX "PrivateDocument_dispatcherId_kind_replacedAt_idx" ON "PrivateDocument"("dispatcherId", "kind", "replacedAt");

-- CreateIndex
CREATE INDEX "PrivateDocument_customerId_idx" ON "PrivateDocument"("customerId");

-- CreateIndex
CREATE INDEX "PrivateDocument_expiresAt_purgedAt_idx" ON "PrivateDocument"("expiresAt", "purgedAt");

-- CreateIndex
CREATE UNIQUE INDEX "Service_code_key" ON "Service"("code");

-- CreateIndex
CREATE UNIQUE INDEX "DriverCapability_capabilityKey_key" ON "DriverCapability"("capabilityKey");

-- CreateIndex
CREATE INDEX "DriverCapability_driverId_serviceId_enabled_idx" ON "DriverCapability"("driverId", "serviceId", "enabled");

-- CreateIndex
CREATE UNIQUE INDEX "DriverWorkingSchedule_driverId_weekday_startMinute_key" ON "DriverWorkingSchedule"("driverId", "weekday", "startMinute");

-- CreateIndex
CREATE INDEX "DriverUnavailablePeriod_driverId_startsAt_endsAt_idx" ON "DriverUnavailablePeriod"("driverId", "startsAt", "endsAt");

-- CreateIndex
CREATE INDEX "ServicePrice_serviceId_categoryId_transporterTypeId_isActiv_idx" ON "ServicePrice"("serviceId", "categoryId", "transporterTypeId", "isActive");

-- CreateIndex
CREATE UNIQUE INDEX "BookingFinance_bookingId_key" ON "BookingFinance"("bookingId");

-- CreateIndex
CREATE UNIQUE INDEX "Invoice_number_key" ON "Invoice"("number");

-- CreateIndex
CREATE INDEX "Invoice_bookingId_voidedAt_idx" ON "Invoice"("bookingId", "voidedAt");

-- CreateIndex
CREATE UNIQUE INDEX "Invoice_bookingId_revision_key" ON "Invoice"("bookingId", "revision");

-- CreateIndex
CREATE UNIQUE INDEX "FinancialTransaction_ledgerKey_key" ON "FinancialTransaction"("ledgerKey");

-- AddForeignKey
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "Customer"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_serviceId_fkey" FOREIGN KEY ("serviceId") REFERENCES "Service"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_transporterTypeId_fkey" FOREIGN KEY ("transporterTypeId") REFERENCES "TransporterType"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_vehicleRecordId_fkey" FOREIGN KEY ("vehicleRecordId") REFERENCES "Vehicle"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_priceRuleId_fkey" FOREIGN KEY ("priceRuleId") REFERENCES "ServicePrice"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DispatcherProfile" ADD CONSTRAINT "DispatcherProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Vehicle" ADD CONSTRAINT "Vehicle_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "Customer"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PrivateDocument" ADD CONSTRAINT "PrivateDocument_ownerUserId_fkey" FOREIGN KEY ("ownerUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PrivateDocument" ADD CONSTRAINT "PrivateDocument_driverId_fkey" FOREIGN KEY ("driverId") REFERENCES "Driver"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PrivateDocument" ADD CONSTRAINT "PrivateDocument_dispatcherId_fkey" FOREIGN KEY ("dispatcherId") REFERENCES "DispatcherProfile"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PrivateDocument" ADD CONSTRAINT "PrivateDocument_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "Customer"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PrivateDocument" ADD CONSTRAINT "PrivateDocument_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "Booking"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DriverCapability" ADD CONSTRAINT "DriverCapability_driverId_fkey" FOREIGN KEY ("driverId") REFERENCES "Driver"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DriverCapability" ADD CONSTRAINT "DriverCapability_serviceId_fkey" FOREIGN KEY ("serviceId") REFERENCES "Service"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DriverCapability" ADD CONSTRAINT "DriverCapability_transporterTypeId_fkey" FOREIGN KEY ("transporterTypeId") REFERENCES "TransporterType"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DriverWorkingSchedule" ADD CONSTRAINT "DriverWorkingSchedule_driverId_fkey" FOREIGN KEY ("driverId") REFERENCES "Driver"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DriverUnavailablePeriod" ADD CONSTRAINT "DriverUnavailablePeriod_driverId_fkey" FOREIGN KEY ("driverId") REFERENCES "Driver"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ServicePrice" ADD CONSTRAINT "ServicePrice_serviceId_fkey" FOREIGN KEY ("serviceId") REFERENCES "Service"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ServicePrice" ADD CONSTRAINT "ServicePrice_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "VehicleCategory"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ServicePrice" ADD CONSTRAINT "ServicePrice_transporterTypeId_fkey" FOREIGN KEY ("transporterTypeId") REFERENCES "TransporterType"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BookingFinance" ADD CONSTRAINT "BookingFinance_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "Booking"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Invoice" ADD CONSTRAINT "Invoice_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "Booking"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Existing bookings keep NULL time ranges. New confirmed ranges are exclusive.
CREATE EXTENSION IF NOT EXISTS btree_gist;
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_valid_time_range" CHECK (("requestedStart" IS NULL AND "requestedEnd" IS NULL) OR ("requestedStart" IS NOT NULL AND "requestedEnd" > "requestedStart"));
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_consistent_condition" CHECK ("vehicleDrives" IS NOT TRUE OR "engineStarts" IS TRUE);
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_positive_price" CHECK ("priceSnapshot" IS NULL OR "priceSnapshot" >= 0);
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_driver_time_exclusion" EXCLUDE USING gist ("assignedDriverId" WITH =, tstzrange("requestedStart", "requestedEnd", '[)') WITH &&) WHERE ("assignedDriverId" IS NOT NULL AND "requestedStart" IS NOT NULL AND "requestedEnd" IS NOT NULL AND "status" <> 'CANCELLED' AND "archivedAt" IS NULL);
ALTER TABLE "DriverWorkingSchedule" ADD CONSTRAINT "DriverWorkingSchedule_valid_window" CHECK ("weekday" BETWEEN 0 AND 6 AND "startMinute" >= 0 AND "endMinute" <= 1440 AND "endMinute" > "startMinute");
ALTER TABLE "DriverUnavailablePeriod" ADD CONSTRAINT "DriverUnavailablePeriod_valid_range" CHECK ("endsAt" > "startsAt");
ALTER TABLE "Service" ADD CONSTRAINT "Service_valid_duration" CHECK ("durationMinutes" BETWEEN 5 AND 1440 AND "slotIntervalMinutes" BETWEEN 5 AND 240);
ALTER TABLE "ServicePrice" ADD CONSTRAINT "ServicePrice_valid_amount" CHECK ("amount" >= 0);
ALTER TABLE "PrivateDocument" ADD CONSTRAINT "PrivateDocument_exact_parent" CHECK (("scope" = 'DRIVER' AND "driverId" IS NOT NULL AND "dispatcherId" IS NULL AND "customerId" IS NULL) OR ("scope" = 'DISPATCHER' AND "dispatcherId" IS NOT NULL AND "driverId" IS NULL AND "customerId" IS NULL) OR ("scope" = 'CUSTOMER' AND "customerId" IS NOT NULL AND "driverId" IS NULL AND "dispatcherId" IS NULL));
ALTER TABLE "BusinessSettings" ADD CONSTRAINT "BusinessSettings_valid_retention" CHECK ("documentRetentionDays" IS NULL OR "documentRetentionDays" BETWEEN 1 AND 3650);
-- Remove obsolete dispatcher privileges without changing authentication or accounts.
UPDATE "User" SET "permissions" = array_remove("permissions", 'DRIVER_WRITE'::"OperationalPermission") WHERE "role" = 'DISPATCHER';
-- No prices, capabilities or working hours are invented. Additional services require owner activation.
INSERT INTO "BusinessSettings" ("id", "legalName", "updatedAt") VALUES ('default', 'georgiandispetch', CURRENT_TIMESTAMP) ON CONFLICT DO NOTHING;
INSERT INTO "Service" ("id", "code", "nameKa", "nameEn", "nameRu", "descriptionKa", "descriptionEn", "descriptionRu", "imagePath", "isActive", "requiresVehicle", "requiresCategory", "updatedAt") VALUES
('service-transport','TRANSPORT','ავტომობილის გადაზიდვა','Vehicle transportation','Перевозка автомобиля','ავტომობილის გადაზიდვის მოთხოვნა','Request vehicle transportation','Заявка на перевозку автомобиля','/images/about/vehicle-carrier.webp',true,true,true,CURRENT_TIMESTAMP),
('service-sos','SOS','საგზაო დახმარება','SOS roadside assistance','Помощь на дороге','დაუკავშირდით დისპეტჩერს საგზაო დახმარებისთვის','Contact the dispatcher for roadside assistance','Свяжитесь с диспетчером для помощи на дороге','/images/about/vehicle-carrier.webp',false,true,false,CURRENT_TIMESTAMP),
('service-fuel','FUEL','საწვავის მიწოდება','Fuel delivery','Доставка топлива','საწვავის მიწოდების მოთხოვნა','Request fuel delivery','Заявка на доставку топлива','/images/about/vehicle-carrier.webp',false,false,false,CURRENT_TIMESTAMP),
('service-tow','TOW','ევაკუატორი','Tow truck service','Эвакуатор','ავტომობილის ევაკუაციის მოთხოვნა','Request vehicle recovery and transportation','Заявка на эвакуацию автомобиля','/images/about/vehicle-carrier.webp',false,true,false,CURRENT_TIMESTAMP),
('service-driver','DRIVER','მძღოლის მომსახურება','Driver service','Услуги водителя','პროფესიონალი მძღოლის მოთხოვნა','Request a professional driver','Заказ профессионального водителя','/images/about/vehicle-carrier.webp',false,true,false,CURRENT_TIMESTAMP)
ON CONFLICT DO NOTHING;
