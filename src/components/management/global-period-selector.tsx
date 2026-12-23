"use client";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { ManagedSelect } from "../ui/managed-select";
import { reportingPresets } from "@/lib/analytics-period";
import { translator, type Locale } from "@/lib/platform-i18n";
import type { Params } from "./table-tools";
export function GlobalPeriodSelector({
  params,
  language,
  base,
  from,
  to,
}: {
  params: Params;
  language: Locale;
  base: string;
  from: string;
  to: string;
}) {
  const t = translator(language),
    router = useRouter(),
    [pending, start] = useTransition();
  function navigate(form: HTMLFormElement) {
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries(params))
      if (v && k !== "page" && !k.endsWith("Page")) q.set(k, v);
    for (const [k, v] of new FormData(form))
      if (v) q.set(k, String(v));
      else q.delete(k);
    q.delete("month");
    q.delete("year");
    start(() => router.push(base + "?" + q));
  }
  const preset =
    params.preset ??
    (params.from || params.to || params.year ? "custom" : "currentMonth");
  return (
    <form
      className="mg-period-selector"
      aria-busy={pending}
      onSubmit={(e) => {
        e.preventDefault();
        navigate(e.currentTarget);
      }}
    >
      <label>
        <span className="sr-only">{t("period")}</span>
        <ManagedSelect
          name="preset"
          aria-label={t("period")}
          value={preset}
          disabled={pending}
          onChange={(e) => {
            if (e.currentTarget.form) navigate(e.currentTarget.form);
          }}
        >
          {reportingPresets.map((p) => (
            <option key={p} value={p}>
              {t(p)}
            </option>
          ))}
        </ManagedSelect>
      </label>
      {preset === "custom" && (
        <>
          <label>
            <span className="sr-only">{t("from")}</span>
            <input
              type="date"
              name="from"
              defaultValue={from}
              required
              aria-label={t("from")}
            />
          </label>
          <span>–</span>
          <label>
            <span className="sr-only">{t("to")}</span>
            <input
              type="date"
              name="to"
              defaultValue={to}
              min={from}
              required
              aria-label={t("to")}
            />
          </label>
          <button className="ghost" disabled={pending}>
            {t("apply")}
          </button>
        </>
      )}
    </form>
  );
}
