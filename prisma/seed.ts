import { PrismaClient } from "@prisma/client";
import seed from "./seed-data.json";
import drivers from "./driver-seed.json";
import suite from "./suite-seed.json";
import { PrismaPg } from "@prisma/adapter-pg";
if (process.env.NODE_ENV === "production")
  throw new Error("Development fixtures cannot be seeded in production");
const db = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});
async function main() {
  await db.$transaction(async (tx) => {
    for (const d of drivers)
      await tx.driver.upsert({
        where: { id: d.id },
        create: {
          id: d.id,
          key: d.key,
          capacity: d.capacity,
          price: d.price,
          data: d,
        },
        update: {},
      });

    for (const [key, data] of Object.entries({
      "autoload-drivers-v3": drivers,
      "autoload-suite-v4": suite,
      "autoload-docs-v2": { identities: {}, docs: [], requests: [] },
    }))
      await tx.workspaceState.upsert({
        where: { key },
        create: { key, data },
        update: {},
      });
    for (const l of seed)
      await tx.listing.upsert({
        where: { id: l.id },
        create: {
          id: l.id,
          vin: l.vin,
          car: l.car,
          origin: l.origin,
          destination: l.destination,
          price: l.price,
          status: l.status as "open",
          data: l,
        },
        update: {},
      });
    for (const l of seed)
      for (const offer of l.offers)
        await tx.offer.upsert({
          where: {
            listingId_driverKey: { listingId: l.id, driverKey: offer.driver },
          },
          create: {
            listingId: l.id,
            driverKey: offer.driver,
            price: offer.price,
          },
          update: {},
        });
  });
}
main().finally(() => db.$disconnect());
