import "server-only";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireOwner } from "../platform/access";
import { ensure } from "../platform/errors";
import { mapCities } from "@/components/hero/georgia-map-data";

const PAGE = 50;
const mapCityIds = mapCities.map((c) => c.id) as [string, ...string[]];

/** Management list of service locations (cities and service areas). */
export async function locationTable(input: unknown = {}) {
  await requireOwner();
  const f = z
    .object({
      locationQ: z.string().trim().max(80).default(""),
      locationActive: z.enum(["true", "false"]).optional(),
      locationPage: z.coerce.number().int().min(1).default(1),
    })
    .parse(input);
  const where = {
    isActive:
      f.locationActive === undefined ? undefined : f.locationActive === "true",
    OR: f.locationQ
      ? (["nameKa", "nameEn", "nameRu"] as const).map((k) => ({
          [k]: { contains: f.locationQ, mode: "insensitive" as const },
        }))
      : undefined,
  };
  const [items, total] = await Promise.all([
    db.serviceLocation.findMany({
      where,
      orderBy: [{ sortOrder: "asc" }, { nameKa: "asc" }, { id: "asc" }],
      skip: (f.locationPage - 1) * PAGE,
      take: PAGE,
      select: {
        id: true,
        nameKa: true,
        nameEn: true,
        nameRu: true,
        mapCityId: true,
        isActive: true,
        sortOrder: true,
        version: true,
        _count: { select: { prices: { where: { isActive: true } } } },
      },
    }),
    db.serviceLocation.count({ where }),
  ]);
  return {
    items,
    total,
    page: f.locationPage,
    pages: Math.max(1, Math.ceil(total / PAGE)),
  };
}

const locationInput = z
  .object({
    nameKa: z.string().trim().min(1).max(80),
    nameEn: z.string().trim().min(1).max(80),
    nameRu: z.string().trim().min(1).max(80),
    mapCityId: z.union([z.enum(mapCityIds), z.literal("")]).default(""),
    sortOrder: z.number().int().min(0).max(9999).default(0),
    isActive: z.boolean(),
    confirmed: z.literal(true),
  })
  .strict();

export async function createLocation(input: unknown) {
  const actor = await requireOwner(),
    { confirmed, mapCityId, ...data } = locationInput.parse(input);
  void confirmed;
  return db.$transaction(async (tx) => {
    const row = await tx.serviceLocation.create({
      data: { ...data, mapCityId: mapCityId || null },
      select: { id: true },
    });
    await tx.auditLog.create({
      data: {
        actorId: actor.id,
        action: "SERVICE_LOCATION_CREATED",
        resourceType: "ServiceLocation",
        resourceId: row.id,
      },
    });
    return { ok: true, id: row.id };
  });
}

export async function editLocation(id: string, input: unknown) {
  const actor = await requireOwner(),
    { confirmed, mapCityId, version, ...data } = locationInput
      .extend({ version: z.number().int().min(0) })
      .strict()
      .parse(input);
  void confirmed;
  return db.$transaction(async (tx) => {
    const changed = await tx.serviceLocation.updateMany({
      where: { id, version },
      data: {
        ...data,
        mapCityId: mapCityId || null,
        version: { increment: 1 },
      },
    });
    ensure(changed.count, 409, "CONFLICT");
    await tx.auditLog.create({
      data: {
        actorId: actor.id,
        action: "SERVICE_LOCATION_UPDATED",
        resourceType: "ServiceLocation",
        resourceId: id,
        metadata: { isActive: data.isActive },
      },
    });
    return { ok: true };
  });
}

/** Active locations offered in booking flows, in display order. */
export function activeLocations() {
  return db.serviceLocation.findMany({
    where: { isActive: true },
    select: { id: true, nameKa: true, nameEn: true, nameRu: true },
    orderBy: [{ sortOrder: "asc" }, { nameKa: "asc" }],
  });
}

/**
 * Active services the homepage slides link to. A failure (for example an unmigrated
 * database) falls back to the general booking page rather than taking the homepage down.
 */
export async function heroServices() {
  try {
    const services = await db.service.findMany({
      where: { isActive: true, code: { in: ["TOW", "SOS", "FUEL"] } },
      select: { id: true, code: true },
    });
    const byCode = new Map(services.map((s) => [s.code, s.id]));
    return {
      tow: byCode.get("TOW") ?? null,
      assist: byCode.get("SOS") ?? byCode.get("FUEL") ?? null,
    };
  } catch (error) {
    console.error("Homepage services unavailable", error);
    return { tow: null, assist: null };
  }
}
