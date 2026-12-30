"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Download } from "lucide-react";
import { translator, type Locale } from "@/lib/platform-i18n";
import { downloadInvoice } from "@/lib/invoice-download";
/** Invoice download inside the booking's invoice panel; the outcome stays visible in the panel. */
export function InvoiceDownload({
  id,
  language,
}: {
  id: string;
  language: Locale;
}) {
  const t = translator(language),
    router = useRouter(),
    [busy, setBusy] = useState(false),
    [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);
  return (
    <div className="invoice-download">
      <button
        type="button"
        className="primary"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setResult(null);
          const error = await downloadInvoice(id);
          setBusy(false);
          setResult({ ok: !error, text: t(error ?? "invoiceDownloaded") });
          if (!error) router.refresh();
        }}
      >
        <Download size={16} /> {t("downloadInvoicePdf")}
      </button>
      {result && (
        <p
          className={result.ok ? "invoice-message" : "invoice-message error"}
          role={result.ok ? "status" : "alert"}
        >
          {result.text}
        </p>
      )}
    </div>
  );
}
