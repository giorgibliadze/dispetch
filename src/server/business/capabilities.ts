import type { Prisma } from "@prisma/client";
import "server-only";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireOwner } from "../platform/access";
import { ensure } from "../platform/errors";
export const activeEquipment: Prisma.DriverCapabilityWhereInput = {
  OR: [{ transporterTypeId: null }, { transporterType: { isActive: true } }],
};
export const bodyTypes = [
  "SEDAN",
  "SUV",
  "HATCHBACK",
  "PICKUP",
  "MINIBUS",
] as const;
export async function configureCapability(driverId: string, input: unknown) {
  const actor = await requireOwner(),
    data = z
      .object({
        serviceId: z.string().min(1),
        transporterTypeId: z.string().default(""),
        vehicleTypes: z.array(z.enum(bodyTypes)),
        supportsNonDriving: z.boolean(),
        supportsNonStarting: z.boolean(),
        maxVehicles: z.number().int().min(1).max(20),
        enabled: z.boolean(),
        confirmed: z.literal(true),
      })
      .strict()
      .parse(input);
  return db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT "id" FROM "Driver" WHERE "id"=${driverId} FOR UPDATE`;
    ensure(
      await tx.driverProfile.findUnique({
        where: { id: driverId },
        select: { id: true },
      }),
      404,
      "NOT_FOUND",
    );
    const values = {
      driverId,
      serviceId: data.serviceId,
      transporterTypeId: data.transporterTypeId || null,
      vehicleTypes: data.vehicleTypes,
      supportsNonDriving: data.supportsNonDriving,
      supportsNonStarting: data.supportsNonStarting,
      maxVehicles: data.maxVehicles,
      enabled: data.enabled,
      reviewedAt: new Date(),
    };
    const capabilityKey = [
      driverId,
      data.serviceId,
      data.transporterTypeId,
    ].join(":");
    const capability = await tx.driverCapability.upsert({
      where: { capabilityKey },
      create: { ...values, capabilityKey },
      update: values,
      select: { id: true },
    });
    await tx.auditLog.create({
      data: {
        actorId: actor.id,
        action: "DRIVER_CAPABILITY_CONFIGURED",
        resourceType: "DriverCapability",
        resourceId: capability.id,
      },
    });
    return { ok: true };
  });
}
export async function capabilityConfig(driverId: string) {
  await requireOwner();
  const [services, transporters, capabilities] = await Promise.all([
    db.service.findMany({
      select: { id: true, nameKa: true, nameEn: true, nameRu: true },
    }),
    db.transporterType.findMany({
      select: { id: true, nameKa: true, nameEn: true, nameRu: true },
    }),
    db.driverCapability.findMany({
      where: { driverId },
      select: {
        id: true,
        serviceId: true,
        transporterTypeId: true,
        vehicleTypes: true,
        supportsNonDriving: true,
        supportsNonStarting: true,
        maxVehicles: true,
        enabled: true,
      },
    }),
  ]);
  return { services, transporters, capabilities };
}
