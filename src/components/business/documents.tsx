"use client";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { translator, type Locale } from "@/lib/platform-i18n";
import { ManagedSelect } from "@/components/ui/managed-select";
import { ApiForm } from "../platform/api-form";
import { DATA_CHANGED, DATA_CHANNEL, notifyDataChanged } from "@/lib/data-sync";
type Doc = { id: string; kind: string; status: string; reviewNote: string };
const kinds = [
  "IDENTITY_FRONT",
  "IDENTITY_BACK",
  "LICENSE_FRONT",
  "LICENSE_BACK",
  "INSURANCE_FRONT",
  "INSURANCE_BACK",
  "TRANSPORTER",
];
export function Documents({
  scope,
  targetId,
  language,
  canUpload = true,
  canReview = false,
}: {
  scope: "DRIVER" | "DISPATCHER" | "CUSTOMER";
  targetId: string;
  language: Locale;
  canUpload?: boolean;
  canReview?: boolean;
}) {
  const t = translator(language),
    [docs, setDocs] = useState<Doc[]>([]),
    [error, setError] = useState(""),
    [progress, setProgress] = useState<number | null>(null),
    [preview, setPreview] = useState(""),
    input = useRef<HTMLInputElement>(null),
    request = useRef<XMLHttpRequest | null>(null);
  const endpoint = `/api/private-documents?scope=${scope}&targetId=${encodeURIComponent(targetId)}`;
  useEffect(() => {
    let controller: AbortController | undefined;
    const refresh = () => {
      controller?.abort();
      const pending = new AbortController();
      controller = pending;
      fetch(endpoint, { cache: "no-store", signal: pending.signal })
        .then(async (response) => {
          const data = await response.json();
          if (!response.ok) throw new Error(data.error);
          if (!pending.signal.aborted) setDocs(data);
        })
        .catch((error) => {
          if (error.name !== "AbortError") setError(error.message);
        });
    };
    refresh();
    const channel =
      typeof BroadcastChannel !== "undefined"
        ? new BroadcastChannel(DATA_CHANNEL)
        : null;
    if (channel)
      channel.onmessage = (event) => {
        if (event.data === DATA_CHANGED) refresh();
      };
    window.addEventListener(DATA_CHANGED, refresh);
    window.addEventListener("focus", refresh);
    return () => {
      controller?.abort();
      channel?.close();
      window.removeEventListener(DATA_CHANGED, refresh);
      window.removeEventListener("focus", refresh);
      request.current?.abort();
    };
  }, [endpoint]);
  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview);
    },
    [preview],
  );
  function upload(form: HTMLFormElement) {
    if (request.current) return;
    const body = new FormData(form),
      xhr = new XMLHttpRequest();
    body.set("scope", scope);
    body.set("targetId", targetId);
    request.current = xhr;
    setError("");
    setProgress(0);
    xhr.open("POST", "/api/private-documents");
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable)
        setProgress(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onload = () => {
      try {
        const result = JSON.parse(xhr.responseText);
        if (xhr.status < 200 || xhr.status >= 300)
          throw new Error(result.error || "SERVER_ERROR");
        setDocs((previous) => [
          result.document,
          ...previous.filter((d) => d.kind !== result.document.kind),
        ]);
        form.reset();
        setPreview("");
        notifyDataChanged();
      } catch (e) {
        setError(e instanceof Error ? e.message : "SERVER_ERROR");
      }
    };
    xhr.onerror = () => setError("SERVER_ERROR");
    xhr.onloadend = () => {
      request.current = null;
      setProgress(null);
    };
    xhr.send(body);
  }
  return (
    <section aria-label={t("documents")}>
      <p className="platform-note">{t("privacyNotice")}</p>
      {canUpload && (
        <form
          className="platform-form"
          onSubmit={(e) => {
            e.preventDefault();
            upload(e.currentTarget);
          }}
        >
          <label>
            {t("type")}
            <ManagedSelect name="kind" disabled={progress !== null}>
              {(scope === "DRIVER" ? kinds : kinds.slice(0, 2)).map((k) => (
                <option key={k} value={k}>
                  {t(k)}
                </option>
              ))}
            </ManagedSelect>
          </label>
          <label>
            {t("documents")}
            <input
              ref={input}
              name="file"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              required
              disabled={progress !== null}
              onChange={(e) => {
                const file = e.target.files?.[0];
                setError("");
                if (file && file.size > 5 * 1024 * 1024) {
                  setError("INVALID_IMAGE_SIZE");
                  e.target.value = "";
                  setPreview("");
                  return;
                }
                setPreview(file ? URL.createObjectURL(file) : "");
              }}
            />
          </label>
          {preview && (
            <Image
              unoptimized
              src={preview}
              alt={t("preview")}
              width={160}
              height={110}
              style={{ objectFit: "contain" }}
            />
          )}
          {progress !== null && (
            <progress value={progress} max={100} aria-label={t("upload")} />
          )}
          <button className="primary" disabled={progress !== null}>
            {t("upload")}
          </button>
        </form>
      )}
      {error && <p role="alert">{t(error)}</p>}
      {docs.map((doc) => (
        <div key={doc.id} className="platform-detail-grid">
          <p>
            {t(doc.kind)} · {t(doc.status)}
          </p>
          <a
            className="ghost"
            href={`/api/private-documents/${doc.id}`}
            target="_blank"
            rel="noreferrer"
          >
            {t("preview")}
          </a>
          {doc.reviewNote && <p>{doc.reviewNote}</p>}
          {canReview && (
            <ApiForm
              language={language}
              endpoint={`/api/private-documents/${doc.id}`}
              method="PATCH"
              confirmation
              hidden={{ confirmed: true }}
              fields={[
                {
                  name: "status",
                  value: doc.status === "SUBMITTED" ? "APPROVED" : doc.status,
                  options: ["APPROVED", "REJECTED"].map((value) => ({
                    value,
                    label: t(value),
                  })),
                },
                {
                  name: "reviewNote",
                  type: "textarea",
                  optional: true,
                  value: doc.reviewNote,
                },
              ]}
            />
          )}
        </div>
      ))}
    </section>
  );
}
