import { tbilisiDay, localInstant } from "./time";
import "server-only";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireOwner } from "../platform/access";
import { ensure } from "../platform/errors";
export { completeFinance } from "./finance-ledger";
export async function earnedFinance(input: unknown) {
  await requireOwner();
  const filter = z
    .object({
      from: z.iso.date().optional(),
      to: z.iso.date().optional(),
      driverId: z.string().max(100).optional(),
      serviceId: z.string().max(100).optional(),
      month: z.coerce.number().int().min(1).max(12).optional(),
      year: z.coerce.number().int().min(2000).max(2200).optional(),
    })
    .parse(input);
  if (filter.month && !filter.year) filter.year = new Date().getUTCFullYear();
  const rangeFrom = filter.from
    ? localInstant(filter.from, 0)
    : filter.year
      ? localInstant(
          new Date(Date.UTC(filter.year, (filter.month ?? 1) - 1, 1))
            .toISOString()
            .slice(0, 10),
          0,
        )
      : undefined;
  const rangeTo = filter.to
    ? localInstant(filter.to, 1440)
    : filter.year
      ? localInstant(
          new Date(Date.UTC(filter.year, filter.month ?? 12, 1))
            .toISOString()
            .slice(0, 10),
          0,
        )
      : undefined;
  const completedAt = { gte: rangeFrom, lt: rangeTo };
  const bookingWhere = {
    status: "COMPLETED" as const,
    assignedDriverId: filter.driverId,
    serviceId: filter.serviceId,
  };
  const [snapshots, ledger, expenses, missing] = await Promise.all([
    db.bookingFinance.findMany({
      where: { completedAt, currency: "GEL", booking: bookingWhere },
      select: {
        grossAmount: true,
        companyCommission: true,
        driverPayout: true,
        completedAt: true,
      },
    }),
    db.financialTransaction.findMany({
      where: {
        currency: "GEL",
        booking: { ...bookingWhere, financeSnapshot: { completedAt } },
      },
      select: { type: true, amount: true, paymentStatus: true },
    }),
    db.financialTransaction.findMany({
      where: {
        type: { in: ["TRANSPORT_EXPENSE", "ADDITIONAL_EXPENSE"] },
        currency: "GEL",
        occurredAt: { gte: rangeFrom, lt: rangeTo },
        driverId: filter.driverId,
        ...(filter.serviceId
          ? { booking: { serviceId: filter.serviceId } }
          : {}),
      },
      select: { amount: true },
    }),
    db.booking.count({
      where: {
        ...bookingWhere,
        completionDate: completedAt,
        priceSnapshot: null,
      },
    }),
  ]);
  const zero = () => new Prisma.Decimal(0),
    sum = <T>(rows: T[], value: (r: T) => Prisma.Decimal) =>
      rows.reduce((a, r) => a.add(value(r)), zero());
  const gross = sum(snapshots, (r) => r.grossAmount),
    earnedCommission = sum(snapshots, (r) => r.companyCommission),
    payouts = sum(snapshots, (r) => r.driverPayout),
    paidCustomers = gross,
    paidDrivers = sum(
      ledger.filter(
        (r) => r.type === "DRIVER_PAYMENT" && r.paymentStatus === "PAID",
      ),
      (r) => r.amount,
    ),
    recordedExpenses = sum(expenses, (r) => r.amount);
  const grouped = new Map<
    string,
    {
      gross: Prisma.Decimal;
      commission: Prisma.Decimal;
      payout: Prisma.Decimal;
    }
  >();
  for (const row of snapshots) {
    const month = tbilisiDay(row.completedAt).slice(0, 7),
      group = grouped.get(month) ?? {
        gross: zero(),
        commission: zero(),
        payout: zero(),
      };
    group.gross = group.gross.add(row.grossAmount);
    group.commission = group.commission.add(row.companyCommission);
    group.payout = group.payout.add(row.driverPayout);
    grouped.set(month, group);
  }
  return {
    totals: {
      completedGross: gross.toFixed(2),
      earnedCommission: earnedCommission.toFixed(2),
      driverPayouts: payouts.toFixed(2),
      paidCustomers: paidCustomers.toFixed(2),
      paidDrivers: paidDrivers.toFixed(2),
      outstandingCustomers: gross.sub(paidCustomers).toFixed(2),
      outstandingDrivers: payouts.sub(paidDrivers).toFixed(2),
      additionalExpenses: recordedExpenses.toFixed(2),
      earnedNetProfit: earnedCommission.sub(recordedExpenses).toFixed(2),
    },
    unpricedCompleted: missing,
    periods: [...grouped.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([period, row]) => ({
        period,
        gross: row.gross.toFixed(2),
        commission: row.commission.toFixed(2),
        payout: row.payout.toFixed(2),
      })),
  };
}
