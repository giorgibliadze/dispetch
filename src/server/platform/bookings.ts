import { compactBookingSelect } from "./selections";
import { MANAGEMENT_BOOKING_PAGE_SIZE } from "@/lib/booking-pagination";
import { localInstant } from "../business/time";
import { activeEquipment } from "@/server/business/capabilities";
import { completeFinance } from "@/server/business/finance";
import { assertAvailable } from "@/server/business/scheduling";
import { randomBytes } from "node:crypto";
import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import * as schema from "@/schemas/platform";
import { requirePermission, requireRoles, requireOwner } from "./access";
import { ensure } from "./errors";
import { bookingSubmission } from "./booking-submission";
import {
  operationalBookingSelect,
  driverBookingSelect,
  statusHistorySelect,
  assignmentHistorySelect,
} from "./selections";
export function reference() {
  return `GAT-${new Date().toISOString().slice(0, 10).replaceAll("-", "")}-${randomBytes(5).toString("hex").toUpperCase()}`;
}
function bookingData(data: ReturnType<typeof schema.createBooking.parse>) {
  const { idempotencyKey, ...values } = data;
  void idempotencyKey;
  return {
    ...values,
    customerEmail: data.customerEmail || null,
    vin: data.vin || null,
    transportationDate: schema.day(data.transportationDate),
  };
}
export async function submitPublicBooking(input: unknown) {
  const data = schema.publicBooking.parse(input);
  return bookingSubmission(
    data.idempotencyKey,
    { source: "legacy-public", ...bookingData({ ...data, internalNotes: "" }) },
    async (identity) => {
      const today = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Tbilisi",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }).format(new Date());
      ensure(data.transportationDate >= today, 400, "INVALID_DATE");
      const booking = await db.$transaction(async (tx) => {
        const booking = await tx.booking.create({
          data: {
            ...identity,
            ...bookingData({ ...data, internalNotes: "" }),
            reference: reference(),
            status: "IN_PROGRESS",
            assignedDriverId: null,
            statusHistory: {
              create: {
                toStatus: "IN_PROGRESS",
                reason: "Public booking request",
              },
            },
          },
          select: { id: true, reference: true, status: true },
        });
        await tx.auditLog.create({
          data: {
            action: "PUBLIC_BOOKING_CREATED",
            resourceType: "Booking",
            resourceId: booking.id,
          },
        });
        return booking;
      });
      return { ok: true, reference: booking.reference, status: booking.status };
    },
    (booking) => ({
      ok: true,
      reference: booking.reference,
      status: booking.status,
    }),
  );
}
export function bookingWhere(
  filters: ReturnType<typeof schema.bookingFilters.parse>,
): Prisma.BookingWhereInput {
  const { q, status, driverId, from, to, archived } = filters;
  ensure(!from || !to || from <= to, 400, "INVALID_DATE");
  ensure(
    !filters.createdFrom ||
      !filters.createdTo ||
      filters.createdFrom <= filters.createdTo,
    400,
    "INVALID_DATE",
  );
  ensure(
    !filters.minPrice ||
      !filters.maxPrice ||
      new Prisma.Decimal(filters.minPrice).lte(filters.maxPrice),
    400,
    "INVALID_AMOUNT",
  );
  return {
    vehicleCategoryId:
      filters.vehicleCategoryId === "unassigned"
        ? null
        : filters.vehicleCategoryId,
    completionDate:
      filters.completedFrom || filters.completedTo
        ? {
            gte: filters.completedFrom
              ? localInstant(filters.completedFrom, 0)
              : undefined,
            lt: filters.completedTo
              ? localInstant(filters.completedTo, 1440)
              : undefined,
          }
        : undefined,
    customerId: filters.customerId,
    serviceId: filters.serviceId === "unassigned" ? null : filters.serviceId,
    vehicleBodyType: filters.vehicleBodyType,
    engineStarts: filters.condition === "doesNotStart" ? false : undefined,
    vehicleDrives:
      filters.condition === "drives"
        ? true
        : filters.condition === "doesNotDrive"
          ? false
          : undefined,
    priceSnapshot:
      filters.minPrice || filters.maxPrice
        ? { gte: filters.minPrice, lte: filters.maxPrice }
        : undefined,
    createdAt:
      filters.createdFrom || filters.createdTo
        ? {
            gte: filters.createdFrom
              ? localInstant(filters.createdFrom, 0)
              : undefined,
            lt: filters.createdTo
              ? localInstant(filters.createdTo, 1440)
              : undefined,
          }
        : undefined,
    AND: filters.assignment
      ? [
          {
            assignedDriverId:
              filters.assignment === "assigned" ? { not: null } : null,
          },
        ]
      : undefined,
    status,
    assignedDriverId: driverId === "unassigned" ? null : driverId || undefined,
    archivedAt:
      archived === "all"
        ? undefined
        : archived === "archived"
          ? { not: null }
          : null,
    transportationDate:
      from || to
        ? {
            gte: from ? schema.day(from) : undefined,
            lte: to ? schema.day(to) : undefined,
          }
        : undefined,
    OR: q
      ? [
          { reference: { contains: q, mode: "insensitive" } },
          { customerName: { contains: q, mode: "insensitive" } },
          { customerPhone: { contains: q } },
          { vehicle: { contains: q, mode: "insensitive" } },
          { model: { contains: q, mode: "insensitive" } },
          { containerNumber: { contains: q, mode: "insensitive" } },
          { vin: { contains: q, mode: "insensitive" } },
        ]
      : undefined,
  };
}
export function bookingOrder(
  sort: ReturnType<typeof schema.bookingFilters.parse>["sort"],
): Prisma.BookingOrderByWithRelationInput[] {
  return [
    {
      ...(sort === "oldest"
        ? { createdAt: "asc" as const }
        : sort === "priceAsc"
          ? { priceSnapshot: { sort: "asc" as const, nulls: "last" as const } }
          : sort === "priceDesc"
            ? {
                priceSnapshot: {
                  sort: "desc" as const,
                  nulls: "last" as const,
                },
              }
            : sort === "transportDate"
              ? { transportationDate: "asc" as const }
              : sort === "status"
                ? { status: "asc" as const }
                : { createdAt: "desc" as const }),
    },
    { id: "asc" },
  ];
}
export async function listBookings(input: unknown) {
  await requirePermission("BOOKING_READ");
  const filters = schema.bookingFilters.parse(input),
    where = bookingWhere(filters);
  return db.$transaction(
    async (tx) => {
      const total = await tx.booking.count({ where }),
        pages = Math.max(1, Math.ceil(total / MANAGEMENT_BOOKING_PAGE_SIZE)),
        page = Math.min(filters.page, pages);
      const items = await tx.booking.findMany({
        where,
        select: compactBookingSelect,
        orderBy: bookingOrder(filters.sort),
        skip: (page - 1) * MANAGEMENT_BOOKING_PAGE_SIZE,
        take: MANAGEMENT_BOOKING_PAGE_SIZE,
      });
      return {
        items,
        total,
        page,
        pages,
        pageSize: MANAGEMENT_BOOKING_PAGE_SIZE,
      };
    },
    { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead },
  );
}
export async function bookingDetails(id: string) {
  await requirePermission("BOOKING_READ");
  const booking = await db.booking.findUnique({
    where: { id },
    select: {
      ...operationalBookingSelect,
      invoiceNote: true,
      transporterType: { select: { nameKa: true, nameEn: true, nameRu: true } },
      statusHistory: {
        select: statusHistorySelect,
        orderBy: { createdAt: "desc" },
      },
      assignmentHistory: {
        select: assignmentHistorySelect,
        orderBy: { createdAt: "desc" },
      },
    },
  });
  ensure(booking, 404, "NOT_FOUND");
  return booking;
}
export async function createOperationalBooking(input: unknown) {
  const actor = await requirePermission("BOOKING_WRITE"),
    data = schema.createBooking.parse(input);
  return bookingSubmission(
    data.idempotencyKey,
    { source: "management", actorId: actor.id, ...bookingData(data) },
    (identity) =>
      db.$transaction(async (tx) => {
        const booking = await tx.booking.create({
          data: {
            ...identity,
            ...bookingData(data),
            reference: reference(),
            createdById: actor.id,
            statusHistory: {
              create: { toStatus: "IN_PROGRESS", actorId: actor.id },
            },
          },
          select: { id: true, reference: true },
        });
        await tx.auditLog.create({
          data: {
            actorId: actor.id,
            action: "BOOKING_CREATED",
            resourceType: "Booking",
            resourceId: booking.id,
          },
        });
        return { ok: true, id: booking.id };
      }),
    (booking) => ({ ok: true, id: booking.id }),
  );
}
export async function editOperationalBooking(id: string, input: unknown) {
  const actor = await requirePermission("BOOKING_WRITE"),
    { version, ...data } = schema.editBooking.parse(input);
  return db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT "id" FROM "Booking" WHERE "id"=${id} FOR UPDATE`;
    const current = await tx.booking.findUnique({
      where: { id },
      select: { requestedStart: true, transportationDate: true },
    });
    ensure(current, 404, "NOT_FOUND");
    ensure(
      !(await tx.invoice.count({ where: { bookingId: id, voidedAt: null } })),
      409,
      "INVOICE_IMMUTABLE",
    );
    ensure(
      !current.requestedStart ||
        current.transportationDate.toISOString().slice(0, 10) ===
          data.transportationDate,
      409,
      "USE_BOOKING_TIME_EDITOR",
    );
    const update = await tx.booking.updateMany({
      where: { id, version },
      data: { ...bookingData(data), version: { increment: 1 } },
    });
    ensure(update.count === 1, 409, "CONFLICT");
    await tx.auditLog.create({
      data: {
        actorId: actor.id,
        action: "BOOKING_EDITED",
        resourceType: "Booking",
        resourceId: id,
      },
    });
    return { ok: true };
  });
}
export async function assignDriver(id: string, input: unknown) {
  const actor = await requirePermission("BOOKING_ASSIGN"),
    data = schema.assignBooking.parse(input);
  return db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT "id" FROM "Booking" WHERE "id"=${id} FOR UPDATE`;
    const booking = await tx.booking.findUnique({
      where: { id },
      select: {
        assignedDriverId: true,
        status: true,
        version: true,
        vehicleCategoryId: true,
        requestedStart: true,
        requestedEnd: true,
        serviceId: true,
        transporterTypeId: true,
        vehicleBodyType: true,
        engineStarts: true,
        vehicleDrives: true,
      },
    });
    ensure(booking, 404, "NOT_FOUND");
    ensure(booking.version === data.version, 409, "CONFLICT");
    ensure(booking.status === "IN_PROGRESS", 409, "INVALID_TRANSITION");
    if (data.driverId) {
      await tx.$queryRaw`SELECT id FROM "Driver" WHERE id=${data.driverId} FOR UPDATE`;
      if (booking.requestedStart && booking.requestedEnd)
        await assertAvailable(
          tx,
          data.driverId,
          booking.requestedStart,
          booking.requestedEnd,
          id,
        );
      const driver = await tx.driverProfile.findUnique({
        where: { id: data.driverId },
        select: {
          approvalStatus: true,
          capacity: true,
          availability: true,
          publicReviewStatus: true,
          publicReviewedAt: true,
          categories: {
            where: { enabled: true },
            select: { categoryId: true },
          },
          user: { select: { isActive: true, role: true } },
        },
      });
      ensure(
        driver &&
          driver.approvalStatus === "APPROVED" &&
          driver.user?.isActive &&
          driver.user.role === "DRIVER",
        409,
        "DRIVER_NOT_APPROVED",
      );
      if (booking.vehicleCategoryId && booking.requestedStart)
        ensure(
          driver.categories.some(
            (c) => c.categoryId === booking.vehicleCategoryId,
          ),
          409,
          "DRIVER_CATEGORY_UNAVAILABLE",
        );
      if (booking.serviceId)
        ensure(
          await tx.driverCapability.count({
            where: {
              driverId: data.driverId,
              serviceId: booking.serviceId,
              ...(booking.transporterTypeId
                ? { transporterTypeId: booking.transporterTypeId }
                : {}),
              ...(booking.vehicleBodyType
                ? { vehicleTypes: { has: booking.vehicleBodyType } }
                : {}),
              ...(booking.engineStarts === false
                ? { supportsNonStarting: true }
                : {}),
              ...(booking.vehicleDrives === false
                ? { supportsNonDriving: true }
                : {}),
              enabled: true,
              reviewedAt: { not: null },
              ...activeEquipment,
            },
          }),
          409,
          "DRIVER_SERVICE_UNAVAILABLE",
        );
    }
    if (
      !booking.requestedStart &&
      booking.vehicleCategoryId &&
      data.driverId &&
      booking.assignedDriverId !== data.driverId
    ) {
      const driver = await tx.driverProfile.findUniqueOrThrow({
        where: { id: data.driverId },
        select: {
          capacity: true,
          availability: true,
          publicReviewStatus: true,
          publicReviewedAt: true,
          categories: {
            where: { enabled: true },
            select: { categoryId: true },
          },
        },
      });
      ensure(
        driver.availability === "AVAILABLE" &&
          driver.publicReviewedAt &&
          ["PUBLISHED", "DRAFT"].includes(driver.publicReviewStatus) &&
          driver.categories.some(
            (row) => row.categoryId === booking.vehicleCategoryId,
          ),
        409,
        "DRIVER_CATEGORY_UNAVAILABLE",
      );
      const active = await tx.booking.count({
        where: { assignedDriverId: data.driverId, status: "IN_PROGRESS" },
      });
      ensure(active < driver.capacity, 409, "DRIVER_CAPACITY_EXCEEDED");
    }
    if (booking.assignedDriverId === data.driverId) return { ok: true };
    if (await tx.bookingFinance.count({ where: { bookingId: id } })) {
      ensure(
        !(await tx.invoice.count({ where: { bookingId: id, voidedAt: null } })),
        409,
        "INVOICE_IMMUTABLE",
      );
      ensure(
        !(await tx.financialTransaction.count({
          where: {
            bookingId: id,
            type: "DRIVER_PAYMENT",
            paymentStatus: "PAID",
          },
        })),
        409,
        "SETTLED_PAYOUT_IMMUTABLE",
      );
      if (data.driverId)
        await tx.financialTransaction.updateMany({
          where: {
            bookingId: id,
            type: "DRIVER_PAYMENT",
            paymentStatus: "UNPAID",
            ledgerKey: { not: null },
          },
          data: { driverId: data.driverId },
        });
    }
    const update = await tx.booking.updateMany({
      where: { id, version: data.version },
      data: { assignedDriverId: data.driverId, version: { increment: 1 } },
    });
    ensure(update.count === 1, 409, "CONFLICT");
    await tx.bookingAssignmentHistory.create({
      data: {
        bookingId: id,
        previousDriverId: booking.assignedDriverId,
        nextDriverId: data.driverId,
        actorId: actor.id,
        reason: data.reason,
      },
    });
    await tx.auditLog.create({
      data: {
        actorId: actor.id,
        action: "BOOKING_ASSIGNED",
        resourceType: "Booking",
        resourceId: id,
        metadata: {
          previousDriverId: booking.assignedDriverId,
          nextDriverId: data.driverId,
        },
      },
    });
    return { ok: true };
  });
}
export async function updateBookingStatus(id: string, input: unknown) {
  const actor = await requirePermission("BOOKING_STATUS"),
    data = schema.changeStatus.parse(input);
  return db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT "id" FROM "Booking" WHERE "id"=${id} FOR UPDATE`;
    const booking = await tx.booking.findUnique({
      where: { id },
      select: {
        status: true,
        assignedDriverId: true,
        version: true,
        requestedStart: true,
        requestedEnd: true,
      },
    });
    ensure(booking, 404, "NOT_FOUND");
    ensure(booking.version === data.version, 409, "CONFLICT");
    if (booking.status === data.status) return { ok: true };
    ensure(
      !(await tx.invoice.count({ where: { bookingId: id, voidedAt: null } })),
      409,
      "INVOICE_IMMUTABLE",
    );
    if (
      booking.assignedDriverId &&
      booking.status === "CANCELLED" &&
      data.status !== "CANCELLED" &&
      booking.requestedStart &&
      booking.requestedEnd
    ) {
      await tx.$queryRaw`SELECT id FROM "Driver" WHERE id=${booking.assignedDriverId} FOR UPDATE`;
      await assertAvailable(
        tx,
        booking.assignedDriverId,
        booking.requestedStart,
        booking.requestedEnd,
        id,
      );
    }
    ensure(
      data.status !== "COMPLETED" || booking.assignedDriverId,
      409,
      "DRIVER_REQUIRED",
    );
    const update = await tx.booking.updateMany({
      where: { id, version: data.version },
      data: {
        status: data.status,
        completionDate: data.status === "COMPLETED" ? new Date() : null,
        cancellationReason: data.status === "CANCELLED" ? data.reason : null,
        version: { increment: 1 },
      },
    });
    ensure(update.count === 1, 409, "CONFLICT");
    if (data.status === "COMPLETED") await completeFinance(tx, id, actor.id);
    if (booking.status === "COMPLETED" && data.status !== "COMPLETED")
      await tx.auditLog.create({
        data: {
          actorId: actor.id,
          action: "BOOKING_RECOGNITION_REVERSED",
          resourceType: "Booking",
          resourceId: id,
          metadata: {
            from: booking.status,
            to: data.status,
            preservedLedger: true,
          },
        },
      });
    await tx.bookingStatusHistory.create({
      data: {
        bookingId: id,
        fromStatus: booking.status,
        toStatus: data.status,
        actorId: actor.id,
        reason: data.reason,
      },
    });
    await tx.auditLog.create({
      data: {
        actorId: actor.id,
        action: "BOOKING_STATUS_CHANGED",
        resourceType: "Booking",
        resourceId: id,
        metadata: { from: booking.status, to: data.status },
      },
    });
    return { ok: true };
  });
}
export async function archiveBooking(
  id: string,
  version: number,
  archived: boolean,
) {
  const actor = await requireOwner();
  return db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT "id" FROM "Booking" WHERE "id"=${id} FOR UPDATE`;
    const result = await tx.booking.updateMany({
      where: { id, version },
      data: {
        archivedAt: archived ? new Date() : null,
        version: { increment: 1 },
      },
    });
    ensure(result.count === 1, 409, "CONFLICT");
    await tx.auditLog.create({
      data: {
        actorId: actor.id,
        action: archived ? "BOOKING_ARCHIVED" : "BOOKING_UNARCHIVED",
        resourceType: "Booking",
        resourceId: id,
      },
    });
    return { ok: true };
  });
}
export async function ownBookings(input: unknown) {
  const user = await requireRoles("DRIVER");
  ensure(user.driverProfile, 403, "FORBIDDEN");
  const filters = schema.bookingFilters.parse(input);
  const where = {
    ...bookingWhere({ ...filters, archived: "all" }),
    assignedDriverId: user.driverProfile.id,
  };
  const [items, total] = await db.$transaction([
    db.booking.findMany({
      where,
      select: driverBookingSelect,
      orderBy: { transportationDate: "desc" },
      skip: (filters.page - 1) * 25,
      take: 25,
    }),
    db.booking.count({ where }),
  ]);
  return {
    items,
    total,
    page: filters.page,
    pages: Math.max(1, Math.ceil(total / 25)),
  };
}
export async function ownBooking(id: string) {
  const user = await requireRoles("DRIVER");
  ensure(user.driverProfile, 403, "FORBIDDEN");
  const booking = await db.booking.findFirst({
    where: {
      id,
      assignedDriverId: user.driverProfile.id,
      assignedDriver: { userId: user.id },
    },
    select: driverBookingSelect,
  });
  ensure(booking, 404, "NOT_FOUND");
  return booking;
}

export async function ownBookingCounts() {
  const user = await requireRoles("DRIVER");
  ensure(user.driverProfile, 403, "FORBIDDEN");
  const rows = await db.booking.groupBy({
    by: ["status"],
    where: { assignedDriverId: user.driverProfile.id },
    _count: { _all: true },
  });
  return Object.fromEntries(
    ["IN_PROGRESS", "COMPLETED", "CANCELLED"].map((status) => [
      status,
      rows.find((row) => row.status === status)?._count._all || 0,
    ]),
  );
}

export async function bookingDriverOptions() {
  await requirePermission("BOOKING_READ");
  const rows = await db.booking.findMany({
    where: { assignedDriverId: { not: null } },
    distinct: ["assignedDriverId"],
    select: {
      assignedDriver: {
        select: {
          id: true,
          legacyName: true,
          user: { select: { firstName: true, lastName: true } },
        },
      },
    },
  });
  return rows.flatMap((row) =>
    row.assignedDriver
      ? [
          {
            value: row.assignedDriver.id,
            label: row.assignedDriver.user
              ? `${row.assignedDriver.user.firstName} ${row.assignedDriver.user.lastName}`
              : row.assignedDriver.legacyName,
          },
        ]
      : [],
  );
}

export async function bookingStatusCounts(input: unknown) {
  await requirePermission("BOOKING_READ");
  const filters = schema.bookingFilters.parse(input);
  const where = bookingWhere({ ...filters, status: undefined });
  const rows = await db.booking.groupBy({
    by: ["status"],
    where,
    _count: { _all: true },
  });
  return Object.fromEntries(rows.map((r) => [r.status, r._count._all]));
}
