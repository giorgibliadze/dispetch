import "dotenv/config";
import { defineConfig } from "prisma/config";
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx --env-file=.env prisma/seed.ts",
  },
  // `prisma generate` needs no database, so CI/Vercel builds work without DATABASE_URL;
  // migrate, seed and the app itself still require it.
  datasource: { url: process.env.DATABASE_URL ?? "" },
});
