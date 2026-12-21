import { db } from "@/lib/db";
import { workspaceSchema } from "@/schemas/workspace";
import type { Prisma } from "@prisma/client";
export async function readWorkspace() {
  const [listings, states, drivers, docs] = await Promise.all([
    db.listing.findMany({ orderBy: { id: "desc" } }),
    db.workspaceState.findMany(),
    db.driver.findMany({ orderBy: { id: "asc" } }),
    db.authorization.findMany({ orderBy: { createdAt: "desc" } }),
  ]);
  const stored = Object.fromEntries(states.map((s) => [s.key, s.data]));
  const record = stored["autoload-docs-v2"] as Prisma.JsonObject | undefined;
  return {
    ...Object.fromEntries(
      states.filter((s) => s.key !== "revision").map((s) => [s.key, s.data]),
    ),
    __revision:
      (stored.revision as { version?: number } | undefined)?.version ?? 0,
    "autoload-demo-v1": listings.map((l) => l.data),
    "autoload-drivers-v3": drivers.map((d) => d.data),
    "autoload-docs-v2": {
      identities: record?.identities || {},
      requests: record?.requests || [],
      docs: docs.map((d) => d.data),
    },
  };
}
export async function saveWorkspace(input: unknown, expected?: number) {
  const data = workspaceSchema.parse(input);
  const listings = data["autoload-demo-v1"];
  if (listings) {
    const active = listings.filter(
      (l) => !["cancelled", "delivered"].includes(l.status),
    );
    if (new Set(active.map((l) => l.vin)).size !== active.length)
      throw new Error("Duplicate active VIN");
  }
  return db.$transaction(async (tx) => {
    await tx.$executeRaw`INSERT INTO "WorkspaceState" (key,data,"updatedAt") VALUES ('revision','{"version":0}'::jsonb,NOW()) ON CONFLICT DO NOTHING`;
    const rows = await tx.$queryRaw<
      { data: { version: number } }[]
    >`SELECT data FROM "WorkspaceState" WHERE key='revision' FOR UPDATE`;
    const version = rows[0].data.version;
    if (expected !== undefined && version !== expected)
      throw new Error("Conflict: reload workspace");

    const drivers = data["autoload-drivers-v3"];
    if (drivers) {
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
          update: { key: d.key, capacity: d.capacity, price: d.price, data: d },
        });
    }

    if (listings) {
      await tx.listing.deleteMany({
        where: { id: { notIn: listings.map((l) => l.id) } },
      });
      for (const l of listings)
        await tx.listing.upsert({
          where: { id: l.id },
          create: {
            id: l.id,
            vin: l.vin,
            car: l.car,
            origin: l.origin,
            destination: l.destination,
            price: l.price,
            status: l.status,
            data: l,
          },
          update: {
            vin: l.vin,
            car: l.car,
            origin: l.origin,
            destination: l.destination,
            price: l.price,
            status: l.status,
            data: l,
          },
        });
    }
    if (listings) {
      await tx.offer.deleteMany();
      for (const l of listings)
        if (l.offers.length)
          await tx.offer.createMany({
            data: l.offers.map((o) => ({
              listingId: l.id,
              driverKey: o.driver,
              price: o.price,
            })),
          });
    }
    const docs = data["autoload-docs-v2"]?.docs;
    if (docs) {
      await tx.authorization.deleteMany({
        where: { code: { notIn: docs.map((d) => d.code) } },
      });
      for (const d of docs) {
        const values = {
          listingId: d.loadId,
          expiresAt: new Date(d.expires),
          revoked: !!d.revoked,
          used: !!d.used,
          data: d,
        };
        await tx.authorization.upsert({
          where: { code: d.code },
          create: { code: d.code, ...values },
          update: values,
        });
      }
    }
    const profiles = await tx.driver.findMany();
    if (listings)
      for (const d of profiles) {
        const active = listings.filter(
          (l) =>
            l.driver === d.key && ["assigned", "transit"].includes(l.status),
        ).length;
        const profile = d.data as Prisma.JsonObject;
        if (active + Number(profile.unavailable) > d.capacity)
          throw new Error("Driver capacity exceeded");
      }
    for (const [key, value] of Object.entries(data)) {
      if (key === "autoload-demo-v1" || value === undefined) continue;
      await tx.workspaceState.upsert({
        where: { key },
        create: { key, data: value as Prisma.InputJsonValue },
        update: { data: value as Prisma.InputJsonValue },
      });
    }
    await tx.workspaceState.update({
      where: { key: "revision" },
      data: { data: { version: version + 1 } },
    });
    return version + 1;
  });
}
