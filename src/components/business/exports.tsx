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
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState("");
  async function download(format: string, sensitive = false) {
    if (busy) return;
    if (sensitive && !window.confirm(t("confirmSensitiveExport"))) return;
    setBusy(true);
    setMessage("");
    const query = new URLSearchParams({ dataset, format });
    for (const [key, value] of Object.entries(
      dataset === "bookings" ? {} : params,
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
      aria-label={t(dataset === "bookings" ? "exportAllBookings" : "exports")}
    >
      {dataset === "bookings" && (
        <span className="booking-export-label">{t("exportAllBookings")}</span>
      )}
      <button
        className="ghost"
        aria-label={
          dataset === "bookings" ? t("exportAllBookings") + " CSV" : undefined
        }
        title={
          dataset === "bookings" ? t("exportAllBookings") + " CSV" : undefined
        }
        disabled={busy}
        onClick={() => void download("csv")}
      >
        {dataset === "bookings" ? "CSV" : t("exports") + " CSV"}
      </button>
      <button
        className="ghost"
        aria-label={
          dataset === "bookings" ? t("exportAllBookings") + " XLSX" : undefined
        }
        title={
          dataset === "bookings" ? t("exportAllBookings") + " XLSX" : undefined
        }
        disabled={busy}
        onClick={() => void download("xlsx")}
      >
        {dataset === "bookings" ? "XLSX" : t("exports") + " XLSX"}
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
