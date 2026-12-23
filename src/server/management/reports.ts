import "server-only";
import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { requireOwner, requireRoles, hasPermission } from "../platform/access";
import { reportFilters } from "./report-filters";
import { commission } from "../business/commission";
import { operationalBookingSelect } from "../platform/selections";
export type StatRow = {
  id: string;
  nameKa: string;
  nameEn: string;
  nameRu: string;
  total: number;
  completed: number;
  ongoing: number;
  cancelled: number;
  gross: string;
  commission: string;
  payout: string;
  unpaid: string;
  _records: number;
  _total: number;
  _completed: number;
  _ongoing: number;
  _cancelled: number;
  _gross: string;
  _commission: string;
  _payout: string;
};
export type PeriodRow = {
  period: string;
  completed: number;
  gross: string;
  commission: string;
  payout: string;
};
export function reportConditions(input: unknown, financial = false) {
  const f = reportFilters(input),
    clauses: Prisma.Sql[] = [Prisma.sql`TRUE`];
  if (f.driverId)
    clauses.push(
      f.driverId === "unassigned"
        ? Prisma.sql`b."assignedDriverId" IS NULL`
        : Prisma.sql`b."assignedDriverId"=${f.driverId}`,
    );
  if (f.serviceId) clauses.push(Prisma.sql`b."serviceId"=${f.serviceId}`);
  if (f.categoryId)
    clauses.push(Prisma.sql`b."vehicleCategoryId"=${f.categoryId}`);
  if (f.q)
    clauses.push(
      Prisma.sql`(b.reference ILIKE ${"%" + f.q + "%"} OR b."customerName" ILIKE ${"%" + f.q + "%"} OR b."customerPhone" LIKE ${"%" + f.q + "%"})`,
    );
  const column =
    financial || f.basis === "completed"
      ? Prisma.sql`b."completionDate"`
      : f.basis === "scheduled"
        ? Prisma.sql`b."transportationDate"`
        : Prisma.sql`b."createdAt"`;
  const start =
    !financial && f.basis === "scheduled" && f.from
      ? new Date(f.from)
      : f.start;
  const end =
    !financial && f.basis === "scheduled" && f.to
      ? new Date(new Date(f.to).getTime() + 86400000)
      : f.end;
  if (start) clauses.push(Prisma.sql`${column}>=${start}`);
  if (end) clauses.push(Prisma.sql`${column}<${end}`);
  if (financial) clauses.push(Prisma.sql`b.status='COMPLETED'`);
  return { f, where: Prisma.join(clauses, " AND ") };
}
const gross = Prisma.sql`COALESCE(s."grossAmount",b."priceSnapshot",0)`;
const fee = Prisma.sql`COALESCE(s."companyCommission",round(b."priceSnapshot"*0.15,2),0)`;
const share = Prisma.sql`COALESCE(s."driverPayout",b."priceSnapshot"-round(b."priceSnapshot"*0.15,2),0)`;
export async function managementReport(input: unknown) {
  const actor = await requireRoles("OWNER", "DISPATCHER");
  const { f, where } = reportConditions(input),
    fin = reportConditions(input, true).where;
  const canBookings = hasPermission(actor, "BOOKING_READ"),
    canDrivers = hasPermission(actor, "DRIVER_READ");
  const [statuses, driverCounts, customers, unassigned] = await Promise.all([
    canBookings
      ? db.$queryRaw<
          { status: string; count: number; value: string; recognized: string }[]
        >(
          Prisma.sql`SELECT status::text, count(*)::int AS count,coalesce(sum(b."priceSnapshot"),0)::text AS value,coalesce(sum(CASE WHEN b.status='COMPLETED' THEN b."priceSnapshot" ELSE 0 END),0)::text AS recognized FROM "Booking" b WHERE ${where} GROUP BY status`,
        )
      : [],
    canDrivers
      ? db.driverProfile.groupBy({
          by: ["availability"],
          where: { deletedAt: null, user: { isActive: true, role: "DRIVER" } },
          _count: { _all: true },
        })
      : [],
    actor.role === "OWNER"
      ? db.customer.count({ where: { archivedAt: null } })
      : 0,
    canBookings
      ? db.$queryRaw<{ count: number }[]>(
          Prisma.sql`SELECT count(*)::int AS count FROM "Booking" b WHERE ${where} AND b."archivedAt" IS NULL AND b.status='IN_PROGRESS' AND b."assignedDriverId" IS NULL`,
        )
      : [],
  ]);
  const operational = {
    filters: f,
    statuses,
    drivers: (["AVAILABLE", "BUSY", "UNAVAILABLE"] as const).map(
      (availability) => ({
        availability,
        count:
          driverCounts.find((r) => r.availability === availability)?._count
            ._all ?? 0,
      }),
    ),
    customers,
    unassigned: unassigned[0]?.count ?? 0,
  };
  if (actor.role !== "OWNER") return { ...operational, financial: null };
  await requireOwner();
  const [
    totals,
    periods,
    monthly,
    dimensions,
    completedRows,
    completedCount,
    expenses,
    missing,
  ] = await Promise.all([
    db.$queryRaw<
      { gross: string; commission: string; payout: string; completed: number }[]
    >(
      Prisma.sql`SELECT coalesce(sum(${gross}),0)::text AS gross,coalesce(sum(${fee}),0)::text AS commission,coalesce(sum(${share}),0)::text AS payout,count(*)::int AS completed FROM "Booking" b LEFT JOIN "BookingFinance" s ON s."bookingId"=b.id WHERE ${fin}`,
    ),
    db.$queryRaw<PeriodRow[]>(
      Prisma.sql`SELECT to_char(b."completionDate" AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Tbilisi','YYYY-MM-DD') AS period,count(*)::int AS completed,coalesce(sum(${gross}),0)::text AS gross,coalesce(sum(${fee}),0)::text AS commission,coalesce(sum(${share}),0)::text AS payout FROM "Booking" b LEFT JOIN "BookingFinance" s ON s."bookingId"=b.id WHERE ${fin} GROUP BY 1 ORDER BY 1 DESC`,
    ),
    db.$queryRaw<PeriodRow[]>(
      Prisma.sql`SELECT to_char(b."completionDate" AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Tbilisi','YYYY-MM') AS period,count(*)::int AS completed,coalesce(sum(${gross}),0)::text AS gross,coalesce(sum(${fee}),0)::text AS commission,coalesce(sum(${share}),0)::text AS payout FROM "Booking" b LEFT JOIN "BookingFinance" s ON s."bookingId"=b.id WHERE ${fin} GROUP BY 1 ORDER BY 1 DESC`,
    ),
    Promise.all(
      (["drivers", "services", "categories"] as const).map(async (kind) => {
        const key =
          kind === "drivers"
            ? "assignedDriverId"
            : kind === "services"
              ? "serviceId"
              : "vehicleCategoryId";
        const source =
          kind === "drivers"
            ? Prisma.sql`SELECT d.id,coalesce(nullif(concat_ws(' ',u."firstName",u."lastName"),''),d."legacyName") AS "nameKa",coalesce(nullif(concat_ws(' ',u."firstName",u."lastName"),''),d."legacyName") AS "nameEn",coalesce(nullif(concat_ws(' ',u."firstName",u."lastName"),''),d."legacyName") AS "nameRu" FROM "Driver" d LEFT JOIN "User" u ON u.id=d."userId"`
            : Prisma.sql`SELECT id,"nameKa","nameEn","nameRu" FROM ${Prisma.raw(kind === "services" ? '"Service"' : '"VehicleCategory"')}`;
        const keySql = Prisma.sql`coalesce(${Prisma.raw("b." + '"' + key + '"')},'__none__')`;
        const rows = await db.$queryRaw<StatRow[]>(
          Prisma.sql`WITH entities AS (${source} UNION ALL SELECT '__none__','არ არის მითითებული','Unassigned / not specified','Не указано'), op AS (SELECT ${keySql} AS id,count(*)::int AS total,count(*) FILTER(WHERE b.status='COMPLETED')::int AS completed,count(*) FILTER(WHERE b.status='IN_PROGRESS')::int AS ongoing,count(*) FILTER(WHERE b.status='CANCELLED')::int AS cancelled FROM "Booking" b WHERE ${where} GROUP BY 1), fin AS (SELECT ${keySql} AS id,sum(${gross}) AS gross,sum(${fee}) AS commission,sum(${share}) AS payout FROM "Booking" b LEFT JOIN "BookingFinance" s ON s."bookingId"=b.id WHERE ${fin} GROUP BY 1), paid AS (SELECT ${keySql} AS id,sum(t.amount) AS amount FROM "FinancialTransaction" t JOIN "Booking" b ON b.id=t."bookingId" WHERE ${fin} AND t.type='DRIVER_PAYMENT' AND t."paymentStatus"='PAID' GROUP BY 1) SELECT count(*) OVER()::int AS "_records",sum(coalesce(o.total,0)) OVER()::int AS "_total",sum(coalesce(o.completed,0)) OVER()::int AS "_completed",sum(coalesce(o.ongoing,0)) OVER()::int AS "_ongoing",sum(coalesce(o.cancelled,0)) OVER()::int AS "_cancelled",(sum(coalesce(f.gross,0)) OVER())::text AS "_gross",(sum(coalesce(f.commission,0)) OVER())::text AS "_commission",(sum(coalesce(f.payout,0)) OVER())::text AS "_payout", e.*,coalesce(o.total,0)::int AS total,coalesce(o.completed,0)::int AS completed,coalesce(o.ongoing,0)::int AS ongoing,coalesce(o.cancelled,0)::int AS cancelled,coalesce(f.gross,0)::text AS gross,coalesce(f.commission,0)::text AS commission,coalesce(f.payout,0)::text AS payout,greatest(coalesce(f.payout,0)-coalesce(p.amount,0),0)::text AS unpaid FROM entities e LEFT JOIN op o USING(id) LEFT JOIN fin f USING(id) LEFT JOIN paid p USING(id) WHERE e.id <> '__none__' OR coalesce(o.total,0)>0 OR coalesce(f.gross,0)<>0 ORDER BY ${f.sort === "name" ? Prisma.sql`e."nameEn" ASC` : f.sort === "count" ? Prisma.sql`coalesce(o.total,0) DESC` : f.sort === "completed" ? Prisma.sql`coalesce(o.completed,0) DESC` : Prisma.sql`coalesce(f.gross,0) DESC`},e.id LIMIT 50 OFFSET ${(f[kind === "drivers" ? "driversPage" : kind === "services" ? "servicesPage" : "categoriesPage"] - 1) * 50}`,
        );
        return { kind, rows };
      }),
    ),
    db.$queryRaw<{ id: string }[]>(
      Prisma.sql`SELECT b.id FROM "Booking" b WHERE ${fin} ORDER BY ${f.sort === "oldest" ? Prisma.sql`b."completionDate" ASC` : f.sort === "priceAsc" ? Prisma.sql`b."priceSnapshot" ASC NULLS LAST` : f.sort === "priceDesc" ? Prisma.sql`b."priceSnapshot" DESC NULLS LAST` : Prisma.sql`b."completionDate" DESC`},b.id OFFSET ${(f.page - 1) * 50} LIMIT 50`,
    ),
    db.$queryRaw<{ count: number }[]>(
      Prisma.sql`SELECT count(*)::int AS count FROM "Booking" b WHERE ${fin}`,
    ),
    db.financialTransaction.aggregate({
      where: {
        type: { in: ["TRANSPORT_EXPENSE", "ADDITIONAL_EXPENSE"] },
        currency: "GEL",
        occurredAt: {
          gte: f.from ? new Date(f.from) : undefined,
          lt: f.to ? new Date(new Date(f.to).getTime() + 86400000) : undefined,
        },
        ...(f.driverId
          ? {
              OR: [
                { driverId: f.driverId },
                { booking: { assignedDriverId: f.driverId } },
              ],
            }
          : {}),
        ...(f.serviceId || f.categoryId || f.q
          ? {
              booking: {
                serviceId: f.serviceId,
                vehicleCategoryId: f.categoryId,
                ...(f.q
                  ? {
                      OR: [
                        { reference: { contains: f.q, mode: "insensitive" } },
                        {
                          customerName: { contains: f.q, mode: "insensitive" },
                        },
                        { customerPhone: { contains: f.q } },
                      ],
                    }
                  : {}),
              },
            }
          : {}),
      },
      _sum: { amount: true },
    }),
    db.$queryRaw<{ count: number }[]>(
      Prisma.sql`SELECT count(*)::int AS count FROM "Booking" b WHERE ${fin} AND (b."priceSnapshot" IS NULL OR NOT EXISTS(SELECT 1 FROM "BookingFinance" s WHERE s."bookingId"=b.id))`,
    ),
  ]);
  const rows = await db.booking.findMany({
    where: { id: { in: completedRows.map((r) => r.id) } },
    select: {
      ...operationalBookingSelect,
      financeSnapshot: true,
      transactions: {
        where: { type: "DRIVER_PAYMENT" },
        select: { paymentStatus: true, amount: true },
      },
    },
  });
  const byId = new Map(rows.map((r) => [r.id, r]));
  const ledger = completedRows.map(({ id }) => {
    const row = byId.get(id)!;
    const values =
      row.financeSnapshot ??
      (row.priceSnapshot !== null ? commission(row.priceSnapshot) : null);
    return {
      ...row,
      priceSnapshot: row.priceSnapshot?.toFixed(2) ?? null,
      financeSnapshot: undefined,
      transactions: undefined,
      gross: values?.grossAmount.toFixed(2) ?? null,
      commission: values?.companyCommission.toFixed(2) ?? null,
      payout: values?.driverPayout.toFixed(2) ?? null,
      payoutPaid:
        Boolean(values?.driverPayout.isZero()) ||
        (row.transactions.length > 0 &&
          row.transactions.every((t) => t.paymentStatus === "PAID")),
    };
  });
  return {
    ...operational,
    financial: {
      totals: totals[0],
      periods,
      monthly,
      dimensions,
      ledger,
      total: completedCount[0]?.count ?? 0,
      expenses: expenses._sum.amount?.toFixed(2) ?? "0.00",
      net: new Prisma.Decimal(totals[0]?.commission ?? 0)
        .sub(expenses._sum.amount ?? 0)
        .toFixed(2),
      missing: missing[0]?.count ?? 0,
    },
  };
}
