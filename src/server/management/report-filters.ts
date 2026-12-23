import { analyticsPeriod } from "../../lib/analytics-period";
import { z } from "zod";
import { localInstant, tbilisiDay } from "../business/time";
export const reportSchema = z
  .object({
    preset: z
      .enum([
        "today",
        "last7",
        "last30",
        "last3Months",
        "last6Months",
        "currentMonth",
        "previousMonth",
        "currentYear",
        "custom",
      ])
      .default("custom"),
    from: z.iso.date().optional(),
    to: z.iso.date().optional(),
    basis: z.enum(["created", "scheduled", "completed"]).default("created"),
    driverId: z.string().max(100).optional(),
    serviceId: z.string().max(100).optional(),
    categoryId: z.string().max(100).optional(),
    driversPage: z.coerce.number().int().min(1).default(1),
    servicesPage: z.coerce.number().int().min(1).default(1),
    categoriesPage: z.coerce.number().int().min(1).default(1),
    q: z.string().trim().max(160).default(""),
    page: z.coerce.number().int().min(1).default(1),
    sort: z
      .enum([
        "newest",
        "oldest",
        "priceDesc",
        "priceAsc",
        "name",
        "count",
        "completed",
      ])
      .default("newest"),
    month: z.coerce.number().int().min(1).max(12).optional(),
    year: z.coerce.number().int().min(2000).max(2200).optional(),
  })
  .refine((v) => !v.from || !v.to || v.from <= v.to, {
    path: ["to"],
    message: "Invalid date range",
  });
export function reportFilters(input: unknown, now = new Date()) {
  const data = reportSchema.parse(input),
    day = tbilisiDay(now),
    today = new Date(day + "T00:00:00Z");
  const iso = (d: Date) => d.toISOString().slice(0, 10);
  if (data.preset === "today") data.from = data.to = day;
  if (data.preset === "last7") {
    data.from = iso(new Date(today.getTime() - 6 * 86400000));
    data.to = day;
  }
  if (data.preset === "currentMonth") {
    data.from = day.slice(0, 7) + "-01";
    data.to = day;
  }
  if (data.preset === "currentYear") {
    data.from = day.slice(0, 4) + "-01-01";
    data.to = day;
  }
  if (data.preset === "previousMonth") {
    data.from = iso(
      new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - 1, 1)),
    );
    data.to = iso(
      new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), 0)),
    );
  }
  if (["last30", "last3Months", "last6Months"].includes(data.preset)) {
    const p = analyticsPeriod(data, now);
    data.from = p.from;
    data.to = p.to;
  }
  if (data.month && !data.year) data.year = Number(day.slice(0, 4));
  if (data.year) {
    data.from ??= iso(new Date(Date.UTC(data.year, (data.month ?? 1) - 1, 1)));
    data.to ??= iso(new Date(Date.UTC(data.year, data.month ?? 12, 0)));
  }
  return {
    ...data,
    start: data.from ? localInstant(data.from, 0) : undefined,
    end: data.to ? localInstant(data.to, 1440) : undefined,
  };
}
