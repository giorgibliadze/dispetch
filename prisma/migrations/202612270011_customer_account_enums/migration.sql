-- New enum values live in their own migration: PostgreSQL cannot use a value
-- in the same transaction that adds it.
ALTER TYPE "UserRole" ADD VALUE IF NOT EXISTS 'CUSTOMER';
ALTER TYPE "OperationalPermission" ADD VALUE IF NOT EXISTS 'CUSTOMER_ACCOUNT_READ';
ALTER TYPE "OperationalPermission" ADD VALUE IF NOT EXISTS 'CUSTOMER_ACCOUNT_WRITE';
