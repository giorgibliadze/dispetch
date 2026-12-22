import { db } from "../src/lib/db";
import { commission } from "../src/server/business/commission";
import { completeFinance } from "../src/server/business/finance-ledger";
const apply = process.argv.includes("--apply");
try {
  const rows = await db.booking.findMany({
    where: { status: "COMPLETED" },
    select: {
      id: true,
      reference: true,
      priceSnapshot: true,
      assignedDriverId: true,
      completionDate: true,
      createdById: true,
      financeSnapshot: {
        select: {
          id: true,
          grossAmount: true,
          companyCommission: true,
          driverPayout: true,
        },
      },
      transactions: {
        where: { type: { in: ["REVENUE", "DRIVER_PAYMENT"] } },
        select: {
          ledgerKey: true,
          paymentStatus: true,
          amount: true,
          type: true,
        },
      },
    },
  });
  const owner = await db.user.findFirst({
    where: { role: "OWNER", isActive: true },
    select: { id: true },
  });
  const report = {
    mode: apply ? "apply" : "dry-run",
    completed: rows.length,
    alreadyConsistent: 0,
    reconciled: 0,
    wouldReconcile: 0,
    conflicts: [] as { reference: string; reason: string }[],
  };
  for (const row of rows) {
    if (
      row.priceSnapshot === null ||
      !row.assignedDriverId ||
      !row.completionDate
    ) {
      report.conflicts.push({
        reference: row.reference,
        reason: "Missing fixed price, driver or completion date",
      });
      continue;
    }
    if (
      row.financeSnapshot &&
      !row.financeSnapshot.grossAmount.eq(row.priceSnapshot)
    ) {
      report.conflicts.push({
        reference: row.reference,
        reason:
          "Historical snapshot differs; manual accounting review required",
      });
      continue;
    }
    const expected = commission(row.priceSnapshot);
    if (
      row.transactions.some((t) => !t.ledgerKey) ||
      (row.financeSnapshot &&
        (!row.financeSnapshot.companyCommission.eq(
          expected.companyCommission,
        ) ||
          !row.financeSnapshot.driverPayout.eq(expected.driverPayout))) ||
      row.transactions.some(
        (t) =>
          !t.amount.eq(
            t.type === "REVENUE" ? expected.grossAmount : expected.driverPayout,
          ),
      )
    ) {
      report.conflicts.push({
        reference: row.reference,
        reason:
          "Existing accounting amounts or manual entries require review; no automatic replacement",
      });
      continue;
    }
    const gross = row.transactions.find(
        (t) => t.ledgerKey === `booking:${row.id}:gross`,
      ),
      payout = row.transactions.find(
        (t) => t.ledgerKey === `booking:${row.id}:payout`,
      );
    if (
      row.financeSnapshot &&
      (row.priceSnapshot.isZero() ||
        (gross?.paymentStatus === "PAID" && payout))
    ) {
      report.alreadyConsistent++;
      continue;
    }
    report.wouldReconcile++;
    if (!apply) continue;
    if (!owner && !row.createdById) {
      report.conflicts.push({
        reference: row.reference,
        reason: "No accountable actor; bootstrap OWNER first",
      });
      continue;
    }
    await db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "Booking" WHERE id=${row.id} FOR UPDATE`;
      const current = await tx.booking.findUniqueOrThrow({
        where: { id: row.id },
        select: { status: true, version: true },
      });
      if (current.status !== "COMPLETED")
        throw Error("Booking status changed; retry reconciliation");
      await completeFinance(tx, row.id, owner?.id ?? row.createdById!);
      await tx.auditLog.create({
        data: {
          actorId: owner?.id ?? row.createdById,
          action: "FINANCE_RECONCILED",
          resourceType: "Booking",
          resourceId: row.id,
          metadata: { customerPaidOnCompletion: true },
        },
      });
    });
    report.reconciled++;
  }
  console.log(JSON.stringify(report, null, 2));
} finally {
  await db.$disconnect();
}
