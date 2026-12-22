import { activeEquipment } from "./capabilities";
import "server-only";
import { z } from "zod";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { requireUser, requireOwner } from "../platform/access";
import { ensure } from "../platform/errors";
import { publicDriverWhere } from "../public-platform/projections";
import {
  clock,
  dayMinute,
  fitsWindow,
  localDate,
  localInstant,
  tbilisiDay,
  weekday,
} from "./time";
const windowInput = z
  .object({
    weekday: z.number().int().min(0).max(6),
    startMinute: z.number().int().min(0).max(1439),
    endMinute: z.number().int().min(1).max(1440),
    enabled: z.boolean(),
  })
  .strict()
  .refine((v) => v.endMinute > v.startMinute);
const scheduleInput = z
  .object({ windows: z.array(windowInput).max(28), confirmed: z.literal(true) })
  .strict()
  .refine(
    (v) =>
      !v.windows.some((a, i) =>
        v.windows.some(
          (b, j) =>
            i !== j &&
            a.weekday === b.weekday &&
            a.enabled &&
            b.enabled &&
            a.startMinute < b.endMinute &&
            b.startMinute < a.endMinute,
        ),
      ),
  );
async function authorizedDriver(id?: string) {
  const actor = await requireUser();
  if (id) {
    await requireOwner();
    return { actor, driverId: id };
  }
  ensure(actor.role === "DRIVER" && actor.driverProfile, 403, "FORBIDDEN");
  return { actor, driverId: actor.driverProfile.id };
}
export async function getSchedule(id?: string) {
  const { driverId } = await authorizedDriver(id);
  return {
    windows: await db.driverWorkingSchedule.findMany({
      where: { driverId },
      select: {
        weekday: true,
        startMinute: true,
        endMinute: true,
        enabled: true,
      },
      orderBy: [{ weekday: "asc" }, { startMinute: "asc" }],
    }),
    unavailable: await db.driverUnavailablePeriod.findMany({
      where: { driverId, active: true, endsAt: { gt: new Date() } },
      select: { id: true, startsAt: true, endsAt: true, reason: true },
      orderBy: { startsAt: "asc" },
      take: 100,
    }),
  };
}
export async function saveSchedule(input: unknown, id?: string) {
  const { actor, driverId } = await authorizedDriver(id),
    data = scheduleInput.parse(input);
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
    const future = await tx.booking.findMany({
      where: {
        assignedDriverId: driverId,
        status: { not: "CANCELLED" },
        archivedAt: null,
        requestedEnd: { gt: new Date() },
      },
      select: { requestedStart: true, requestedEnd: true },
    });
    ensure(
      future.every((b) =>
        fitsWindow(b.requestedStart!, b.requestedEnd!, data.windows),
      ),
      409,
      "SCHEDULE_BOOKING_CONFLICT",
    );
    // Disable old windows to preserve schedule history; reuse matching unique slots.
    await tx.driverWorkingSchedule.updateMany({
      where: { driverId },
      data: { enabled: false },
    });
    for (const w of data.windows)
      await tx.driverWorkingSchedule.upsert({
        where: {
          driverId_weekday_startMinute: {
            driverId,
            weekday: w.weekday,
            startMinute: w.startMinute,
          },
        },
        create: { driverId, ...w },
        update: w,
      });
    await tx.auditLog.create({
      data: {
        actorId: actor.id,
        action: "DRIVER_SCHEDULE_UPDATED",
        resourceType: "DriverProfile",
        resourceId: driverId,
      },
    });
    return { ok: true };
  });
}
export async function saveUnavailable(input: unknown, id?: string) {
  const { actor, driverId } = await authorizedDriver(id),
    data = z
      .object({
        startsAt: z.iso.datetime({ offset: true }),
        endsAt: z.iso.datetime({ offset: true }),
        reason: z.string().trim().max(500),
        confirmed: z.literal(true),
      })
      .strict()
      .refine((v) => new Date(v.endsAt) > new Date(v.startsAt))
      .parse(input);
  const startsAt = new Date(data.startsAt),
    endsAt = new Date(data.endsAt);
  return db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT "id" FROM "Driver" WHERE "id"=${driverId} FOR UPDATE`;
    const overlap = await tx.booking.count({
      where: {
        assignedDriverId: driverId,
        status: { not: "CANCELLED" },
        archivedAt: null,
        OR: [
          { requestedStart: { lt: endsAt }, requestedEnd: { gt: startsAt } },
          {
            requestedStart: null,
            transportationDate: {
              gte: new Date(dayMinute(startsAt).day),
              lte: new Date(dayMinute(endsAt).day),
            },
          },
        ],
      },
    });
    ensure(!overlap, 409, "SCHEDULE_BOOKING_CONFLICT");
    const period = await tx.driverUnavailablePeriod.create({
      data: { driverId, startsAt, endsAt, reason: data.reason },
    });
    await tx.auditLog.create({
      data: {
        actorId: actor.id,
        action: "DRIVER_UNAVAILABLE_ADDED",
        resourceType: "DriverUnavailablePeriod",
        resourceId: period.id,
      },
    });
    return { ok: true };
  });
}
export async function removeUnavailable(periodId: string, id?: string) {
  const { actor, driverId } = await authorizedDriver(id);
  return db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT "id" FROM "Driver" WHERE "id"=${driverId} FOR UPDATE`;
    const result = await tx.driverUnavailablePeriod.updateMany({
      where: { id: periodId, driverId, active: true },
      data: { active: false },
    });
    ensure(result.count, 404, "NOT_FOUND");
    await tx.auditLog.create({
      data: {
        actorId: actor.id,
        action: "DRIVER_UNAVAILABLE_REMOVED",
        resourceType: "DriverUnavailablePeriod",
        resourceId: periodId,
      },
    });
    return { ok: true };
  });
}
export async function assertAvailable(
  tx: Prisma.TransactionClient,
  driverId: string,
  start: Date,
  end: Date,
  excludeId?: string,
) {
  ensure(start > new Date() && end > start, 409, "INVALID_DATE");
  const windows = await tx.driverWorkingSchedule.findMany({
    where: { driverId, enabled: true },
  });
  ensure(fitsWindow(start, end, windows), 409, "DRIVER_UNAVAILABLE");
  const day = dayMinute(start).day;
  const [blocked, bookings] = await Promise.all([
    tx.driverUnavailablePeriod.count({
      where: {
        driverId,
        active: true,
        startsAt: { lt: end },
        endsAt: { gt: start },
      },
    }),
    tx.booking.count({
      where: {
        id: excludeId ? { not: excludeId } : undefined,
        assignedDriverId: driverId,
        status: { not: "CANCELLED" },
        archivedAt: null,
        OR: [
          { requestedStart: { lt: end }, requestedEnd: { gt: start } },
          { requestedStart: null, transportationDate: new Date(day) },
        ],
      },
    }),
  ]);
  ensure(!blocked && !bookings, 409, "DRIVER_TIME_CONFLICT");
}
export async function publicCalendar(input: unknown) {
  const data = z
    .object({
      driverId: z.string().min(1),
      serviceId: z.string().min(1),
      from: localDate,
      days: z.coerce.number().int().min(1).max(35).default(14),
    })
    .parse(input);
  ensure(
    data.from >= tbilisiDay() &&
      data.from <= tbilisiDay(new Date(Date.now() + 366 * 86400000)),
    400,
    "INVALID_DATE",
  );
  const service = await db.service.findFirst({
    where: { id: data.serviceId, isActive: true },
    select: { durationMinutes: true, slotIntervalMinutes: true },
  });
  ensure(service, 404, "NOT_FOUND");
  const driver = await db.driverProfile.findFirst({
    where: {
      ...publicDriverWhere(),
      id: data.driverId,
      deletedAt: null,
      availability: "AVAILABLE",
      capabilities: {
        some: {
          serviceId: data.serviceId,
          enabled: true,
          reviewedAt: { not: null },
          ...activeEquipment,
        },
      },
    },
    select: {
      id: true,
      workingSchedule: {
        where: { enabled: true },
        select: {
          weekday: true,
          startMinute: true,
          endMinute: true,
          enabled: true,
        },
      },
    },
  });
  ensure(driver, 404, "NOT_FOUND");
  const start = localInstant(data.from, 0),
    end = new Date(start.getTime() + data.days * 86400000);
  const [periods, bookings] = await Promise.all([
    db.driverUnavailablePeriod.findMany({
      where: {
        driverId: driver.id,
        active: true,
        startsAt: { lt: end },
        endsAt: { gt: start },
      },
      select: { startsAt: true, endsAt: true },
    }),
    db.booking.findMany({
      where: {
        assignedDriverId: driver.id,
        status: { not: "CANCELLED" },
        archivedAt: null,
        OR: [
          { requestedStart: { lt: end }, requestedEnd: { gt: start } },
          {
            requestedStart: null,
            transportationDate: {
              gte: new Date(data.from),
              lt: new Date(end.getTime() + 4 * 3600000),
            },
          },
        ],
      },
      select: {
        requestedStart: true,
        requestedEnd: true,
        transportationDate: true,
      },
    }),
  ]);
  return Array.from({ length: data.days }, (_, index) => {
    const day = dayMinute(new Date(start.getTime() + index * 86400000)).day;
    const windows = driver.workingSchedule.filter(
      (w) => w.weekday === weekday(day),
    );
    const slots: string[] = [];
    let candidates = 0;
    for (const w of windows)
      for (
        let minute = w.startMinute;
        minute + service.durationMinutes <= w.endMinute;
        minute += service.slotIntervalMinutes
      ) {
        const a = localInstant(day, minute),
          b = new Date(a.getTime() + service.durationMinutes * 60000);
        if (a <= new Date()) continue;
        candidates++;
        if (
          !periods.some((p) => p.startsAt < b && p.endsAt > a) &&
          !bookings.some((p) =>
            p.requestedStart
              ? p.requestedStart < b && p.requestedEnd! > a
              : p.transportationDate.toISOString().slice(0, 10) === day,
          )
        )
          slots.push(clock(minute));
      }
    const allDayUnavailable = windows.every((w) =>
      periods.some(
        (p) =>
          p.startsAt <= localInstant(day, w.startMinute) &&
          p.endsAt >= localInstant(day, w.endMinute),
      ),
    );
    return {
      date: day,
      state:
        !windows.length || allDayUnavailable || !candidates
          ? "rest"
          : !slots.length
            ? "occupied"
            : slots.length < candidates
              ? "partial"
              : "available",
      slots,
    };
  });
}
export async function bookingTime(id: string, input: unknown) {
  const { requirePermission } = await import("../platform/access");
  const actor = await requirePermission("BOOKING_WRITE"),
    data = z
      .object({
        date: localDate,
        time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
        durationMinutes: z.number().int().min(5).max(1440),
        version: z.number().int().min(0),
        confirmed: z.literal(true),
      })
      .strict()
      .parse(input);
  const [h, m] = data.time.split(":").map(Number),
    start = localInstant(data.date, h * 60 + m),
    end = new Date(start.getTime() + data.durationMinutes * 60000);
  return db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT "id" FROM "Booking" WHERE "id"=${id} FOR UPDATE`;
    const booking = await tx.booking.findUnique({
      where: { id },
      select: { assignedDriverId: true, version: true, status: true },
    });
    ensure(booking, 404, "NOT_FOUND");
    ensure(
      booking.version === data.version && booking.status === "IN_PROGRESS",
      409,
      "CONFLICT",
    );
    ensure(
      !(await tx.invoice.count({ where: { bookingId: id, voidedAt: null } })),
      409,
      "INVOICE_IMMUTABLE",
    );
    if (booking.assignedDriverId) {
      await tx.$queryRaw`SELECT "id" FROM "Driver" WHERE "id"=${booking.assignedDriverId} FOR UPDATE`;
      await assertAvailable(tx, booking.assignedDriverId, start, end, id);
    }
    ensure(start > new Date(), 400, "INVALID_DATE");
    const result = await tx.booking.updateMany({
      where: { id, version: data.version },
      data: {
        requestedStart: start,
        requestedEnd: end,
        preferredTime: data.time,
        transportationDate: new Date(data.date),
        durationMinutes: data.durationMinutes,
        version: { increment: 1 },
      },
    });
    ensure(result.count, 409, "CONFLICT");
    await tx.auditLog.create({
      data: {
        actorId: actor.id,
        action: "BOOKING_TIME_UPDATED",
        resourceType: "Booking",
        resourceId: id,
      },
    });
    return { ok: true };
  });
}
