import "server-only";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireOwner } from "../platform/access";
import { analyticsPeriod, reportingBuckets } from "@/lib/analytics-period";
export type FinancialBucket = {
  period: string;
  from: string;
  to: string;
  gross: string;
  commission: string;
  share: string;
  completed: number;
  priced: number;
  average: string | null;
};
export type StatusBucket = {
  period: string;
  from: string;
  to: string;
  completed: number;
  ongoing: number;
  cancelled: number;
  total: number;
};
export type StatusRow = {
  status: string;
  count: number;
  value: string;
  recognized: string;
};
export type Dimension = {
  id: string;
  nameKa: string;
  nameEn: string;
  nameRu: string;
  requests: number;
  completed: number;
  cohortCompleted: number;
  ongoing: number;
  cancelled: number;
  completionRate: string | null;
  cancellationRate: string | null;
  gross: string;
  commission: string;
  share: string;
  average: string | null;
  percentage: string;
  records: number;
  totalRequests: number;
  totalCompleted: number;
  totalGross: string;
  totalCommission: string;
  totalShare: string;
  totalOngoing: number;
  totalCancelled: number;
  imageId: string | null;
  assignmentMinutes: string | null;
};
export type CustomerActivity = {
  id: string;
  name: string;
  requests: number;
  completed: number;
  gross: string;
  average: string | null;
  records: number;
  totalRequests: number;
  totalCompleted: number;
  totalGross: string;
};
const G = Prisma.sql`coalesce(s."grossAmount",b."priceSnapshot",0)`;
const C = Prisma.sql`coalesce(s."companyCommission",round(b."priceSnapshot"*.15,2),0)`;
const D = Prisma.sql`coalesce(s."driverPayout",b."priceSnapshot"-round(b."priceSnapshot"*.15,2),0)`;
export async function analyticsData(input: unknown = {}) {
  await requireOwner();
  return db.$transaction((tx) => analyticsSnapshot(input, tx), {
    isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead,
    maxWait: 10000,
    timeout: 60000,
  });
}
async function analyticsSnapshot(
  input: unknown,
  database: Prisma.TransactionClient,
) {
  const p = analyticsPeriod(input),
    f = z
      .object({
        driverId: z.string().max(100).optional(),
        serviceId: z.string().max(100).optional(),
        categoryId: z.string().max(100).optional(),
        q: z.string().max(160).optional(),
        driversPage: z.coerce.number().int().min(1).default(1),
        servicesPage: z.coerce.number().int().min(1).default(1),
        categoriesPage: z.coerce.number().int().min(1).default(1),
        customerPage: z.coerce.number().int().min(1).default(1),
        dailyPage: z.coerce.number().int().min(1).default(1),
        monthlyPage: z.coerce.number().int().min(1).default(1),
        customerSeriesPage: z.coerce.number().int().min(1).default(1),
        rankSort: z.enum(["count", "value"]).default("count"),
      })
      .parse(input);
  const clauses = [Prisma.sql`TRUE`];
  for (const [value, key] of [
    [f.driverId, "assignedDriverId"],
    [f.serviceId, "serviceId"],
    [f.categoryId, "vehicleCategoryId"],
  ] as const)
    if (value)
      clauses.push(
        value === "unassigned"
          ? Prisma.sql`${Prisma.raw('b."' + key + '"')} IS NULL`
          : Prisma.sql`${Prisma.raw('b."' + key + '"')}=${value}`,
      );
  if (f.q)
    clauses.push(
      Prisma.sql`(b.reference ILIKE ${"%" + f.q + "%"} OR b."customerName" ILIKE ${"%" + f.q + "%"} OR b."customerPhone" LIKE ${"%" + f.q + "%"})`,
    );
  const base = Prisma.join(clauses, " AND "),
    op = Prisma.sql`${base} AND b."createdAt">=${p.start} AND b."createdAt"<${p.end}`,
    fin = Prisma.sql`${base} AND b.status='COMPLETED' AND b."priceCurrency"='GEL' AND b."completionDate">=${p.start} AND b."completionDate"<${p.end}`;
  const allSource = Prisma.sql`FROM "Booking" b LEFT JOIN "BookingFinance" s ON s."bookingId"=b.id`;
  const bucket = (column: Prisma.Sql, grain: string = p.grain) =>
    Prisma.sql`date_trunc(${grain},${column} AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Tbilisi')`;
  const boundary = (grain: string) =>
    Prisma.raw(
      grain === "day"
        ? "interval '1 day'"
        : grain === "week"
          ? "interval '1 week'"
          : "interval '1 month'",
    );
  async function aggregate(start: Date, end: Date) {
    return (
      await database.$queryRaw<
        {
          gross: string;
          commission: string;
          share: string;
          completed: number;
          priced: number;
          average: string | null;
          requests: number;
          cohortCompleted: number;
          cancelled: number;
          completionRate: string | null;
          cancellationRate: string | null;
          unpriced: number;
          missingSnapshots: number;
        }[]
      >(
        Prisma.sql`WITH op AS (SELECT count(*)::int requests,count(*) FILTER(WHERE b.status='COMPLETED')::int completed,count(*) FILTER(WHERE b.status='CANCELLED')::int cancelled FROM "Booking" b WHERE ${base} AND b."createdAt">=${start} AND b."createdAt"<${end}), f AS (SELECT coalesce(sum(${G}),0)::text gross,coalesce(sum(${C}),0)::text commission,coalesce(sum(${D}),0)::text share,count(*)::int completed,count(coalesce(s."grossAmount",b."priceSnapshot"))::int priced,round(sum(${G})/nullif(count(coalesce(s."grossAmount",b."priceSnapshot")),0),2)::text average,count(*) FILTER(WHERE coalesce(s."grossAmount",b."priceSnapshot") IS NULL)::int unpriced,count(*) FILTER(WHERE s.id IS NULL)::int "missingSnapshots" ${allSource} WHERE ${base} AND b.status='COMPLETED' AND b."priceCurrency"='GEL' AND b."completionDate">=${start} AND b."completionDate"<${end}) SELECT f.*,op.requests,op.completed AS "cohortCompleted",op.cancelled,round(op.completed*100.0/nullif(op.requests,0),1)::text "completionRate",round(op.cancelled*100.0/nullif(op.requests,0),1)::text "cancellationRate" FROM op CROSS JOIN f`,
      )
    )[0];
  }
  async function financialBuckets(grain: string, limit?: { page: number }) {
    const rows = await database.$queryRaw<
      (FinancialBucket & {
        records: number;
        totalGross: string;
        totalCommission: string;
        totalShare: string;
        totalCompleted: number;
      })[]
    >(
      Prisma.sql`WITH grouped AS (SELECT ${bucket(Prisma.sql`b."completionDate"`, grain)} period,sum(${G}) gross,sum(${C}) commission,sum(${D}) share,count(*)::int completed,count(coalesce(s."grossAmount",b."priceSnapshot"))::int priced ${allSource} WHERE ${fin} GROUP BY 1) SELECT to_char(period,'YYYY-MM-DD') period,to_char(greatest(period,${p.from}::date),'YYYY-MM-DD') AS "from",to_char(least((period+${boundary(grain)}-interval '1 day')::date,${p.to}::date),'YYYY-MM-DD') AS "to",gross::text,commission::text,share::text,completed,priced,round(gross/nullif(priced,0),2)::text average,count(*) OVER()::int records,sum(gross) OVER()::text "totalGross",sum(commission) OVER()::text "totalCommission",sum(share) OVER()::text "totalShare",sum(completed) OVER()::int "totalCompleted" FROM grouped ORDER BY period ${limit ? Prisma.sql`DESC OFFSET ${(limit.page - 1) * 50} LIMIT 50` : Prisma.sql`ASC`}`,
    );
    return rows;
  }
  async function dimension(
    kind: "drivers" | "services" | "categories",
    page: number,
    top = false,
  ) {
    const key =
        kind === "drivers"
          ? "assignedDriverId"
          : kind === "services"
            ? "serviceId"
            : "vehicleCategoryId",
      id = Prisma.sql`coalesce(${Prisma.raw('b."' + key + '"')},'__none__')`;
    const entity =
      kind === "drivers"
        ? Prisma.sql`SELECT d.id,coalesce(nullif(concat_ws(' ',u."firstName",u."lastName"),''),d."legacyName") AS "nameKa",coalesce(nullif(concat_ws(' ',u."firstName",u."lastName"),''),d."legacyName") AS "nameEn",coalesce(nullif(concat_ws(' ',u."firstName",u."lastName"),''),d."legacyName") AS "nameRu",(SELECT "imageId" FROM "DriverPhoto" WHERE "driverId"=d.id AND kind='PROFILE' AND "hiddenAt" IS NULL ORDER BY "createdAt" DESC LIMIT 1) AS "imageId" FROM "Driver" d LEFT JOIN "User" u ON u.id=d."userId"`
        : Prisma.sql`SELECT id,"nameKa","nameEn","nameRu",null::text AS "imageId" FROM ${Prisma.raw(kind === "services" ? '"Service"' : '"VehicleCategory"')}`;
    const rows = await database.$queryRaw<Dimension[]>(
      Prisma.sql`WITH entities AS (${entity} UNION ALL SELECT '__none__','არ არის მითითებული','Unassigned / not specified','Не указано',null), op AS (SELECT ${id} id,count(*)::int requests,count(*) FILTER(WHERE b.status='COMPLETED')::int completed,count(*) FILTER(WHERE b.status='IN_PROGRESS')::int ongoing,count(*) FILTER(WHERE b.status='CANCELLED')::int cancelled FROM "Booking" b WHERE ${op} GROUP BY 1), f AS (SELECT ${id} id,count(*)::int completed,sum(${G}) gross,sum(${C}) commission,sum(${D}) share,count(coalesce(s."grossAmount",b."priceSnapshot"))::int priced,round(avg(extract(epoch from (b."completionDate"-a."createdAt"))/60.0) FILTER(WHERE a."createdAt"<=b."completionDate"),1)::text duration ${allSource} LEFT JOIN LATERAL(SELECT h."createdAt" FROM "BookingAssignmentHistory" h WHERE h."bookingId"=b.id AND h."nextDriverId"=b."assignedDriverId" AND h."createdAt"<=b."completionDate" ORDER BY h."createdAt" DESC LIMIT 1) a ON true WHERE ${fin} GROUP BY 1) SELECT e.*,coalesce(o.requests,0)::int requests,coalesce(f.completed,0)::int completed,coalesce(o.completed,0)::int "cohortCompleted",coalesce(o.ongoing,0)::int ongoing,coalesce(o.cancelled,0)::int cancelled,round(o.completed*100.0/nullif(o.requests,0),1)::text "completionRate",round(o.cancelled*100.0/nullif(o.requests,0),1)::text "cancellationRate",coalesce(f.gross,0)::text gross,coalesce(f.commission,0)::text commission,coalesce(f.share,0)::text share,round(f.gross/nullif(f.priced,0),2)::text average,coalesce(round(f.completed*100.0/nullif(sum(coalesce(f.completed,0)) OVER(),0),1),0)::text percentage,f.duration AS "assignmentMinutes",count(*) OVER()::int records,sum(coalesce(o.requests,0)) OVER()::int "totalRequests",sum(coalesce(f.completed,0)) OVER()::int "totalCompleted",sum(coalesce(o.ongoing,0)) OVER()::int "totalOngoing",sum(coalesce(o.cancelled,0)) OVER()::int "totalCancelled",sum(coalesce(f.gross,0)) OVER()::text "totalGross",sum(coalesce(f.commission,0)) OVER()::text "totalCommission",sum(coalesce(f.share,0)) OVER()::text "totalShare" FROM entities e LEFT JOIN op o USING(id) LEFT JOIN f USING(id) WHERE e.id<>'__none__' OR coalesce(o.requests,0)>0 OR coalesce(f.completed,0)>0 ORDER BY ${f.rankSort === "value" ? Prisma.sql`coalesce(f.gross,0) DESC` : Prisma.sql`coalesce(f.completed,0) DESC`},e."nameEn",e.id OFFSET ${(page - 1) * 50} LIMIT ${top ? 5 : 50}`,
    );
    return rows;
  }
  const [
    current,
    previous,
    series,
    statuses,
    statusTrend,
    drivers,
    categories,
    services,
    topDrivers,
    daily,
    monthly,
    customerData,
    heatmap,
    snapshot,
  ] = await Promise.all([
    aggregate(p.start, p.end),
    aggregate(p.previousStart, p.previousEnd),
    financialBuckets(p.grain),
    database.$queryRaw<StatusRow[]>(
      Prisma.sql`SELECT b.status::text,count(*)::int AS count,coalesce(sum(CASE WHEN b."priceCurrency"='GEL' THEN b."priceSnapshot" ELSE 0 END),0)::text value,coalesce(sum(CASE WHEN b.status='COMPLETED' AND b."priceCurrency"='GEL' THEN ${G} ELSE 0 END),0)::text recognized ${allSource} WHERE ${op} GROUP BY b.status`,
    ),
    database.$queryRaw<StatusBucket[]>(
      Prisma.sql`SELECT to_char(${bucket(Prisma.sql`b."createdAt"`)},'YYYY-MM-DD') period,to_char(greatest(${bucket(Prisma.sql`b."createdAt"`)},${p.from}::date),'YYYY-MM-DD') AS "from",to_char(least((${bucket(Prisma.sql`b."createdAt"`)}+${boundary(p.grain)}-interval '1 day')::date,${p.to}::date),'YYYY-MM-DD') AS "to",count(*) FILTER(WHERE b.status='COMPLETED')::int completed,count(*) FILTER(WHERE b.status='IN_PROGRESS')::int ongoing,count(*) FILTER(WHERE b.status='CANCELLED')::int cancelled,count(*)::int total FROM "Booking" b WHERE ${op} GROUP BY 1,2,3 ORDER BY 1`,
    ),
    dimension("drivers", f.driversPage),
    dimension("categories", f.categoriesPage),
    dimension("services", f.servicesPage),
    dimension("drivers", 1, true),
    financialBuckets("day", { page: f.dailyPage }),
    financialBuckets("month", { page: f.monthlyPage }),
    customerAnalytics(p, base, f.customerPage, database),
    database.$queryRaw<
      { mode: string; weekday: number; hour: number; count: number }[]
    >(
      Prisma.sql`WITH source AS(SELECT 'created' mode,b."createdAt" AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Tbilisi' local FROM "Booking" b WHERE ${op} UNION ALL SELECT 'scheduled',coalesce(b."requestedStart",CASE WHEN b."preferredTime" ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' THEN (b."transportationDate"::date+b."preferredTime"::time) AT TIME ZONE 'Asia/Tbilisi' END) AT TIME ZONE 'Asia/Tbilisi' FROM "Booking" b WHERE ${base} AND b.status<>'CANCELLED' AND b."assignedDriverId" IS NOT NULL AND coalesce(b."requestedStart",CASE WHEN b."preferredTime" ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' THEN (b."transportationDate"::date+b."preferredTime"::time) AT TIME ZONE 'Asia/Tbilisi' END)>=${p.start} AND coalesce(b."requestedStart",CASE WHEN b."preferredTime" ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' THEN (b."transportationDate"::date+b."preferredTime"::time) AT TIME ZONE 'Asia/Tbilisi' END)<${p.end}) SELECT mode,extract(dow from local)::int weekday,extract(hour from local)::int AS "hour",count(*)::int count FROM source WHERE local IS NOT NULL GROUP BY 1,2,3`,
    ),
    database.driverProfile.groupBy({
      by: ["availability"],
      where: {
        deletedAt: null,
        approvalStatus: "APPROVED",
        user: { role: "DRIVER", isActive: true },
      },
      _count: { _all: true },
    }),
  ]);
  const bins = reportingBuckets(p);
  const filledFinancial = bins.map(
    (bin) =>
      series.find((r) => r.period === bin.period) ?? {
        ...bin,
        gross: "0.00",
        commission: "0.00",
        share: "0.00",
        completed: 0,
        priced: 0,
        average: null,
        records: 0,
        totalGross: "0",
        totalCommission: "0",
        totalShare: "0",
        totalCompleted: 0,
      },
  );
  const filledStatus = bins.map(
    (bin) =>
      statusTrend.find((r) => r.period === bin.period) ?? {
        ...bin,
        completed: 0,
        ongoing: 0,
        cancelled: 0,
        total: 0,
      },
  );
  customerData.series = bins.map(
    (bin) =>
      customerData.series.find((r) => r.period === bin.period) ?? {
        period: bin.period,
        newCustomers: 0,
        returning: 0,
      },
  );
  const hours = await driverHours(
    [
      ...new Set(
        [...drivers, ...topDrivers]
          .map((r) => r.id)
          .filter((id) => id !== "__none__"),
      ),
    ],
    p,
    database,
  );
  const compare = (a: string | number | null, b: string | number | null) =>
    a === null || b === null || new Prisma.Decimal(b).isZero()
      ? null
      : new Prisma.Decimal(a)
          .sub(b)
          .div(new Prisma.Decimal(b).abs())
          .mul(100)
          .toFixed(1);
  const includeNow = p.start <= new Date() && p.end > new Date();
  return {
    period: {
      ...p,
      start: p.start.toISOString(),
      end: p.end.toISOString(),
      previousStart: p.previousStart.toISOString(),
      previousEnd: p.previousEnd.toISOString(),
    },
    filters: f,
    current,
    previous,
    changes: Object.fromEntries(
      (
        [
          "gross",
          "commission",
          "completed",
          "average",
          "requests",
          "completionRate",
          "cancellationRate",
        ] as const
      ).map((k) => [k, compare(current[k], previous[k])]),
    ),
    series: filledFinancial,
    statuses,
    statusTrend: filledStatus,
    drivers,
    categories,
    services,
    topDrivers,
    hours,
    daily,
    monthly,
    customers: customerData,
    heatmap,
    availability: {
      active: includeNow
        ? snapshot.reduce((n, r) => n + r._count._all, 0)
        : null,
      available: includeNow
        ? (snapshot.find((r) => r.availability === "AVAILABLE")?._count._all ??
          0)
        : null,
    },
    quality: {
      unpricedCompleted: current.unpriced,
      missingFinancialSnapshots: current.missingSnapshots,
    },
  };
}
async function customerAnalytics(
  p: ReturnType<typeof analyticsPeriod>,
  base: Prisma.Sql,
  page: number,
  database: Prisma.TransactionClient,
) {
  const cte = Prisma.sql`WITH activity AS(SELECT b."customerId" id,min(b."createdAt") first,count(*)::int requests FROM "Booking" b WHERE ${base} AND b."customerId" IS NOT NULL AND b."createdAt">=${p.start} AND b."createdAt"<${p.end} GROUP BY 1), old AS(SELECT DISTINCT b."customerId" id FROM "Booking" b WHERE ${base} AND b."customerId" IS NOT NULL AND b."createdAt"<${p.start}), prior AS(SELECT DISTINCT b."customerId" id FROM "Booking" b WHERE ${base} AND b."customerId" IS NOT NULL AND b."createdAt">=${p.previousStart} AND b."createdAt"<${p.previousEnd}), completed AS(SELECT b."customerId" id,count(*)::int completed,sum(${G}) gross,count(coalesce(s."grossAmount",b."priceSnapshot")) priced ${Prisma.sql`FROM "Booking" b LEFT JOIN "BookingFinance" s ON s."bookingId"=b.id`} WHERE ${base} AND b."customerId" IS NOT NULL AND b.status='COMPLETED' AND b."priceCurrency"='GEL' AND b."completionDate">=${p.start} AND b."completionDate"<${p.end} GROUP BY 1)`;
  const [summary, series, rows] = await Promise.all([
    database.$queryRaw<
      {
        newCustomers: number;
        returning: number;
        known: number;
        repeatRate: string | null;
        retained: number;
        prior: number;
        retentionRate: string | null;
        unidentified: number;
      }[]
    >(
      Prisma.sql`${cte} SELECT (SELECT count(*)::int FROM "Customer" WHERE "createdAt">=${p.start} AND "createdAt"<${p.end}) AS "newCustomers",(SELECT count(*)::int FROM activity JOIN old USING(id)) AS "returning",(SELECT count(*)::int FROM activity) known,round((SELECT count(*) FROM activity JOIN old USING(id))*100.0/nullif((SELECT count(*) FROM activity),0),1)::text "repeatRate",(SELECT count(*)::int FROM activity JOIN prior USING(id)) retained,(SELECT count(*)::int FROM prior) prior,round((SELECT count(*) FROM activity JOIN prior USING(id))*100.0/nullif((SELECT count(*) FROM prior),0),1)::text "retentionRate",(SELECT count(*)::int FROM "Booking" b WHERE ${base} AND b."customerId" IS NULL AND b."createdAt">=${p.start} AND b."createdAt"<${p.end}) unidentified`,
    ),
    database.$queryRaw<
      { period: string; newCustomers: number; returning: number }[]
    >(
      Prisma.sql`${cte}, events AS(SELECT date_trunc(${p.grain},"createdAt" AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Tbilisi') period,1 n,0 r FROM "Customer" WHERE "createdAt">=${p.start} AND "createdAt"<${p.end} UNION ALL SELECT date_trunc(${p.grain},a.first AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Tbilisi'),0,1 FROM activity a JOIN old USING(id)) SELECT to_char(period,'YYYY-MM-DD') period,sum(n)::int "newCustomers",sum(r)::int AS "returning" FROM events GROUP BY 1 ORDER BY 1`,
    ),
    database.$queryRaw<CustomerActivity[]>(
      Prisma.sql`${cte} SELECT c.id,concat_ws(' ',c."firstName",c."lastName") name,coalesce(a.requests,0)::int requests,coalesce(f.completed,0)::int completed,coalesce(f.gross,0)::text gross,round(f.gross/nullif(f.priced,0),2)::text average,count(*) OVER()::int records,sum(coalesce(a.requests,0)) OVER()::int "totalRequests",sum(coalesce(f.completed,0)) OVER()::int "totalCompleted",sum(coalesce(f.gross,0)) OVER()::text "totalGross" FROM "Customer" c LEFT JOIN activity a ON a.id=c.id LEFT JOIN completed f ON f.id=c.id WHERE a.id IS NOT NULL OR f.id IS NOT NULL OR c."createdAt">=${p.start} AND c."createdAt"<${p.end} ORDER BY coalesce(f.completed,0) DESC,c.id OFFSET ${(page - 1) * 50} LIMIT 50`,
    ),
  ]);
  return { summary: summary[0], series, rows };
}
async function driverHours(
  ids: string[],
  p: ReturnType<typeof analyticsPeriod>,
  database: Prisma.TransactionClient,
) {
  if (!ids.length) return [];
  return database.$queryRaw<
    {
      id: string;
      availableHours: string | null;
      bookedHours: string;
      utilization: string | null;
      reliable: boolean;
    }[]
  >(
    Prisma.sql`WITH drivers AS(SELECT unnest(${ids}::text[]) id), dates AS(SELECT generate_series(${p.from}::date,${p.to}::date,interval '1 day')::date AS "day"), windows AS(SELECT d.id,range_agg(tstzrange(greatest((dates.day+w."startMinute"*interval '1 minute') AT TIME ZONE 'Asia/Tbilisi',${p.start}),least((dates.day+w."endMinute"*interval '1 minute') AT TIME ZONE 'Asia/Tbilisi',${p.end}),'[)')) ranges FROM drivers d JOIN "DriverWorkingSchedule" w ON w."driverId"=d.id CROSS JOIN dates WHERE w.enabled=true AND w.weekday=extract(dow from dates.day)::int GROUP BY d.id), rest AS(SELECT d.id,range_agg(tstzrange(greatest(r."startsAt",${p.start}),least(r."endsAt",${p.end}),'[)')) ranges FROM drivers d JOIN "DriverUnavailablePeriod" r ON r."driverId"=d.id WHERE r.active=true AND r."startsAt"<${p.end} AND r."endsAt">${p.start} GROUP BY d.id), jobs AS(SELECT d.id,range_agg(tstzrange(greatest(b."requestedStart",${p.start}),least(b."requestedEnd",${p.end}),'[)')) ranges FROM drivers d JOIN "Booking" b ON b."assignedDriverId"=d.id WHERE b.status<>'CANCELLED' AND b."requestedStart"<${p.end} AND b."requestedEnd">${p.start} GROUP BY d.id), a AS(SELECT d.id,w.ranges-coalesce(r.ranges,'{}'::tstzmultirange) available,coalesce(j.ranges,'{}'::tstzmultirange) booked,NOT EXISTS(SELECT 1 FROM "DriverWorkingSchedule" x WHERE x."driverId"=d.id AND x."updatedAt">${p.start}) AND NOT EXISTS(SELECT 1 FROM "DriverUnavailablePeriod" x WHERE x."driverId"=d.id AND x."updatedAt">${p.start} AND x."startsAt"<${p.end} AND x."endsAt">${p.start}) AND EXISTS(SELECT 1 FROM "DriverWorkingSchedule" x WHERE x."driverId"=d.id AND x.enabled) reliable FROM drivers d LEFT JOIN windows w USING(id) LEFT JOIN rest r USING(id) LEFT JOIN jobs j USING(id)), hours AS(SELECT a.*,coalesce((SELECT sum(extract(epoch from upper(t)-lower(t))/3600.0) FROM unnest(a.available) t),0) ah,coalesce((SELECT sum(extract(epoch from upper(t)-lower(t))/3600.0) FROM unnest(a.booked) t),0) bh,coalesce((SELECT sum(extract(epoch from upper(t)-lower(t))/3600.0) FROM unnest(a.available*a.booked) t),0) used FROM a) SELECT id,CASE WHEN reliable THEN round(ah,2)::text END "availableHours",round(bh,2)::text "bookedHours",CASE WHEN reliable THEN round(used*100.0/nullif(ah,0),1)::text END utilization,reliable FROM hours`,
  );
}
