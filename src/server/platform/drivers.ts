import { db } from "@/lib/db";
import { requirePermission, requireRoles, hasPermission } from "./access";
import { driverSelect, operationalBookingSelect } from "./selections";
import * as schema from "@/schemas/platform";
import { ensure } from "./errors";
import { z } from "zod";
export async function listDrivers(input: unknown = {}) {
  await requirePermission("DRIVER_READ");
  const filters = z
    .object({
      q: z.string().max(160).default(""),
      status: z
        .enum(["PENDING", "APPROVED", "REJECTED", "SUSPENDED"])
        .optional(),
      page: z.coerce.number().int().min(1).default(1),
    })
    .parse(input);
  const where = {
    approvalStatus: filters.status,
    OR: filters.q
      ? [
          { legacyName: { contains: filters.q, mode: "insensitive" as const } },
          {
            user: {
              firstName: { contains: filters.q, mode: "insensitive" as const },
            },
          },
          {
            user: {
              lastName: { contains: filters.q, mode: "insensitive" as const },
            },
          },
          {
            user: {
              email: { contains: filters.q, mode: "insensitive" as const },
            },
          },
        ]
      : undefined,
  };
  const [items, total] = await db.$transaction([
    db.driverProfile.findMany({
      where,
      select: driverSelect,
      orderBy: { createdAt: "desc" },
      take: 25,
      skip: (filters.page - 1) * 25,
    }),
    db.driverProfile.count({ where }),
  ]);
  return {
    items,
    total,
    page: filters.page,
    pages: Math.max(1, Math.ceil(total / 25)),
  };
}
export async function availableDrivers(categoryId?: string) {
  await requirePermission("BOOKING_ASSIGN");
  return db.driverProfile.findMany({
    where: {
      approvalStatus: "APPROVED",
      ...(categoryId
        ? {
            availability: "AVAILABLE",
            publicReviewedAt: { not: null },
            publicReviewStatus: { in: ["PUBLISHED", "DRAFT"] },
            categories: { some: { categoryId, enabled: true } },
          }
        : {}),
      user: { isActive: true, role: "DRIVER" },
    },
    select: driverSelect,
    orderBy: { createdAt: "desc" },
  });
}
export async function driverDetails(id: string) {
  const actor = await requirePermission("DRIVER_READ");
  const profile = await db.driverProfile.findUnique({
    where: { id },
    select: driverSelect,
  });
  ensure(profile, 404, "NOT_FOUND");
  const bookings = hasPermission(actor, "BOOKING_READ")
    ? await db.booking.findMany({
        where: { assignedDriverId: id },
        select: operationalBookingSelect,
        orderBy: { createdAt: "desc" },
        take: 100,
      })
    : [];
  return { ...profile, bookings };
}
export async function approveDriver(id: string, input: unknown) {
  const actor = await requirePermission("DRIVER_REVIEW"),
    data = schema.driverApproval.parse(input);
  return db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "Driver" WHERE id=${id} FOR UPDATE`;
    const driver = await tx.driverProfile.findUnique({
      where: { id },
      select: { userId: true, approvalStatus: true },
    });
    ensure(driver?.userId, 404, "NOT_FOUND");
    const edges = {
      PENDING: ["APPROVED", "REJECTED"],
      APPROVED: ["SUSPENDED"],
      REJECTED: ["PENDING", "APPROVED"],
      SUSPENDED: ["APPROVED", "REJECTED"],
    } as Record<string, string[]>;
    ensure(
      driver.approvalStatus === data.status ||
        edges[driver.approvalStatus].includes(data.status),
      409,
      "INVALID_TRANSITION",
    );
    await tx.driverProfile.update({
      where: { id },
      data: { approvalStatus: data.status, version: { increment: 1 } },
    });
    await tx.auditLog.create({
      data: {
        actorId: actor.id,
        action: "DRIVER_APPROVAL_CHANGED",
        resourceType: "DriverProfile",
        resourceId: id,
        metadata: {
          from: driver.approvalStatus,
          to: data.status,
          reason: data.reason,
        },
      },
    });
    return { ok: true };
  });
}
async function saveProfile(id: string, input: unknown, actorId: string) {
  const data = schema.driverEdit.parse(input);
  return db.$transaction(async (tx) => {
    const profile = await tx.driverProfile.findUnique({
      where: { id },
      select: {
        userId: true,
        capacity: true,
        vehicleDescription: true,
        licensePlate: true,
      },
    });
    ensure(profile?.userId, 404, "NOT_FOUND");
    await tx.user.update({
      where: { id: profile.userId },
      data: {
        firstName: data.firstName,
        lastName: data.lastName,
        phone: data.phone,
      },
    });
    await tx.driverProfile.update({
      where: { id },
      data: {
        vehicleDescription: data.vehicleDescription,
        licensePlate: data.licensePlate,
        capacity: data.capacity,
        ...(profile.capacity !== data.capacity ||
        profile.vehicleDescription !== data.vehicleDescription ||
        profile.licensePlate !== data.licensePlate
          ? {
              publicListingAuthorized: false,
              publicReviewStatus: "PENDING_REVIEW",
              publicReviewedAt: null,
            }
          : {}),
        version: { increment: 1 },
      },
    });
    await tx.auditLog.create({
      data: {
        actorId,
        action: "DRIVER_PROFILE_EDITED",
        resourceType: "DriverProfile",
        resourceId: id,
      },
    });
    return { ok: true };
  });
}
export async function editDriver(id: string, input: unknown) {
  const actor = await requirePermission("DRIVER_WRITE");
  return saveProfile(id, input, actor.id);
}
export async function ownProfile() {
  const actor = await requireRoles("DRIVER");
  const profile = await db.driverProfile.findFirst({
    where: { userId: actor.id },
    select: driverSelect,
  });
  ensure(profile, 404, "NOT_FOUND");
  return profile;
}
export async function editOwnProfile(input: unknown) {
  const actor = await requireRoles("DRIVER");
  ensure(actor.driverProfile, 403, "FORBIDDEN");
  return saveProfile(actor.driverProfile.id, input, actor.id);
}
