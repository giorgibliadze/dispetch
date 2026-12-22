import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
const globalDb = globalThis as unknown as { prisma?: PrismaClient };
const connectionString = process.env.DATABASE_URL;
if (!connectionString || !/^postgres(?:ql)?:\/\//.test(connectionString))
  throw new Error(
    "DATABASE_URL must configure PostgreSQL; no fallback database is permitted",
  );
export const db =
  globalDb.prisma ??
  new PrismaClient({
    adapter: new PrismaPg({ connectionString }),
  });
if (process.env.NODE_ENV !== "production") globalDb.prisma = db;
