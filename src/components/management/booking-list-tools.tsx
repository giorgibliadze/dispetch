"use client";
import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { ManagedSelect } from "../ui/managed-select";
import { translator, type Locale } from "@/lib/platform-i18n";
import type { Params } from "./table-tools";
export const bookingSorts = [
  "newest",
  "oldest",
  "priceAsc",
  "priceDesc",
] as const;
export function BookingSearch({
  params,
  language,
}: {
  params: Params;
  language: Locale;
}) {
  const t = translator(language),
    router = useRouter(),
    [pending, start] = useTransition();
  function submit(form: HTMLFormElement) {
    const values = new FormData(form),
      query = new URLSearchParams();
    for (const [k, v] of Object.entries(params))
      if (v && k !== "page") query.set(k, v);
    const q = String(values.get("q") ?? "").trim();
    if (q) query.set("q", q);
    else query.delete("q");
    query.set("sort", String(values.get("sort") ?? "newest"));
    start(() => router.push("/management/bookings?" + query.toString()));
  }
  return (
    <form
      className="booking-search"
      aria-busy={pending}
      onSubmit={(e) => {
        e.preventDefault();
        submit(e.currentTarget);
      }}
    >
      <label className="booking-search-field">
        <span className="sr-only">{t("bookingSearch")}</span>
        <input
          name="q"
          type="search"
          maxLength={160}
          defaultValue={params.q ?? ""}
          placeholder={t("bookingSearch")}
          aria-label={t("bookingSearch")}
        />
        <button
          className="ghost"
          type="submit"
          title={t("q")}
          aria-label={t("q")}
          disabled={pending}
        >
          <Search size={16} />
        </button>
      </label>
      <label className="booking-sort">
        <span className="sr-only">{t("sort")}</span>
        <ManagedSelect
          name="sort"
          aria-label={t("sort")}
          defaultValue={
            bookingSorts.includes(params.sort as (typeof bookingSorts)[number])
              ? params.sort
              : "newest"
          }
          disabled={pending}
          onChange={(e) => {
            if (e.currentTarget.form) submit(e.currentTarget.form);
          }}
        >
          {bookingSorts.map((v) => (
            <option key={v} value={v}>
              {t(v)}
            </option>
          ))}
        </ManagedSelect>
      </label>
    </form>
  );
}
