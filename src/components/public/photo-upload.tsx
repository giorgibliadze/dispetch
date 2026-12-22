"use client";
import { notifyDataChanged } from "@/lib/data-sync";
import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { translator, type Locale } from "@/lib/platform-i18n";
export function PhotoUpload({
  endpoint,
  language,
  kind,
}: {
  endpoint: string;
  language: Locale;
  kind?: "PROFILE" | "TRANSPORTER";
}) {
  const router = useRouter(),
    form = useRef<HTMLFormElement>(null),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState(""),
    t = translator(language);
  return (
    <form
      ref={form}
      className="platform-form"
      onSubmit={async (event) => {
        event.preventDefault();
        if (busy || !form.current) return;
        const values = new FormData(form.current),
          file = values.get("image");
        if (
          !(file instanceof File) ||
          file.size > 5 * 1024 * 1024 ||
          !["image/jpeg", "image/png", "image/webp"].includes(file.type)
        ) {
          setMessage("imageError");
          return;
        }
        setBusy(true);
        setMessage("");
        if (kind) values.set("kind", kind);
        try {
          const response = await fetch(endpoint, {
            method: "POST",
            body: values,
          });
          if (!response.ok) throw new Error();
          setMessage("success");
          notifyDataChanged();
          form.current?.reset();
          router.refresh();
        } catch {
          setMessage("imageError");
        } finally {
          setBusy(false);
        }
      }}
    >
      <label className="upload-label">
        {t(kind || "photos")}
        <input
          name="image"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          required
        />
        <small>{t("imageRules")}</small>
      </label>
      <div className="modal-actions">
        <button className="primary" disabled={busy}>
          {busy ? t("loading") : t("upload")}
        </button>
      </div>
      {message && (
        <p role={message === "success" ? "status" : "alert"}>{t(message)}</p>
      )}
    </form>
  );
}
