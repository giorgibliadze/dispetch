import { Eye, Pencil } from "lucide-react";
import Link from "next/link";
import { translator, type Locale } from "@/lib/platform-i18n";
export type Params = Record<string, string | undefined>;
export function queryHref(base: string, params: Params, patch: Params = {}) {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries({ ...params, ...patch }))
    if (v && k !== "page") q.set(k, v);
  if (patch.page) q.set("page", patch.page);
  return base + (q.size ? "?" + q : "");
}
export function ActiveFilters({
  params,
  base,
  language,
}: {
  params: Params;
  base: string;
  language: Locale;
}) {
  const t = translator(language),
    entries = Object.entries(params).filter(
      ([k, v]) => v && !["page", "sort", "basis", "group"].includes(k),
    );
  return entries.length > 0 ? (
    <div className="mg-filters">
      <span>{t("activeFilters")}:</span>
      {entries.map(([k, v]) => (
        <span className="mg-filter" key={k}>
          {t(k)}: {t(v!)}
        </span>
      ))}
      <Link className="ghost" href={base}>
        {t("clearFilters")}
      </Link>
    </div>
  ) : null;
}
export function RecordCount({
  total,
  language,
}: {
  total: number;
  language: Locale;
}) {
  return (
    <span className="mg-count">
      {translator(language)("totalRecords")}:{" "}
      <strong>{total.toLocaleString()}</strong>
    </span>
  );
}
export function money(
  value: string | number | null | undefined,
  language: Locale,
) {
  if (value == null) return "—";
  return (
    new Intl.NumberFormat(
      language === "ka" ? "ka-GE" : language === "ru" ? "ru-RU" : "en-GB",
      { minimumFractionDigits: 2, maximumFractionDigits: 2 },
    ).format(Number(value)) + " GEL"
  );
}

export function ViewActions({
  href,
  language,
  edit = false,
}: {
  href: string;
  language: Locale;
  edit?: boolean;
}) {
  const t = translator(language);
  return (
    <div className="mg-actions">
      <Link
        className="ghost"
        href={href}
        title={t("view")}
        aria-label={t("view")}
      >
        <Eye size={16} />
      </Link>
      {edit && (
        <Link
          className="ghost"
          href={href}
          title={t("edit")}
          aria-label={t("edit")}
        >
          <Pencil size={16} />
        </Link>
      )}
    </div>
  );
}
