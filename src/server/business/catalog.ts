import { activeEquipment } from "./capabilities";
import "server-only";
import { company } from "@/lib/company";
import { db } from "@/lib/db";
import { activeLocations } from "./locations";
export const serviceSelect = {
  id: true,
  code: true,
  nameKa: true,
  nameEn: true,
  nameRu: true,
  descriptionKa: true,
  descriptionEn: true,
  descriptionRu: true,
  imagePath: true,
  requiresVehicle: true,
  requiresCategory: true,
  requiresContainer: true,
  durationMinutes: true,
  slotIntervalMinutes: true,
  locationPricing: true,
} as const;
export async function publicServices() {
  const [services, transporters, settings, locations] = await Promise.all([
    db.service.findMany({
      where: { isActive: true },
      select: serviceSelect,
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    }),
    db.transporterType.findMany({
      where: { isActive: true },
      select: {
        id: true,
        nameKa: true,
        nameEn: true,
        nameRu: true,
        description: true,
      },
    }),
    db.businessSettings.findUnique({
      where: { id: "default" },
      select: {
        retentionPolicy: true,
        documentRetentionDays: true,
        emergencyAlwaysAvailable: true,
      },
    }),
    activeLocations(),
  ]);
  const contact = company("en");
  return {
    phone: contact.phone,
    phoneHref: contact.phoneHref,
    services,
    transporters,
    locations,
    privacy:
      settings?.documentRetentionDays && settings.retentionPolicy
        ? {
            retentionDays: settings.documentRetentionDays,
            notice: settings.retentionPolicy,
          }
        : null,
    emergencyAlwaysAvailable: settings?.emergencyAlwaysAvailable ?? false,
  };
}
export async function eligibleDrivers(input: unknown) {
  const { z } = await import("zod"),
    { publicDriverWhere, publicDriverSelect } =
      await import("../public-platform/projections");
  const data = z
    .object({
      driverId: z.string().max(100).optional(),
      serviceId: z.string().min(1),
      categoryId: z.string().default(""),
      transporterTypeId: z.string().default(""),
      vehicleBodyType: z
        .enum(["SEDAN", "SUV", "HATCHBACK", "PICKUP", "MINIBUS"])
        .optional(),
      engineStarts: z.enum(["true", "false"]).optional(),
      vehicleDrives: z.enum(["true", "false"]).optional(),
      page: z.coerce.number().int().min(1).default(1),
    })
    .parse(input);
  const where = {
    id: data.driverId,
    ...publicDriverWhere(data.categoryId || undefined),
    deletedAt: null,
    availability: "AVAILABLE" as const,
    capabilities: {
      some: {
        serviceId: data.serviceId,
        enabled: true,
        reviewedAt: { not: null },
        ...activeEquipment,
        ...(data.transporterTypeId
          ? { transporterTypeId: data.transporterTypeId }
          : {}),
        ...(data.vehicleBodyType
          ? { vehicleTypes: { has: data.vehicleBodyType } }
          : {}),
        ...(data.engineStarts === "false" ? { supportsNonStarting: true } : {}),
        ...(data.vehicleDrives === "false" ? { supportsNonDriving: true } : {}),
      },
    },
  };
  const [items, total] = await db.$transaction([
    db.driverProfile.findMany({
      where,
      select: publicDriverSelect,
      orderBy: { publicDisplayName: "asc" },
      skip: (data.page - 1) * 12,
      take: 12,
    }),
    db.driverProfile.count({ where }),
  ]);
  return {
    items,
    total,
    pages: Math.max(1, Math.ceil(total / 12)),
    page: data.page,
  };
}
