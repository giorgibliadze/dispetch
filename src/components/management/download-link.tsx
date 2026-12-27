"use client";
import { useState } from "react";
import { FileSpreadsheet } from "lucide-react";
import { translator, type Locale } from "@/lib/platform-i18n";

/** Downloads an authenticated export and reports failures in place. */
export function DownloadLink({
  href,
  label,
  language,
}: {
  href: string;
  label: string;
  language: Locale;
}) {
  const t = translator(language),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  async function download() {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch(href);
      if (!response.ok)
        throw new Error((await response.json().catch(() => ({}))).error);
      const name =
        /filename="([^"]+)"/.exec(
          response.headers.get("Content-Disposition") ?? "",
        )?.[1] ?? "export.xlsx";
      const url = URL.createObjectURL(await response.blob()),
        a = document.createElement("a");
      a.href = url;
      a.download = name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : "error");
    } finally {
      setBusy(false);
    }
  }
  return (
    <span className="mg-download">
      <button
        type="button"
        className="ghost"
        disabled={busy}
        aria-busy={busy}
        onClick={() => void download()}
      >
        <FileSpreadsheet size={16} aria-hidden /> {busy ? t("loading") : label}
      </button>
      {error && (
        <span role="alert" className="form-error">
          {t(error)}
        </span>
      )}
    </span>
  );
}
