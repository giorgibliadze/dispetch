import type { Locale } from "./platform-i18n";
export const chartColors = {
  gross: "#2563EB",
  commission: "#16A34A",
  share: "#16A34A",
  completed: "#16A34A",
  ongoing: "#EAB308",
  cancelled: "#DC2626",
} as const;
export const statusKeys = ["COMPLETED", "IN_PROGRESS", "CANCELLED"] as const;
export const statusField = {
  COMPLETED: "completed",
  IN_PROGRESS: "ongoing",
  CANCELLED: "cancelled",
} as const;
export function gel(value: string | number | null, locale: Locale) {
  if (value === null) return "N/A";
  const [integer, fraction = ""] = String(value).split(".");
  return `${BigInt(integer || "0").toLocaleString(locale === "ka" ? "ka-GE" : locale === "ru" ? "ru-RU" : "en-GB")}.${fraction.padEnd(2, "0").slice(0, 2)} GEL`;
}
export function percent(value: string | number | null) {
  return value === null ? "N/A" : `${value}%`;
}
/** Share of `part` in `whole` as a percentage rounded to one decimal; null when `whole` is zero. */
export function shareOf(
  part: string | number | { toString(): string } | null | undefined,
  whole: string | number | { toString(): string } | null | undefined,
) {
  const w = Number(whole ?? 0);
  if (!w) return null;
  return Math.round((Number(part ?? 0) / w) * 1000) / 10;
}
export function periodLabel(value: string, locale: Locale) {
  const d = new Date(value + "T00:00:00Z");
  const months = {
    ka: [
      "იან",
      "თებ",
      "მარ",
      "აპრ",
      "მაი",
      "ივნ",
      "ივლ",
      "აგვ",
      "სექ",
      "ოქტ",
      "ნოე",
      "დეკ",
    ],
    en: [
      "Jan",
      "Feb",
      "Mar",
      "Apr",
      "May",
      "Jun",
      "Jul",
      "Aug",
      "Sep",
      "Oct",
      "Nov",
      "Dec",
    ],
    ru: [
      "янв",
      "фев",
      "мар",
      "апр",
      "май",
      "июн",
      "июл",
      "авг",
      "сен",
      "окт",
      "ноя",
      "дек",
    ],
  };
  return d.getUTCDate() + " " + months[locale][d.getUTCMonth()];
}
/** Monotone cubic interpolation: preserves extrema, avoiding spurious negative revenue. */
export function monotonePath(points: { x: number; y: number }[]) {
  if (!points.length) return "";
  if (points.length === 1) return `M${points[0].x},${points[0].y}`;
  const slopes = points
      .slice(1)
      .map((p, i) => (p.y - points[i].y) / (p.x - points[i].x)),
    tangents = points.map((_, i) =>
      i === 0
        ? slopes[0]
        : i === points.length - 1
          ? slopes.at(-1)!
          : slopes[i - 1] * slopes[i] <= 0
            ? 0
            : 2 / (1 / slopes[i - 1] + 1 / slopes[i]),
    );
  return points.slice(1).reduce((path, p, i) => {
    const a = points[i],
      h = (p.x - a.x) / 3;
    return (
      path +
      ` C${a.x + h},${a.y + h * tangents[i]} ${p.x - h},${p.y - h * tangents[i + 1]} ${p.x},${p.y}`
    );
  }, `M${points[0].x},${points[0].y}`);
}
