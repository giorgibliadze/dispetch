"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import { Pencil, Download, Trash2, Eye } from "lucide-react";
import { translator, type Locale } from "@/lib/platform-i18n";
import { useRouter } from "next/navigation";
import { notifyDataChanged } from "@/lib/data-sync";
export function BookingActions({
  id,
  version,
  completed,
  owner,
  language,
}: {
  id: string;
  version?: number;
  completed: boolean;
  owner: boolean;
  language: Locale;
}) {
  const t = translator(language),
    dialog = useRef<HTMLDialogElement>(null),
    router = useRouter(),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState("");
  async function download() {
    if (busy) return;
    setBusy(true);
    try {
      const r = await fetch(`/api/management/bookings/${id}/invoice`);
      if (!r.ok) throw new Error((await r.json()).error);
      const url = URL.createObjectURL(await r.blob()),
        a = document.createElement("a");
      a.href = url;
      a.download = `invoice-${id}.pdf`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "error");
    } finally {
      setBusy(false);
    }
  }
  async function archive() {
    if (busy) return;
    setBusy(true);
    try {
      const r = await fetch(`/api/management/bookings/${id}/archive`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ version, archived: true, confirmed: true }),
      });
      if (!r.ok) throw new Error((await r.json()).error);
      dialog.current?.close();
      notifyDataChanged();
      router.refresh();
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "error");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="modal-actions">
      <Link className="ghost" href={`/management/bookings/${id}`} aria-label={t("view")} title={t("view")}><Eye size={16}/></Link>
      <Link
        className="ghost"
        href={`/management/bookings/${id}`}
        aria-label={t("edit")}
        title={t("edit")}
      >
        <Pencil size={16} />
      </Link>
      {completed && (
        <button
          type="button"
          className="ghost"
          disabled={busy}
          onClick={() => void download()}
          aria-label={t("invoice")}
          title={t("invoice")}
        >
          <Download size={16} />
        </button>
      )}
      {owner && version !== undefined && (
        <>
          <button
            className="ghost"
            type="button"
            onClick={() => dialog.current?.showModal()}
            aria-label={t("archive")}
            title={t("archive")}
          >
            <Trash2 size={16} />
          </button>
          <dialog ref={dialog} className="platform-dialog">
            <h2>{t("confirm")}</h2>
            <p>{t("confirmText")}</p>
            <div className="form-actions">
              <button className="ghost" onClick={() => dialog.current?.close()}>
                {t("cancel")}
              </button>
              <button
                className="primary"
                disabled={busy}
                onClick={() => void archive()}
              >
                {t("confirm")}
              </button>
            </div>
          </dialog>
        </>
      )}
      <p role="status">{message && t(message)}</p>
    </div>
  );
}
