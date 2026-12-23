"use client";
import { useState, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, Pencil, Download, Trash2 } from "lucide-react";
import { translator, type Locale } from "@/lib/platform-i18n";
import { notifyDataChanged } from "@/lib/data-sync";
export function RecordActions({
  kind,
  id,
  version,
  completed = false,
  owner,
  canEdit,
  viewHref,
  editHref,
  language,
  closeHref,
  navigation = true,
  archived = false,
}: {
  kind: "bookings" | "drivers";
  id: string;
  version?: number;
  completed?: boolean;
  owner: boolean;
  canEdit: boolean;
  viewHref: string;
  editHref: string;
  language: Locale;
  closeHref?: string;
  navigation?: boolean;
  archived?: boolean;
}) {
  const t = translator(language),
    router = useRouter(),
    dialog = useRef<HTMLDialogElement>(null),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState("");
  async function download() {
    setBusy(true);
    setMessage("");
    try {
      const r = await fetch(`/api/management/bookings/${id}/invoice`);
      if (!r.ok) throw Error((await r.json()).error);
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
    setBusy(true);
    setMessage("");
    try {
      const r = await fetch(`/api/management/${kind}/${id}/archive`, {
        method: kind === "bookings" ? "POST" : "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(kind === "bookings" ? { version } : {}),
          archived: !archived,
          confirmed: true,
        }),
      });
      if (!r.ok) throw Error((await r.json()).error);
      dialog.current?.close();
      notifyDataChanged();
      if (closeHref) router.replace(closeHref, { scroll: false });
      router.refresh();
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "error");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="record-actions">
      {navigation && (
        <>
          <Link
            className="ghost"
            href={viewHref}
            scroll={false}
            prefetch={false}
            title={t("view")}
            aria-label={t("view")}
          >
            <Eye size={16} />
          </Link>
          {canEdit && (
            <Link
              className="ghost"
              href={editHref}
              scroll={false}
              prefetch={false}
              title={t("edit")}
              aria-label={t("edit")}
            >
              <Pencil size={16} />
            </Link>
          )}
        </>
      )}
      {completed && kind === "bookings" && (
        <button
          className="ghost"
          type="button"
          disabled={busy}
          onClick={() => void download()}
          title={t("invoice")}
          aria-label={t("invoice")}
        >
          <Download size={16} />
        </button>
      )}
      {owner && (
        <>
          <button
            type="button"
            className="ghost"
            disabled={busy}
            title={t(archived ? "restore" : "archive")}
            aria-label={t(archived ? "restore" : "archive")}
            onClick={() => dialog.current?.showModal()}
          >
            <Trash2 size={16} />
          </button>
          <dialog className="platform-dialog record-confirmation" ref={dialog}>
            <h2>{t("confirm")}</h2>
            <p>{t("confirmText")}</p>
            <div className="form-actions">
              <button
                type="button"
                className="ghost"
                disabled={busy}
                onClick={() => dialog.current?.close()}
              >
                {t("cancel")}
              </button>
              <button
                type="button"
                className="primary"
                disabled={busy}
                onClick={() => void archive()}
              >
                {t("confirm")}
              </button>
            </div>
            {message && <p role="alert">{t(message)}</p>}
          </dialog>
        </>
      )}
      {message && (
        <span className="record-action-error" role="alert">
          {t(message)}
        </span>
      )}
    </div>
  );
}
