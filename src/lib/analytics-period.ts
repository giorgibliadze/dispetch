import { z } from "zod";
const tbilisiDay = (date: Date) =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Tbilisi",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
export const reportingPresets = [
  "today",
  "last7",
  "last30",
  "currentMonth",
  "previousMonth",
  "last3Months",
  "last6Months",
  "currentYear",
  "custom",
] as const;
export function analyticsPeriod(input: unknown, now = new Date()) {
  const f = z
    .object({
      preset: z.enum(reportingPresets).optional(),
      from: z.iso.date().optional(),
      to: z.iso.date().optional(),
      month: z.coerce.number().int().min(1).max(12).optional(),
      year: z.coerce.number().int().min(2000).max(2200).optional(),
      grain: z.enum(["auto", "day", "week", "month"]).default("auto"),
    })
    .parse(input);
  const today = tbilisiDay(now),
    date = new Date(today + "T00:00:00Z"),
    iso = (d: Date) => d.toISOString().slice(0, 10),
    month = (offset: number) =>
      iso(
        new Date(
          Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + offset, 1),
        ),
      );
  const preset =
    f.preset ?? (f.from || f.to || f.year ? "custom" : "currentMonth");
  let from = f.from,
    to = f.to;
  if (preset === "today") from = to = today;
  if (preset === "last7" || preset === "last30") {
    from = iso(
      new Date(date.getTime() - (preset === "last7" ? 6 : 29) * 86400000),
    );
    to = today;
  }
  if (preset === "currentMonth") {
    from = month(0);
    to = today;
  }
  if (preset === "previousMonth") {
    from = month(-1);
    to = iso(new Date(new Date(month(0)).getTime() - 86400000));
  }
  if (preset === "last3Months" || preset === "last6Months") {
    from = month(preset === "last3Months" ? -2 : -5);
    to = today;
  }
  if (preset === "currentYear") {
    from = today.slice(0, 4) + "-01-01";
    to = today;
  }
  if (preset === "custom") {
    if (f.year) {
      from ??= iso(new Date(Date.UTC(f.year, (f.month ?? 1) - 1, 1)));
      to ??= iso(new Date(Date.UTC(f.year, f.month ?? 12, 0)));
    }
    to ??= today;
    from ??= to.slice(0, 7) + "-01";
  }
  const range = z
    .object({ from: z.iso.date(), to: z.iso.date() })
    .refine((v) => v.from <= v.to, { message: "INVALID_DATE" })
    .parse({ from, to });
  from = range.from;
  to = range.to;
  const days = Math.round((Date.parse(to) - Date.parse(from)) / 86400000) + 1;
  const start = tbilisiMidnight(from),
    end = tbilisiMidnight(iso(new Date(Date.parse(to) + 86400000))),
    previousFrom = iso(new Date(Date.parse(from) - days * 86400000)),
    previousStart = tbilisiMidnight(previousFrom),
    previousEnd = start;
  return {
    preset,
    from,
    to,
    start,
    end,
    days,
    grain:
      f.grain === "auto"
        ? days <= 45
          ? "day"
          : days <= 180
            ? "week"
            : "month"
        : f.grain,
    previousStart,
    previousEnd,
    previousFrom,
    previousTo: tbilisiDay(new Date(previousEnd.getTime() - 1)),
  };
}
export function tbilisiMidnight(day: string) {
  const target = Date.parse(day + "T00:00:00Z");
  let guess = target;
  const fmt = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Tbilisi",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  });
  for (let i = 0; i < 3; i++) {
    const parts = Object.fromEntries(
      fmt.formatToParts(new Date(guess)).map((p) => [p.type, p.value]),
    );
    const local = Date.UTC(
      Number(parts.year),
      Number(parts.month) - 1,
      Number(parts.day),
      Number(parts.hour),
      Number(parts.minute),
      Number(parts.second),
    );
    guess = target - (local - guess);
  }
  return new Date(guess);
}
export function reportingBuckets(p: ReturnType<typeof analyticsPeriod>) {
  const from = new Date(p.from + "T00:00:00Z"),
    last = new Date(p.to + "T00:00:00Z"),
    iso = (d: Date) => d.toISOString().slice(0, 10);
  let at = new Date(from);
  if (p.grain === "week")
    at.setUTCDate(at.getUTCDate() - ((at.getUTCDay() + 6) % 7));
  if (p.grain === "month") at.setUTCDate(1);
  const result: { period: string; from: string; to: string }[] = [];
  while (at <= last) {
    const next = new Date(at);
    if (p.grain === "month") next.setUTCMonth(next.getUTCMonth() + 1);
    else next.setUTCDate(next.getUTCDate() + (p.grain === "week" ? 7 : 1));
    result.push({
      period: iso(at),
      from: iso(at < from ? from : at),
      to: iso(new Date(Math.min(last.getTime(), next.getTime() - 86400000))),
    });
    at = next;
  }
  return result;
}
