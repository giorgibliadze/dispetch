// Read-only verification; never seeds, updates, resets or deletes records.
import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { readFile, writeFile } from "node:fs/promises";
import { isDeepStrictEqual } from "node:util";
const db = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});
try {
  const [listings, drivers, offers, authorizations, state] = await Promise.all([
    db.listing.findMany({ orderBy: { id: "asc" } }),
    db.driverProfile.findMany({
      orderBy: { id: "asc" },
      select: {
        id: true,
        key: true,
        capacity: true,
        price: true,
        data: true,
        createdAt: true,
        updatedAt: true,
      },
    }),
    db.offer.findMany({ orderBy: { id: "asc" } }),
    db.authorization.findMany({ orderBy: { code: "asc" } }),
    db.workspaceState.findMany({ orderBy: { key: "asc" } }),
  ]);
  const snapshot = JSON.parse(
    JSON.stringify({ listings, drivers, offers, authorizations, state }),
  );
  const file = process.argv[3] || "/tmp/dispech-business-records.json";
  if (process.argv[2] === "capture")
    await writeFile(file, JSON.stringify(snapshot));
  else if (
    !isDeepStrictEqual(snapshot, JSON.parse(await readFile(file, "utf8")))
  )
    throw Error("Business records changed");
  console.log(
    process.argv[2] === "capture"
      ? "Captured business-record snapshot"
      : "All existing business records are unchanged",
  );
  console.log({
    listings: listings.length,
    drivers: drivers.length,
    offers: offers.length,
    authorizations: authorizations.length,
    aggregates: state.length,
  });
} finally {
  await db.$disconnect();
}
