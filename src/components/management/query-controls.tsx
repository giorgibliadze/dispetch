"use client";
import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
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
}: {
  params: Params;
  language: Locale;
  base: string;
  dates?: boolean;
  selects?: {
    name: string;
    label?: string;
    options: { value: string; label: string }[];
  }[];
  sorts?: string[];
}) {
  const t = translator(language),
    router = useRouter(),
    [pending, start] = useTransition();
  function submit(form: HTMLFormElement) {
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries(params))
      if (v && k !== "page" && !k.endsWith("Page")) q.set(k, v);
    for (const [k, v] of new FormData(form))
      if (String(v).trim()) q.set(k, String(v).trim());
      else q.delete(k);
    start(() => router.push(base + (q.size ? "?" + q : "")));
  }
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
        <label className="mg-toolbar-search">
          <span className="sr-only">{t("q")}</span>
          <input
            name="q"
            type="search"
            maxLength={160}
            defaultValue={params.q ?? ""}
            placeholder={t("q")}
            aria-label={t("q")}
          />
          <button
            type="submit"
            className="ghost"
            disabled={pending}
            title={t("q")}
            aria-label={t("q")}
          >
            <Search size={16} />
          </button>
        </label>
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
