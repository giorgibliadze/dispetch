"use client";
import { useState } from "react";
import { translator, type Locale } from "@/lib/platform-i18n";
export function Exports({
  language,
  dataset,
  params = {},
}: {
  language: Locale;
  dataset: "customers" | "bookings" | "drivers" | "finance";
  params?: Record<string, string | undefined>;
}) {
  const t = translator(language),
    label =
      dataset === "bookings"
        ? t("exportAllBookings")
        : dataset === "finance" && params.report === "completed"
          ? t("exportPeriod")
          : t("exportAll"),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState("");
  async function download(format: string, sensitive = false) {
    if (busy) return;
    if (sensitive && !window.confirm(t("confirmSensitiveExport"))) return;
    setBusy(true);
    setMessage("");
    const query = new URLSearchParams({ dataset, format });
    for (const [key, value] of Object.entries(
      dataset === "finance" && params.report === "completed" ? params : {},
    ))
      if (value && !["page", "dataset", "format"].includes(key))
        query.set(key, value);
    try {
      const r = await fetch(
        "/api/management/exports?" + query,
        sensitive
          ? {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ confirmed: true }),
            }
          : {},
      );
      if (!r.ok) throw new Error((await r.json()).error);
      const url = URL.createObjectURL(await r.blob()),
        a = document.createElement("a");
      a.href = url;
      a.download = `${dataset === "bookings" ? "all-bookings" : dataset}.${format}`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "error");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div
      className={
        dataset === "bookings"
          ? "modal-actions booking-export-actions"
          : "modal-actions"
      }
      role={dataset === "bookings" ? "group" : undefined}
      aria-label={label}
    >
      {<span className="booking-export-label">{label}</span>}
      <button
        className="ghost"
        aria-label={label + " CSV"}
        title={label + " CSV"}
        disabled={busy}
        onClick={() => void download("csv")}
      >
        CSV
      </button>
      <button
        className="ghost"
        aria-label={label + " XLSX"}
        title={label + " XLSX"}
        disabled={busy}
        onClick={() => void download("xlsx")}
      >
        XLSX
      </button>
      {dataset === "customers" && (
        <button
          className="ghost"
          disabled={busy}
          onClick={() => void download("xlsx", true)}
        >
          {t("sensitiveExport")}
        </button>
      )}
      <p role="status">{message && t(message)}</p>
    </div>
  );
}
