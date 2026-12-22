import Link from "next/link";
import { Fragment } from "react";
import { translator, type Locale } from "@/lib/platform-i18n";
import { bookingPages, bookingRange } from "@/lib/booking-pagination";
import type { Params } from "./table-tools";
export function BookingPagination({
  page,
  pages,
  total,
  params,
  language,
}: {
  page: number;
  pages: number;
  total: number;
  params: Params;
  language: Locale;
}) {
  const t = translator(language),
    range = bookingRange(page, total),
    numbers = bookingPages(page, pages),
    href = (next: number) => {
      const query = new URLSearchParams();
      for (const [k, v] of Object.entries(params)) if (v) query.set(k, v);
      query.set("page", String(next));
      return "/management/bookings?" + query.toString();
    };
  return (
    <div className="booking-pagination">
      <p role="status">
        {range.from.toLocaleString(language)}–
        {range.to.toLocaleString(language)} {t("recordsOf")}{" "}
        {total.toLocaleString(language)}
      </p>
      <nav aria-label={t("bookingPages")}>
        {page > 1 ? (
          <Link className="ghost" href={href(page - 1)} prefetch={false}>
            {t("previous")}
          </Link>
        ) : (
          <span className="ghost" aria-disabled="true">
            {t("previous")}
          </span>
        )}
        {numbers.map((n, i) => (
          <Fragment key={n}>
            {i > 0 && n > numbers[i - 1] + 1 && (
              <span aria-hidden="true">…</span>
            )}
            <Link
              className="ghost"
              href={href(n)}
              aria-label={`${t("page")} ${n}`}
              aria-current={n === page ? "page" : undefined}
              prefetch={false}
            >
              {n}
            </Link>
          </Fragment>
        ))}
        {page < pages ? (
          <Link className="ghost" href={href(page + 1)} prefetch={false}>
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
