import { Pool } from "pg";
export default async function setup() {
  const connectionString =
    process.env.PLATFORM_TEST_DATABASE_URL ||
    "postgresql://dispech:dispech_local@localhost:35433/dispech_multirole_e2e";
  if (new URL(connectionString).pathname !== "/dispech_multirole_e2e")
    throw new Error("Platform E2E requires the isolated test database");
  const pool = new Pool({ connectionString });
  try {
    await pool.query(
      'UPDATE "RateLimitBucket" SET "resetAt"=NOW() - INTERVAL \'1 second\'',
    );
  } finally {
    await pool.end();
  }
}
