import { driverOperationalState } from "@/lib/driver-operational-state";
import { weekday, tbilisiDay, localInstant } from "../business/time";
import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { requirePermission, requireRoles, hasPermission } from "./access";
import { driverSelect, compactBookingSelect } from "./selections";
import * as schema from "@/schemas/platform";
import { ensure } from "./errors";
import { z } from "zod";
export async function listDrivers(input: unknown = {}) {
  await requirePermission("DRIVER_READ");
  const filters = z
    .object({
      q: z.string().max(160).default(""),
      isActive: z.enum(["true", "false"]).optional(),
      categoryId: z.string().max(100).optional(),
      transporterTypeId: z.string().max(100).optional(),
      availability: z.enum(["AVAILABLE", "BUSY", "UNAVAILABLE"]).optional(),
      workingStatus: z.enum(["working", "rest"]).optional(),
      sort: z
        .enum(["newest", "oldest", "name", "priceAsc", "priceDesc"])
        .default("newest"),
      from: z.iso.date().optional(),
      to: z.iso.date().optional(),
      status: z
        .enum(["PENDING", "APPROVED", "REJECTED", "SUSPENDED"])
        .optional(),
      page: z.coerce.number().int().min(1).default(1),
    })
    .parse(input);
  ensure(
    !filters.from || !filters.to || filters.from <= filters.to,
    400,
    "INVALID_DATE",
  );
  const day = tbilisiDay(),
    todayWorking: Prisma.DriverProfileWhereInput = {
      workingSchedule: { some: { weekday: weekday(day), enabled: true } },
      unavailablePeriods: {
        none: {
          active: true,
          startsAt: { lt: localInstant(day, 1440) },
          endsAt: { gt: localInstant(day, 0) },
        },
      },
    };
  const where: Prisma.DriverProfileWhereInput = {
    deletedAt: null,
    ...(filters.isActive
      ? { user: { isActive: filters.isActive === "true" } }
      : {}),
    ...(filters.categoryId
      ? {
          categories: {
            some: { categoryId: filters.categoryId, enabled: true },
          },
        }
      : {}),
    ...(filters.transporterTypeId
      ? {
          capabilities: {
            some: {
              transporterTypeId: filters.transporterTypeId,
              enabled: true,
            },
          },
        }
      : {}),
    availability: filters.availability,
    ...(filters.workingStatus === "working"
      ? { AND: [todayWorking] }
      : filters.workingStatus === "rest"
        ? { NOT: todayWorking }
        : {}),
    createdAt:
      filters.from || filters.to
        ? {
            gte: filters.from ? new Date(filters.from) : undefined,
            lt: filters.to
              ? new Date(new Date(filters.to).getTime() + 86400000)
              : undefined,
          }
        : undefined,
    approvalStatus: filters.status,
    OR: filters.q
      ? [
          { legacyName: { contains: filters.q, mode: "insensitive" as const } },
          { user: { phone: { contains: filters.q } } },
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
      select: {
        id: true,
        legacyName: true,
        approvalStatus: true,
        availability: true,
        user: {
          select: {
            firstName: true,
            lastName: true,
            phone: true,
            isActive: true,
          },
        },
        photos: {
          where: { kind: "PROFILE", hiddenAt: null },
          take: 1,
          select: { imageId: true },
        },
        workingSchedule: {
          where: { weekday: weekday(day), enabled: true },
          select: { id: true },
        },
        unavailablePeriods: {
          where: {
            active: true,
            startsAt: { lte: new Date() },
            endsAt: { gt: new Date() },
          },
          take: 1,
          select: { id: true },
        },
        _count: {
          select: {
            bookings: { where: { status: "IN_PROGRESS" } },
            workingSchedule: true,
          },
        },
      },
      orderBy: [
        filters.sort === "name"
          ? { user: { lastName: "asc" } }
          : filters.sort === "oldest"
            ? { createdAt: "asc" }
            : { createdAt: "desc" },
        { id: "asc" },
      ],
      take: 50,
      skip: (filters.page - 1) * 50,
    }),
    db.driverProfile.count({ where }),
  ]);
  return {
    items: items.map(({ workingSchedule, unavailablePeriods, ...r }) => ({
      ...r,
      _count: { bookings: r._count.bookings },
      operationalState: driverOperationalState({
        active: !!r.user?.isActive,
        approval: r.approvalStatus,
        availability: r.availability,
        rest: unavailablePeriods.length > 0,
        configured: r._count.workingSchedule > 0,
        working: workingSchedule.length > 0,
      }),
    })),
    total,
    page: filters.page,
    pages: Math.max(1, Math.ceil(total / 50)),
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
export async function driverDetails(id: string, input: unknown = {}) {
  const page = z
    .object({ page: z.coerce.number().int().min(1).default(1) })
    .parse(input).page;
  const actor = await requirePermission("DRIVER_READ");
  const profile = await db.driverProfile.findUnique({
    where: { id },
    select: {
      ...driverSelect,
      availability: true,
      deletedAt: true,
      publicDisplayName: true,
      publicDescription: true,
      serviceAreas: true,
      personalIdLast4: true,
      photos: {
        where: { hiddenAt: null },
        select: { id: true, imageId: true, kind: true },
      },
      categories: {
        where: { enabled: true },
        select: {
          category: { select: { nameKa: true, nameEn: true, nameRu: true } },
        },
      },
      capabilities: {
        where: { enabled: true },
        select: {
          service: { select: { nameKa: true, nameEn: true, nameRu: true } },
          transporterType: {
            select: { nameKa: true, nameEn: true, nameRu: true },
          },
        },
      },
    },
  });
  ensure(profile, 404, "NOT_FOUND");
  const bookings = hasPermission(actor, "BOOKING_READ")
    ? await db.booking.findMany({
        where: { assignedDriverId: id },
        select: compactBookingSelect,
        orderBy: [{ createdAt: "desc" }, { id: "asc" }],
        take: 50,
        skip: (page - 1) * 50,
      })
    : [];
  const counts = hasPermission(actor, "BOOKING_READ")
    ? await db.booking.groupBy({
        by: ["status"],
        where: { assignedDriverId: id },
        _count: { _all: true },
      })
    : [];
  const total = counts.reduce((n, r) => n + r._count._all, 0),
    completedCount =
      counts.find((r) => r.status === "COMPLETED")?._count._all ?? 0,
    activeCount =
      counts.find((r) => r.status === "IN_PROGRESS")?._count._all ?? 0;
  return {
    ...profile,
    bookings,
    completedCount,
    activeCount,
    total,
    page,
    pages: Math.max(1, Math.ceil(total / 50)),
  };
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
