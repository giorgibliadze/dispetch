import { Prisma } from "@prisma/client";
import { tbilisiDay } from "./time";
import { ensure } from "../platform/errors";
import { commission } from "./commission";
export async function completeFinance(
  tx: Prisma.TransactionClient,
  id: string,
  actorId: string,
) {
  const booking = await tx.booking.findUniqueOrThrow({
    where: { id },
    select: {
      priceSnapshot: true,
      priceCurrency: true,
      assignedDriverId: true,
      serviceId: true,
      completionDate: true,
    },
  });
  ensure(booking.priceSnapshot !== null, 409, "PRICE_NOT_CONFIGURED");
  ensure(
    booking.assignedDriverId && booking.completionDate,
    409,
    "DRIVER_REQUIRED",
  );
  const values = commission(booking.priceSnapshot);
  const old = await tx.bookingFinance.findUnique({ where: { bookingId: id } });
  ensure(
    !old ||
      (old.grossAmount.eq(values.grossAmount) &&
        old.companyCommission.eq(values.companyCommission) &&
        old.driverPayout.eq(values.driverPayout)),
    409,
    "FINANCIAL_REVIEW_REQUIRED",
  );
  if (old && old.completedAt.getTime() !== booking.completionDate.getTime())
    await tx.auditLog.create({
      data: {
        actorId,
        action: "FINANCIAL_RECOGNITION_RESTORED",
        resourceType: "Booking",
        resourceId: id,
        metadata: {
          previousCompletion: old.completedAt.toISOString(),
          completion: booking.completionDate.toISOString(),
        },
      },
    });
  await tx.bookingFinance.upsert({
    where: { bookingId: id },
    create: {
      bookingId: id,
      ...values,
      currency: booking.priceCurrency,
      completedAt: booking.completionDate,
    },
    update: { completedAt: booking.completionDate },
  });
  const occurredAt = new Date(tbilisiDay(booking.completionDate));
  for (const entry of [
    { key: "gross", type: "REVENUE" as const, amount: values.grossAmount },
    {
      key: "payout",
      type: "DRIVER_PAYMENT" as const,
      amount: values.driverPayout,
    },
  ]) {
    if (entry.amount.isZero()) continue; // Existing ledger requires positive amounts; free services need no payment entries.
    const ledgerKey = `booking:${id}:${entry.key}`;
    const prior = await tx.financialTransaction.findUnique({
      where: { ledgerKey },
      select: { amount: true },
    });
    ensure(
      !prior || prior.amount.eq(entry.amount),
      409,
      "FINANCIAL_REVIEW_REQUIRED",
    );
    await tx.financialTransaction.upsert({
      where: { ledgerKey },
      create: {
        ledgerKey,
        bookingId: id,
        driverId:
          entry.type === "DRIVER_PAYMENT" ? booking.assignedDriverId : null,
        type: entry.type,
        amount: entry.amount,
        currency: booking.priceCurrency,
        occurredAt,
        paymentStatus: entry.type === "REVENUE" ? "PAID" : "UNPAID",
        createdById: actorId,
        note: "Completed booking financial snapshot",
      },
      update: {
        ...(entry.type === "REVENUE" ? { paymentStatus: "PAID" as const } : {}),
        occurredAt,
      },
    });
  }
}
