import Link from "next/link";
import { X } from "lucide-react";
import { translator, type Locale } from "@/lib/platform-i18n";
import type { Params } from "./table-tools";
export function FilterChips({
  params,
  base,
  language,
  exclude = [],
  labels = {},
}: {
  params: Params;
  base: string;
  language: Locale;
  exclude?: string[];
  labels?: Record<string, string>;
}) {
  const t = translator(language),
    items = Object.entries(params).filter(
      ([k, v]) =>
        v &&
        ![
          "page",
          "sort",
          "q",
          "preset",
          "basis",
          "group",
          "grain",
          "detail",
          "edit",
          "detailPage",
          ...exclude,
        ].includes(k) &&
        !k.endsWith("Page"),
    );
  return items.length ? (
    <div className="mg-filter-chips">
      {items.map(([key, value]) => {
        const q = new URLSearchParams();
        for (const [k, v] of Object.entries(params))
          if (v && k !== key && k !== "page" && !k.endsWith("Page"))
            q.set(k, v);
        const display =
          labels[key] ??
          (value!.length > 25 && !/^\d{4}-\d{2}-\d{2}$/.test(value!)
            ? t("scopedFilter")
            : t(value!));
        return (
          <Link
            className="mg-filter-chip"
            key={key}
            href={base + (q.size ? "?" + q : "")}
            title={t("removeFilter") + " · " + t(key)}
          >
            {t(key)}: {display}
            <X size={12} aria-hidden />
          </Link>
        );
      })}
      {items.length > 1 && (
        <Link className="mg-filter-clear" href={base}>
          {t("clearFilters")}
        </Link>
      )}
    </div>
  ) : null;
}
