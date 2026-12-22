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
      await tx.driverProfile.upsert({
        where: { id: d.id },
        create: {
          id: d.id,
          key: d.key,
          legacyName: d.name,
          vehicleDescription: d.truck,
          licensePlate: d.plate,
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
    // Explicit development fixtures also populate the primary booking model.
    // Existing records and their history are never replaced on subsequent seeds.
    for (const fixture of seed) {
      const listing = await tx.listing.findUniqueOrThrow({
        where: { id: fixture.id },
      });
      const data = listing.data as Record<string, unknown>;
      const driver =
        typeof data.driver === "string"
          ? await tx.driverProfile.findUnique({
              where: { key: data.driver },
              select: { id: true },
            })
          : null;
      const status =
        listing.status === "delivered"
          ? "COMPLETED"
          : listing.status === "cancelled"
            ? "CANCELLED"
            : "IN_PROGRESS";
      await tx.booking.upsert({
        where: { legacyListingId: listing.id },
        update: {},
        create: {
          id: `legacy-${listing.id}`,
          reference: `GAT-L${listing.id}`,
          legacyListingId: listing.id,
          customerName:
            typeof data.owner === "string"
              ? data.owner
              : "Development customer",
          vehicle: listing.car,
          vin: listing.vin,
          pickup: listing.origin,
          destination: listing.destination,
          transportationDate: new Date(
            `${typeof data.date === "string" ? data.date : listing.createdAt.toISOString().slice(0, 10)}T00:00:00.000Z`,
          ),
          customerNote: typeof data.note === "string" ? data.note : "",
          assignedDriverId: driver?.id,
          status,
          completionDate: status === "COMPLETED" ? listing.updatedAt : null,
          createdAt: listing.createdAt,
          updatedAt: listing.updatedAt,
          statusHistory: {
            create: {
              id: `import-status-legacy-${listing.id}`,
              toStatus: status,
              reason: "Explicit development seed",
            },
          },
          ...(driver
            ? {
                assignmentHistory: {
                  create: {
                    id: `import-assignment-legacy-${listing.id}`,
                    nextDriverId: driver.id,
                    reason: "Explicit development seed",
                  },
                },
              }
            : {}),
        },
      });
    }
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
