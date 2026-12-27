import "server-only";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireOwner } from "../platform/access";
import { ensure } from "../platform/errors";
export const serviceImages = [
  "/images/about/vehicle-carrier.webp",
  "/images/about/flatbed-transport.webp",
  "/images/about/transport-operations.webp",
  "/services/fuel.svg",
  "/services/sos.svg",
  "/services/tow.svg",
  "/services/driver.svg",
] as const;
export async function serviceConfig(input: unknown = {}) {
  await requireOwner();
  const f = z
    .object({
      q: z.string().max(160).default(""),
      isActive: z.enum(["true", "false"]).optional(),
      sort: z
        .enum(["newest", "oldest", "name", "displayOrder"])
        .default("displayOrder"),
      page: z.coerce.number().int().min(1).default(1),
      equipmentPage: z.coerce.number().int().min(1).default(1),
    })
    .parse(input);
  const where = {
    isActive: f.isActive === undefined ? undefined : f.isActive === "true",
    OR: f.q
      ? [
          { nameKa: { contains: f.q, mode: "insensitive" as const } },
          { nameEn: { contains: f.q, mode: "insensitive" as const } },
          { nameRu: { contains: f.q, mode: "insensitive" as const } },
        ]
      : undefined,
  };
  const orderBy =
    f.sort === "displayOrder"
      ? { sortOrder: "asc" as const }
      : f.sort === "name"
        ? { nameEn: "asc" as const }
        : f.sort === "oldest"
          ? { createdAt: "asc" as const }
          : { createdAt: "desc" as const };
  const [services, transporters, total, equipmentTotal] = await Promise.all([
    db.service.findMany({
      where,
      orderBy: [orderBy, { id: "asc" }],
      skip: (f.page - 1) * 50,
      take: 50,
    }),
    db.transporterType.findMany({
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      skip: (f.equipmentPage - 1) * 50,
      take: 50,
    }),
    db.service.count({ where }),
    db.transporterType.count(),
  ]);
  return {
    services,
    transporters,
    total,
    equipmentTotal,
    page: f.page,
    equipmentPage: f.equipmentPage,
  };
}
const serviceFields = {
  nameKa: z.string().trim().min(1).max(100),
  nameEn: z.string().trim().min(1).max(100),
  nameRu: z.string().trim().min(1).max(100),
  descriptionKa: z.string().trim().min(1).max(1500),
  descriptionEn: z.string().trim().min(1).max(1500),
  descriptionRu: z.string().trim().min(1).max(1500),
  imagePath: z.enum(serviceImages),
  isActive: z.boolean(),
  requiresVehicle: z.boolean(),
  requiresCategory: z.boolean(),
  requiresContainer: z.boolean(),
  locationPricing: z.boolean().default(false),
  sortOrder: z.number().int().min(0).max(9999).default(0),
  durationMinutes: z.number().int().min(5).max(1440),
  slotIntervalMinutes: z.number().int().min(5).max(240),
};
/**
 * New services reuse the Service model without a built-in kind (code stays null), so
 * bookings use the generic flow; prices are added on the fixed-prices page.
 */
export async function createService(input: unknown) {
  const actor = await requireOwner(),
    { confirmed, ...values } = z
      .object({ ...serviceFields, confirmed: z.literal(true) })
      .strict()
      .parse(input);
  void confirmed;
  return db.$transaction(async (tx) => {
    ensure(
      !(await tx.service.count({
        where: {
          OR: (["nameKa", "nameEn", "nameRu"] as const).map((k) => ({
            [k]: { equals: values[k], mode: "insensitive" as const },
          })),
        },
      })),
      409,
      "SERVICE_EXISTS",
    );
    const row = await tx.service.create({
      data: { ...values, code: null },
      select: { id: true },
    });
    await tx.auditLog.create({
      data: {
        actorId: actor.id,
        action: "SERVICE_CREATED",
        resourceType: "Service",
        resourceId: row.id,
      },
    });
    return { ok: true, id: row.id };
  });
}
export async function configureService(id: string, input: unknown) {
  const actor = await requireOwner(),
    data = z
      .object({
        ...serviceFields,
        // Optional on edit so older clients keep the stored values.
        locationPricing: z.boolean().optional(),
        sortOrder: z.number().int().min(0).max(9999).optional(),
        version: z.number().int().min(0),
        confirmed: z.literal(true),
      })
      .strict()
      .parse(input);
  return db.$transaction(async (tx) => {
    const { confirmed, version, ...values } = data;
    void confirmed;
    const changed = await tx.service.updateMany({
      where: { id, version },
      data: { ...values, version: { increment: 1 } },
    });
    ensure(changed.count, 409, "CONFLICT");
    await tx.auditLog.create({
      data: {
        actorId: actor.id,
        action: "SERVICE_CONFIGURED",
        resourceType: "Service",
        resourceId: id,
      },
    });
    return { ok: true };
  });
}
export async function configureTransporter(input: unknown) {
  const actor = await requireOwner(),
    data = z
      .object({
        id: z.string().optional(),
        nameKa: z.string().trim().min(1).max(100),
        nameEn: z.string().trim().min(1).max(100),
        nameRu: z.string().trim().min(1).max(100),
        description: z.string().trim().max(1000),
        isActive: z.boolean(),
        confirmed: z.literal(true),
      })
      .strict()
      .parse(input);
  return db.$transaction(async (tx) => {
    const { id: target, confirmed, ...values } = data;
    void confirmed;
    const row = target
      ? await tx.transporterType.update({
          where: { id: target },
          data: values,
          select: { id: true },
        })
      : await tx.transporterType.create({ data: values, select: { id: true } });
    await tx.auditLog.create({
      data: {
        actorId: actor.id,
        action: "TRANSPORTER_CONFIGURED",
        resourceType: "TransporterType",
        resourceId: row.id,
      },
    });
    return { ok: true, id: row.id };
  });
}
