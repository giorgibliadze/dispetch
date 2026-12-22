import "dotenv/config";
import { Pool } from "pg";
import { readFile, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
// Read-only fingerprints. No original business data or authentication hashes are logged.
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const file = "/tmp/dispech-before-expansion-records.json";
const additions: Record<string, string[]> = {
  User: [],
  Driver: ["deletedAt"],
  Booking: [
    "customerId",
    "serviceId",
    "transporterTypeId",
    "vehicleRecordId",
    "vehicleBodyType",
    "engineStarts",
    "vehicleDrives",
    "containerNumber",
    "requestedStart",
    "requestedEnd",
    "durationMinutes",
    "priceSnapshot",
    "priceRuleId",
    "priceCurrency",
    "customerFirstName",
    "customerLastName",
    "serviceDetails",
  ],
  FinancialTransaction: ["ledgerKey"],
  Listing: [],
  Offer: [],
  StoredImage: [],
  DriverPhoto: [],
  BookingPhoto: [],
  VehicleCategory: [],
  Authorization: [],
  WorkspaceState: [],
};
try {
  const result: { table: string; count: number; digest: string }[] = [];
  for (const [table, fields] of Object.entries(additions)) {
    const expression =
      table === "User"
        ? `to_jsonb(t) || jsonb_build_object('permissions', to_jsonb(CASE WHEN t."role"='DISPATCHER' THEN array_remove(t."permissions", 'DRIVER_WRITE'::"OperationalPermission") ELSE t."permissions" END))`
        : "to_jsonb(t) - $1::text[]";
    const row = (
      await pool.query(
        `WITH records AS (SELECT ${expression} AS data FROM "${table}" t) SELECT count(*)::int AS count, md5(COALESCE(jsonb_agg(data ORDER BY data::text)::text,'[]')) AS digest FROM records`,
        table === "User" ? [] : [fields],
      )
    ).rows[0];
    result.push({ table, ...row });
  }
  if (process.argv[2] === "capture")
    await writeFile(file, JSON.stringify(result), { mode: 0o600 });
  else
    assert.deepEqual(
      result,
      JSON.parse(await readFile(file, "utf8")),
      "Original business rows must be preserved (apart from the explicitly removed dispatcher privilege)",
    );
  console.log(
    process.argv[2] === "capture"
      ? "Captured original-record fingerprints without logging records."
      : "Verified all original business rows are unchanged; dispatcher privilege removal is the sole expected normalization.",
  );
  console.log(Object.fromEntries(result.map((r) => [r.table, r.count])));
} finally {
  await pool.end();
}
