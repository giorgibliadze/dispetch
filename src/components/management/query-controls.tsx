"use client";
import { ManagementSearchInput } from "./search-input";
import { useManagementSearch } from "./use-management-search";
import { ManagedSelect } from "../ui/managed-select";
import { translator, type Locale } from "@/lib/platform-i18n";
import type { Params } from "./table-tools";
import { FilterChips } from "./filter-chips";
export function QueryControls({
  params,
  language,
  base,
  selects = [],
  sorts = ["newest", "oldest", "name"],
  dates,
}: {
  params: Params;
  language: Locale;
  base: string;
  /** A from/to date-range filter: the two query keys and an optional label key. */
  dates?: { from: string; to: string; label?: string };
  selects?: {
    name: string;
    label?: string;
    options: { value: string; label: string }[];
  }[];
  sorts?: string[];
}) {
  const t = translator(language),
    search = useManagementSearch(base, params),
    { pending } = search;
  const submit = search.submit;
  return (
    <>
      <form
        className="mg-compact-toolbar"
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
          label={t("q")}
          fieldClass="mg-toolbar-search"
        />
        {selects.map((s) => (
          <label key={s.name}>
            <span className="sr-only">{t(s.label ?? s.name)}</span>
            <ManagedSelect
              name={s.name}
              aria-label={t(s.label ?? s.name)}
              defaultValue={params[s.name] ?? ""}
              disabled={pending}
              onChange={(e) => {
                if (e.currentTarget.form) submit(e.currentTarget.form);
              }}
            >
              <option value="">
                {t(s.label ?? s.name)} · {t("all")}
              </option>
              {s.options.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </ManagedSelect>
          </label>
        ))}
        {dates && (
          <fieldset className="mg-date-range">
            <legend className="sr-only">{t(dates.label ?? "dateRange")}</legend>
            {([dates.from, dates.to] as const).map((name, index) => (
              <label key={name}>
                <span>{t(index ? "dateTo" : "dateFrom")}</span>
                <input
                  type="date"
                  name={name}
                  defaultValue={params[name] ?? ""}
                  max={index ? undefined : params[dates.to]}
                  min={index ? params[dates.from] : undefined}
                  disabled={pending}
                  aria-label={`${t(dates.label ?? "dateRange")} · ${t(index ? "dateTo" : "dateFrom")}`}
                  onChange={(e) => {
                    if (e.currentTarget.form) submit(e.currentTarget.form);
                  }}
                />
              </label>
            ))}
          </fieldset>
        )}
        {sorts.length > 0 && (
          <label>
            <span className="sr-only">{t("sort")}</span>
            <ManagedSelect
              name="sort"
              aria-label={t("sort")}
              defaultValue={
                sorts.includes(params.sort ?? "") ? params.sort : sorts[0]
              }
              disabled={pending}
              onChange={(e) => {
                if (e.currentTarget.form) submit(e.currentTarget.form);
              }}
            >
              {sorts.map((k) => (
                <option key={k} value={k}>
                  {t(k)}
                </option>
              ))}
            </ManagedSelect>
          </label>
        )}
      </form>
      <FilterChips
        params={params}
        language={language}
        base={base}
        exclude={selects.map((s) => s.name)}
      />
    </>
  );
}
