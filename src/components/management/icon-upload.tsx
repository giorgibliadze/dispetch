"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ImageUp, Trash2 } from "lucide-react";
import { notifyDataChanged } from "@/lib/data-sync";
import { translator, type Locale } from "@/lib/platform-i18n";
import { CategoryIcon, type CategoryIconSource } from "../ui/category-icon";

const TYPES = ["image/svg+xml", "image/png", "image/webp"];
const MAX_BYTES = 512 * 1024;

/** Upload, preview, replace and remove a vehicle-category icon. */
export function IconUpload({
  endpoint,
  language,
  current,
}: {
  endpoint: string;
  language: Locale;
  current: CategoryIconSource;
}) {
  const t = translator(language),
    router = useRouter(),
    input = useRef<HTMLInputElement>(null),
    [file, setFile] = useState<File | null>(null),
    [preview, setPreview] = useState(""),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState<{ text: string; error: boolean } | null>(
      null,
    );
  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview);
    },
    [preview],
  );
  function choose(next: File | null) {
    setMessage(null);
    if (preview) URL.revokeObjectURL(preview);
    setPreview("");
    setFile(null);
    if (!next) return;
    if (!TYPES.includes(next.type)) {
      setMessage({ text: t("INVALID_ICON_TYPE"), error: true });
      if (input.current) input.current.value = "";
      return;
    }
    if (next.size > MAX_BYTES) {
      setMessage({ text: t("INVALID_ICON_SIZE"), error: true });
      if (input.current) input.current.value = "";
      return;
    }
    setFile(next);
    setPreview(URL.createObjectURL(next));
  }
  async function send(method: "POST" | "DELETE") {
    if (busy) return;
    if (method === "DELETE" && !window.confirm(t("confirmIconRemoval"))) return;
    setBusy(true);
    setMessage(null);
    try {
      let body: FormData | undefined;
      if (method === "POST") {
        if (!file) return;
        body = new FormData();
        body.set("icon", file);
      }
      const response = await fetch(endpoint, { method, body });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "error");
      choose(null);
      if (input.current) input.current.value = "";
      setMessage({
        text:
          method === "DELETE"
            ? t("iconRemoved")
            : result.monochrome
              ? t("iconSavedMonochrome")
              : t("iconSavedOriginal"),
        error: false,
      });
      notifyDataChanged();
      router.refresh();
    } catch (error) {
      setMessage({
        text: t(error instanceof Error ? error.message : "error"),
        error: true,
      });
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="icon-upload">
      <h3>{t("categoryIcon")}</h3>
      <div className="icon-upload-row">
        <figure>
          <CategoryIcon category={current} size="lg" />
          <figcaption>{t("currentIcon")}</figcaption>
        </figure>
        {preview && (
          <figure>
            <span className="category-icon category-icon-lg">
              {/* eslint-disable-next-line @next/next/no-img-element -- local preview of the chosen file */}
              <img src={preview} alt="" />
            </span>
            <figcaption>{t("preview")}</figcaption>
          </figure>
        )}
      </div>
      <label className="upload-label">
        {t(current.iconImageId ? "replaceIcon" : "uploadIcon")}
        <input
          ref={input}
          type="file"
          accept=".svg,.png,.webp,image/svg+xml,image/png,image/webp"
          onChange={(e) => choose(e.target.files?.[0] ?? null)}
        />
        <small>{t("iconRules")}</small>
      </label>
      <div className="modal-actions">
        {current.iconImageId && (
          <button
            type="button"
            className="ghost"
            disabled={busy}
            onClick={() => void send("DELETE")}
          >
            <Trash2 size={16} aria-hidden /> {t("removeIcon")}
          </button>
        )}
        <button
          type="button"
          className="primary"
          disabled={busy || !file}
          onClick={() => void send("POST")}
        >
          <ImageUp size={16} aria-hidden />{" "}
          {busy
            ? t("loading")
            : t(current.iconImageId ? "replaceIcon" : "uploadIcon")}
        </button>
      </div>
      {message && (
        <p
          role={message.error ? "alert" : "status"}
          className={message.error ? "form-error" : "form-success"}
        >
          {message.text}
        </p>
      )}
    </div>
  );
}
