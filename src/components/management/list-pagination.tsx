import Link from "next/link";
import { Fragment } from "react";
import { bookingPages, bookingRange } from "@/lib/booking-pagination";
import { translator, type Locale } from "@/lib/platform-i18n";
import type { Params } from "./table-tools";
export function ListPagination({
  page,
  pages,
  total,
  params,
  language,
  base = "",
  pageKey = "page",
}: {
  page: number;
  pages: number;
  total: number;
  params: Params;
  language: Locale;
  base?: string;
  pageKey?: string;
}) {
  const t = translator(language),
    r = bookingRange(page, total),
    numbers = bookingPages(page, pages),
    url = (value: number) => {
      const q = new URLSearchParams();
      for (const [k, v] of Object.entries(params)) if (v) q.set(k, v);
      q.set(pageKey, String(value));
      return base + "?" + q;
    };
  return (
    <div className="booking-pagination">
      <p>
        {r.from}–{r.to} {t("recordsOf")} {total}
      </p>
      <nav aria-label={t("pagination")}>
        {page > 1 ? (
          <Link className="ghost" href={url(page - 1)} prefetch={false}>
            {t("previous")}
          </Link>
        ) : (
          <span className="ghost" aria-disabled="true">
            {t("previous")}
          </span>
        )}
        {numbers.map((n, i) => (
          <Fragment key={n}>
            {i > 0 && n > numbers[i - 1] + 1 && <span>…</span>}
            <Link
              className="ghost"
              href={url(n)}
              aria-current={n === page ? "page" : undefined}
              prefetch={false}
            >
              {n}
            </Link>
          </Fragment>
        ))}
        {page < pages ? (
          <Link className="ghost" href={url(page + 1)} prefetch={false}>
            {t("next")}
          </Link>
        ) : (
          <span className="ghost" aria-disabled="true">
            {t("next")}
          </span>
        )}
      </nav>
    </div>
  );
}
