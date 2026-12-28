import Link from "next/link";
import { ListPagination } from "../management/list-pagination";
import { translator, type Locale } from "@/lib/platform-i18n";

// Lives apart from server-ui so public pages can paginate without importing management client components.
export function Pager({
  page,
  pages,
  params,
  language,
  total,
  pageKey,
}: {
  total?: number;
  language: Locale;
  page: number;
  pages: number;
  params: Record<string, string | undefined>;
  pageKey?: string;
}) {
  if (total !== undefined)
    return (
      <ListPagination
        total={total}
        page={page}
        pages={pages}
        params={params}
        language={language}
        pageKey={pageKey}
      />
    );
  const href = (value: number) => {
    const query = new URLSearchParams();
    for (const [key, item] of Object.entries(params))
      if (item) query.set(key, item);
    query.set("page", String(value));
    return "?" + query.toString();
  };
  return pages > 1 ? (
    <nav
      className="platform-pagination"
      aria-label={translator(language)("bookings")}
    >
      {page > 1 && (
        <Link
          href={href(page - 1)}
          aria-label={translator(language)("previous")}
        >
          ←
        </Link>
      )}
      <span>
        {page} / {pages}
      </span>
      {page < pages && (
        <Link href={href(page + 1)} aria-label={translator(language)("next")}>
          →
        </Link>
      )}
    </nav>
  ) : null;
}
