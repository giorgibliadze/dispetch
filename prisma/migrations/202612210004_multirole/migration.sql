BEGIN;
-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('GUEST', 'DRIVER', 'DISPATCHER', 'OWNER');

-- CreateEnum
CREATE TYPE "DriverApprovalStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED', 'SUSPENDED');

-- CreateEnum
CREATE TYPE "BookingStatus" AS ENUM ('IN_PROGRESS', 'COMPLETED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "TransactionType" AS ENUM ('REVENUE', 'DRIVER_PAYMENT', 'TRANSPORT_EXPENSE', 'ADDITIONAL_EXPENSE');

-- CreateEnum
CREATE TYPE "PaymentStatus" AS ENUM ('PAID', 'UNPAID');

-- CreateEnum
CREATE TYPE "OperationalPermission" AS ENUM ('BOOKING_READ', 'BOOKING_WRITE', 'BOOKING_ASSIGN', 'BOOKING_STATUS', 'DRIVER_READ', 'DRIVER_WRITE', 'DRIVER_REVIEW');

-- AlterTable
ALTER TABLE "Driver" ADD COLUMN     "approvalStatus" "DriverApprovalStatus" NOT NULL DEFAULT 'PENDING',
ADD COLUMN     "legacyName" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "licensePlate" VARCHAR(30) NOT NULL DEFAULT '',
ADD COLUMN     "userId" TEXT,
ADD COLUMN     "vehicleDescription" VARCHAR(160) NOT NULL DEFAULT '',
ADD COLUMN     "version" INTEGER NOT NULL DEFAULT 0,
ALTER COLUMN "capacity" SET DEFAULT 1,
ALTER COLUMN "price" SET DEFAULT 1,
ALTER COLUMN "data" SET DEFAULT '{}';

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "email" VARCHAR(254) NOT NULL,
    "phone" VARCHAR(30) NOT NULL,
    "firstName" VARCHAR(80) NOT NULL,
    "lastName" VARCHAR(80) NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "role" "UserRole" NOT NULL DEFAULT 'DRIVER',
    "permissions" "OperationalPermission"[] DEFAULT ARRAY[]::"OperationalPermission"[],
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "termsAcceptedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Session" (
    "id" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "revokedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Session_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PasswordReset" (
    "id" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "usedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PasswordReset_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Booking" (
    "id" TEXT NOT NULL,
    "reference" TEXT NOT NULL,
    "legacyListingId" INTEGER,
    "customerName" VARCHAR(160) NOT NULL,
    "customerPhone" VARCHAR(30) NOT NULL DEFAULT '',
    "customerEmail" VARCHAR(254),
    "vehicle" VARCHAR(160) NOT NULL,
    "vin" VARCHAR(17),
    "pickup" VARCHAR(240) NOT NULL,
    "destination" VARCHAR(240) NOT NULL,
    "transportationDate" DATE NOT NULL,
    "customerNote" VARCHAR(2000) NOT NULL DEFAULT '',
    "internalNotes" VARCHAR(4000) NOT NULL DEFAULT '',
    "assignedDriverId" TEXT,
    "status" "BookingStatus" NOT NULL DEFAULT 'IN_PROGRESS',
    "completionDate" TIMESTAMP(3),
    "cancellationReason" VARCHAR(1000),
    "archivedAt" TIMESTAMP(3),
    "createdById" TEXT,
    "version" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Booking_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BookingStatusHistory" (
    "id" TEXT NOT NULL,
    "bookingId" TEXT NOT NULL,
    "fromStatus" "BookingStatus",
    "toStatus" "BookingStatus" NOT NULL,
    "reason" VARCHAR(1000),
    "actorId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BookingStatusHistory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BookingAssignmentHistory" (
    "id" TEXT NOT NULL,
    "bookingId" TEXT NOT NULL,
    "previousDriverId" TEXT,
    "nextDriverId" TEXT,
    "actorId" TEXT,
    "reason" VARCHAR(1000),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BookingAssignmentHistory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FinancialTransaction" (
    "id" TEXT NOT NULL,
    "bookingId" TEXT,
    "driverId" TEXT,
    "type" "TransactionType" NOT NULL,
    "paymentStatus" "PaymentStatus" NOT NULL DEFAULT 'UNPAID',
    "amount" DECIMAL(14,2) NOT NULL,
    "currency" VARCHAR(3) NOT NULL DEFAULT 'GEL',
    "occurredAt" DATE NOT NULL,
    "note" VARCHAR(2000) NOT NULL DEFAULT '',
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FinancialTransaction_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AuditLog" (
    "id" TEXT NOT NULL,
    "actorId" TEXT,
    "action" VARCHAR(80) NOT NULL,
    "resourceType" VARCHAR(40) NOT NULL,
    "resourceId" TEXT NOT NULL,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RateLimitBucket" (
    "key" TEXT NOT NULL,
    "count" INTEGER NOT NULL DEFAULT 0,
    "resetAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RateLimitBucket_pkey" PRIMARY KEY ("key")
);

-- CreateTable
CREATE TABLE "EmailOutbox" (
    "id" TEXT NOT NULL,
    "recipient" VARCHAR(254) NOT NULL,
    "subject" VARCHAR(200) NOT NULL,
    "text" TEXT NOT NULL,
    "sentAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "EmailOutbox_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "User_phone_key" ON "User"("phone");

-- CreateIndex
CREATE INDEX "User_role_isActive_idx" ON "User"("role", "isActive");

-- CreateIndex
CREATE UNIQUE INDEX "Session_tokenHash_key" ON "Session"("tokenHash");

-- CreateIndex
CREATE INDEX "Session_userId_expiresAt_idx" ON "Session"("userId", "expiresAt");

-- CreateIndex
CREATE UNIQUE INDEX "PasswordReset_tokenHash_key" ON "PasswordReset"("tokenHash");

-- CreateIndex
CREATE INDEX "PasswordReset_userId_expiresAt_idx" ON "PasswordReset"("userId", "expiresAt");

-- CreateIndex
CREATE UNIQUE INDEX "Booking_reference_key" ON "Booking"("reference");

-- CreateIndex
CREATE UNIQUE INDEX "Booking_legacyListingId_key" ON "Booking"("legacyListingId");

-- CreateIndex
CREATE INDEX "Booking_status_transportationDate_idx" ON "Booking"("status", "transportationDate");

-- CreateIndex
CREATE INDEX "Booking_assignedDriverId_status_idx" ON "Booking"("assignedDriverId", "status");

-- CreateIndex
CREATE INDEX "Booking_customerName_idx" ON "Booking"("customerName");

-- CreateIndex
CREATE INDEX "Booking_archivedAt_createdAt_idx" ON "Booking"("archivedAt", "createdAt");

-- CreateIndex
CREATE INDEX "BookingStatusHistory_bookingId_createdAt_idx" ON "BookingStatusHistory"("bookingId", "createdAt");

-- CreateIndex
CREATE INDEX "BookingAssignmentHistory_bookingId_createdAt_idx" ON "BookingAssignmentHistory"("bookingId", "createdAt");

-- CreateIndex
CREATE INDEX "FinancialTransaction_occurredAt_type_paymentStatus_idx" ON "FinancialTransaction"("occurredAt", "type", "paymentStatus");

-- CreateIndex
CREATE INDEX "FinancialTransaction_bookingId_idx" ON "FinancialTransaction"("bookingId");

-- CreateIndex
CREATE INDEX "FinancialTransaction_driverId_idx" ON "FinancialTransaction"("driverId");

-- CreateIndex
CREATE INDEX "AuditLog_resourceType_resourceId_createdAt_idx" ON "AuditLog"("resourceType", "resourceId", "createdAt");

-- CreateIndex
CREATE INDEX "AuditLog_actorId_createdAt_idx" ON "AuditLog"("actorId", "createdAt");

-- CreateIndex
CREATE INDEX "EmailOutbox_sentAt_createdAt_idx" ON "EmailOutbox"("sentAt", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "Driver_userId_key" ON "Driver"("userId");

-- AddForeignKey
ALTER TABLE "Driver" ADD CONSTRAINT "Driver_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Session" ADD CONSTRAINT "Session_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PasswordReset" ADD CONSTRAINT "PasswordReset_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_legacyListingId_fkey" FOREIGN KEY ("legacyListingId") REFERENCES "Listing"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_assignedDriverId_fkey" FOREIGN KEY ("assignedDriverId") REFERENCES "Driver"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BookingStatusHistory" ADD CONSTRAINT "BookingStatusHistory_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "Booking"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BookingStatusHistory" ADD CONSTRAINT "BookingStatusHistory_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BookingAssignmentHistory" ADD CONSTRAINT "BookingAssignmentHistory_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "Booking"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BookingAssignmentHistory" ADD CONSTRAINT "BookingAssignmentHistory_previousDriverId_fkey" FOREIGN KEY ("previousDriverId") REFERENCES "Driver"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BookingAssignmentHistory" ADD CONSTRAINT "BookingAssignmentHistory_nextDriverId_fkey" FOREIGN KEY ("nextDriverId") REFERENCES "Driver"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BookingAssignmentHistory" ADD CONSTRAINT "BookingAssignmentHistory_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FinancialTransaction" ADD CONSTRAINT "FinancialTransaction_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "Booking"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FinancialTransaction" ADD CONSTRAINT "FinancialTransaction_driverId_fkey" FOREIGN KEY ("driverId") REFERENCES "Driver"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FinancialTransaction" ADD CONSTRAINT "FinancialTransaction_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- Preserve original rows and legacy columns; add operational fields for imported profiles.
UPDATE "Driver" SET "legacyName"=COALESCE("data"->>'name',''),"vehicleDescription"=COALESCE("data"->>'truck',''),"licensePlate"=COALESCE("data"->>'plate','');
-- Import existing transports once without rewriting or deleting their original records.
INSERT INTO "Booking" ("id","reference","legacyListingId","customerName","vehicle","vin","pickup","destination","transportationDate","customerNote","assignedDriverId","status","createdAt","updatedAt")
SELECT 'legacy-'||l.id,'GAT-L'||l.id,l.id,COALESCE(l.data->>'owner',''),l.car,l.vin,l.origin,l.destination,COALESCE(NULLIF(l.data->>'date','')::date,l."createdAt"::date),COALESCE(l.data->>'note',''),d.id,
CASE WHEN l.status='delivered' THEN 'COMPLETED'::"BookingStatus" WHEN l.status='cancelled' THEN 'CANCELLED'::"BookingStatus" ELSE 'IN_PROGRESS'::"BookingStatus" END,l."createdAt",l."updatedAt"
FROM "Listing" l LEFT JOIN "Driver" d ON d.key=l.data->>'driver' ON CONFLICT ("legacyListingId") DO NOTHING;
INSERT INTO "BookingStatusHistory" ("id","bookingId","toStatus","reason","createdAt") SELECT 'import-status-'||id,id,status,'Imported existing transportation record',"createdAt" FROM "Booking" WHERE "legacyListingId" IS NOT NULL;
INSERT INTO "BookingAssignmentHistory" ("id","bookingId","nextDriverId","reason","createdAt") SELECT 'import-assignment-'||id,id,"assignedDriverId",'Imported existing assignment',"createdAt" FROM "Booking" WHERE "legacyListingId" IS NOT NULL AND "assignedDriverId" IS NOT NULL;
ALTER TABLE "FinancialTransaction" ADD CONSTRAINT "FinancialTransaction_amount_positive" CHECK ("amount">0);
ALTER TABLE "User" ADD CONSTRAINT "User_email_normalized" CHECK ("email"=lower("email"));

COMMIT;
