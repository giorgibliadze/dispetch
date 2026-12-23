import { reportFilters } from "../management/report-filters";
import { financeTotals } from "./money";
import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { requireOwner } from "./access";
import * as schema from "@/schemas/platform";
import { ensure } from "./errors";
import { z } from "zod";
function period(input: unknown) {
  const data = schema.periodFilters.parse(input);
  if (data.preset) {
    const range = reportFilters(data);
    data.from = range.from;
    data.to = range.to;
  }
  if (data.month && !data.year) data.year = new Date().getUTCFullYear();
  if (data.year && !data.from)
    data.from = new Date(Date.UTC(data.year, (data.month ?? 1) - 1, 1))
      .toISOString()
      .slice(0, 10);
  if (data.year && !data.to)
    data.to = new Date(Date.UTC(data.year, data.month ?? 12, 0))
      .toISOString()
      .slice(0, 10);
  ensure(!data.from || !data.to || data.from <= data.to, 400, "INVALID_DATE");
  return {
    data,
    where: {
      currency: "GEL",
      AND: [
        {
          OR: [
            { bookingId: null },
            { booking: { status: "COMPLETED" as const } },
            {
              type: {
                in: [
                  "TRANSPORT_EXPENSE" as const,
                  "ADDITIONAL_EXPENSE" as const,
                ],
              },
            },
          ],
        },
        ...(data.driverId
          ? [
              {
                OR: [
                  { driverId: data.driverId },
                  { booking: { assignedDriverId: data.driverId } },
                ],
              },
            ]
          : []),
      ],
      ...(data.serviceId || data.categoryId
        ? {
            booking: {
              serviceId: data.serviceId,
              vehicleCategoryId: data.categoryId,
            },
          }
        : {}),
      ...(data.q
        ? {
            OR: [
              { note: { contains: data.q, mode: "insensitive" as const } },
              {
                booking: {
                  reference: { contains: data.q, mode: "insensitive" as const },
                },
              },
              {
                booking: {
                  customerName: {
                    contains: data.q,
                    mode: "insensitive" as const,
                  },
                },
              },
            ],
          }
        : {}),
      occurredAt:
        data.from || data.to
          ? {
              gte: data.from ? schema.day(data.from) : undefined,
              lte: data.to ? schema.day(data.to) : undefined,
            }
          : undefined,
    },
  };
}
export function financialWhere(input: unknown) {
  return period(input).where;
}
export async function financialData(input: unknown = {}) {
  await requireOwner();
  const { where, data } = period(input);
  const [rows, total, groups] = await db.$transaction([
    db.financialTransaction.findMany({
      where,
      select: {
        id: true,
        bookingId: true,
        booking: { select: { reference: true } },
        driverId: true,
        driver: {
          select: {
            legacyName: true,
            user: { select: { firstName: true, lastName: true } },
          },
        },
        type: true,
        paymentStatus: true,
        amount: true,
        currency: true,
        occurredAt: true,
        note: true,
        createdAt: true,
        updatedAt: true,
      },
      orderBy: [
        data.sort === "oldest"
          ? { occurredAt: "asc" }
          : data.sort === "priceAsc"
            ? { amount: "asc" }
            : data.sort === "priceDesc"
              ? { amount: "desc" }
              : { occurredAt: "desc" },
        { id: "asc" },
      ],
      take: 50,
      skip: (data.ledgerPage - 1) * 50,
    }),
    db.financialTransaction.count({ where }),
    db.financialTransaction.groupBy({
      by: ["type", "paymentStatus"],
      where,
      _sum: { amount: true },
    }),
  ]);
  return {
    total,
    page: data.ledgerPage,
    pages: Math.max(1, Math.ceil(total / 50)),
    items: rows.map((row) => ({ ...row, amount: row.amount.toFixed(2) })),
    totals: financeTotals(
      groups.map((g) => ({
        type: g.type,
        paymentStatus: g.paymentStatus,
        amount: g._sum.amount ?? new Prisma.Decimal(0),
      })),
    ),
  };
}
export async function createFinancialTransaction(input: unknown) {
  const actor = await requireOwner(),
    data = schema.financeInput.parse(input),
    amount = new Prisma.Decimal(data.amount);
  ensure(amount.gt(0) && amount.lte("999999999999.99"), 400, "INVALID_AMOUNT");
  return db.$transaction(async (tx) => {
    if (data.bookingId)
      ensure(
        await tx.booking.count({ where: { id: data.bookingId } }),
        404,
        "NOT_FOUND",
      );
    if (data.driverId)
      ensure(
        await tx.driverProfile.count({ where: { id: data.driverId } }),
        404,
        "NOT_FOUND",
      );
    const row = await tx.financialTransaction.create({
      data: {
        bookingId: data.bookingId || null,
        driverId: data.driverId || null,
        type: data.type,
        paymentStatus: data.paymentStatus,
        amount,
        occurredAt: schema.day(data.occurredAt),
        note: data.note,
        createdById: actor.id,
      },
      select: { id: true },
    });
    await tx.auditLog.create({
      data: {
        actorId: actor.id,
        action: "FINANCIAL_TRANSACTION_CREATED",
        resourceType: "FinancialTransaction",
        resourceId: row.id,
      },
    });
    return { ok: true, id: row.id };
  });
}
export async function markPayment(id: string, input: unknown) {
  const actor = await requireOwner(),
    data = z
      .object({
        paymentStatus: z.enum(["PAID", "UNPAID"]),
        confirmed: z.literal(true),
      })
      .strict()
      .parse(input);
  return db.$transaction(async (tx) => {
    const old = await tx.financialTransaction.findUnique({
      where: { id },
      select: {
        paymentStatus: true,
        type: true,
        ledgerKey: true,
        booking: { select: { status: true } },
      },
    });
    ensure(old, 404, "NOT_FOUND");
    ensure(
      !(
        old.ledgerKey &&
        old.type === "REVENUE" &&
        old.booking?.status === "COMPLETED"
      ) || data.paymentStatus === "PAID",
      409,
      "COMPLETED_CUSTOMER_PAID",
    );
    await tx.financialTransaction.update({
      where: { id },
      data: { paymentStatus: data.paymentStatus },
    });
    await tx.auditLog.create({
      data: {
        actorId: actor.id,
        action: "PAYMENT_STATUS_CHANGED",
        resourceType: "FinancialTransaction",
        resourceId: id,
        metadata: { from: old.paymentStatus, to: data.paymentStatus },
      },
    });
    return { ok: true };
  });
}
export async function analyticsData(input: unknown = {}) {
  await requireOwner();
  const { data, where } = period(input);
  const [transactions, bookings, performance] = await Promise.all([
    db.financialTransaction.findMany({
      where,
      select: {
        amount: true,
        type: true,
        paymentStatus: true,
        occurredAt: true,
      },
    }),
    db.booking.findMany({
      where: {
        assignedDriverId: data.driverId,
        serviceId: data.serviceId,
        transportationDate:
          data.from || data.to
            ? {
                gte: data.from ? schema.day(data.from) : undefined,
                lte: data.to ? schema.day(data.to) : undefined,
              }
            : undefined,
      },
      select: { status: true, transportationDate: true },
    }),
    db.booking.groupBy({
      by: ["assignedDriverId"],
      where: {
        status: "COMPLETED",
        assignedDriverId: data.driverId || { not: null },
        serviceId: data.serviceId,
        transportationDate:
          data.from || data.to
            ? {
                gte: data.from ? schema.day(data.from) : undefined,
                lte: data.to ? schema.day(data.to) : undefined,
              }
            : undefined,
      },
      _count: { _all: true },
    }),
  ]);
  const buckets = new Map<
    string,
    { revenue: Prisma.Decimal; expenses: Prisma.Decimal; bookings: number }
  >();
  const key = (date: Date) =>
    date.toISOString().slice(0, data.group === "year" ? 4 : 7);
  const get = (k: string) => {
    let value = buckets.get(k);
    if (!value) {
      value = {
        revenue: new Prisma.Decimal(0),
        expenses: new Prisma.Decimal(0),
        bookings: 0,
      };
      buckets.set(k, value);
    }
    return value;
  };
  for (const row of transactions) {
    if (row.paymentStatus !== "PAID") continue;
    const bucket = get(key(row.occurredAt));
    if (row.type === "REVENUE") bucket.revenue = bucket.revenue.add(row.amount);
    else bucket.expenses = bucket.expenses.add(row.amount);
  }
  for (const booking of bookings)
    get(key(booking.transportationDate)).bookings++;
  const driverIds = performance.flatMap((row) =>
    row.assignedDriverId ? [row.assignedDriverId] : [],
  );
  const names = await db.driverProfile.findMany({
    where: { id: { in: driverIds } },
    select: {
      id: true,
      legacyName: true,
      user: { select: { firstName: true, lastName: true } },
    },
  });
  return {
    totals: financeTotals(transactions),
    periods: [...buckets]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([label, value]) => ({
        label,
        revenue: value.revenue.toFixed(2),
        expenses: value.expenses.toFixed(2),
        profit: value.revenue.sub(value.expenses).toFixed(2),
        bookings: value.bookings,
      })),
    statuses: {
      IN_PROGRESS: bookings.filter((row) => row.status === "IN_PROGRESS")
        .length,
      COMPLETED: bookings.filter((row) => row.status === "COMPLETED").length,
      CANCELLED: bookings.filter((row) => row.status === "CANCELLED").length,
    },
    driverPerformance: performance.map((row) => ({
      driver: names.find((name) => name.id === row.assignedDriverId),
      completed: row._count._all,
    })),
  };
}

export async function financeReferences() {
  await requireOwner();
  const [bookings, drivers] = await db.$transaction([
    db.booking.findMany({
      select: { id: true, reference: true },
      orderBy: { createdAt: "desc" },
    }),
    db.driverProfile.findMany({
      select: {
        id: true,
        legacyName: true,
        user: { select: { firstName: true, lastName: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
  ]);
  return { bookings, drivers };
}
