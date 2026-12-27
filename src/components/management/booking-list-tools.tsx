"use client";
import { ManagementSearchInput } from "./search-input";
import { useManagementSearch } from "./use-management-search";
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
    search = useManagementSearch("/management/bookings", params),
    { pending } = search;
  const submit = search.submit;
  return (
    <form
      className="booking-search"
      aria-busy={pending}
      onSubmit={(e) => {
        e.preventDefault();
        submit(e.currentTarget);
      }}
    >
      <ManagementSearchInput
        value={search.value}
        onChange={search.change}
        onClear={search.clear}
        pending={pending}
        language={language}
        label={t("bookingSearch")}
        fieldClass="booking-search-field"
      />
      <fieldset className="mg-date-range booking-date-range">
        <legend className="sr-only">{t("createdAt")}</legend>
        {(["createdFrom", "createdTo"] as const).map((name, index) => (
          <label key={name}>
            <span>{t(index ? "dateTo" : "dateFrom")}</span>
            <input
              type="date"
              name={name}
              defaultValue={params[name] ?? ""}
              min={index ? params.createdFrom : undefined}
              max={index ? undefined : params.createdTo}
              disabled={pending}
              aria-label={`${t("createdAt")} · ${t(index ? "dateTo" : "dateFrom")}`}
              onChange={(e) => {
                if (e.currentTarget.form) submit(e.currentTarget.form);
              }}
            />
          </label>
        ))}
      </fieldset>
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
