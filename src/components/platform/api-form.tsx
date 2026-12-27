"use client";
import { useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { ManagedSelect } from "@/components/ui/managed-select";
import { translator, type Locale } from "@/lib/platform-i18n";
import { notifyDataChanged } from "@/lib/data-sync";
export type Field = {
  name: string;
  type?: string;
  value?: string | number | boolean | string[];
  options?: { value: string; label: string }[];
  optional?: boolean;
  min?: number;
  max?: number;
  label?: string;
};
export function ApiForm({
  endpoint,
  method = "POST",
  fields = [],
  hidden = {},
  label = "save",
  language,
  confirmation = false,
  redirectTo,
}: {
  endpoint: string;
  method?: string;
  fields?: Field[];
  hidden?: Record<string, unknown>;
  label?: string;
  language: Locale;
  confirmation?: boolean;
  redirectTo?: string;
}) {
  const t = translator(language),
    router = useRouter(),
    form = useRef<HTMLFormElement>(null),
    dialog = useRef<HTMLDialogElement>(null),
    inFlight = useRef(false),
    submissionKey = useRef(""),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState(""),
    [failed, setFailed] = useState(false);
  async function send() {
    if (!form.current || inFlight.current) return;
    inFlight.current = true;
    dialog.current?.close();
    setBusy(true);
    setMessage("");
    let navigating = false;
    const data: Record<string, unknown> = { ...hidden };
    if (
      method === "POST" &&
      ["/api/management/bookings", "/api/public/bookings"].includes(endpoint)
    ) {
      submissionKey.current ||= crypto.randomUUID();
      data.idempotencyKey = submissionKey.current;
    }
    const values = new FormData(form.current);
    for (const field of fields) {
      const value = values.get(field.name);
      data[field.name] =
        field.type === "checkbox"
          ? value === "on"
          : field.type === "permissions"
            ? values.getAll(field.name)
            : field.type === "number" && field.name !== "amount"
              ? Number(value)
              : field.name === "driverId" &&
                  value === "" &&
                  endpoint.endsWith("/assignment")
                ? null
                : (value ?? "");
    }
    try {
      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error);
      submissionKey.current = "";
      notifyDataChanged();
      setFailed(false);
      setMessage(
        result.reference
          ? `${t("success")} · ${result.reference}`
          : result.message === "RECOVERY_QUEUED"
            ? t("recoverySent")
            : result.message === "CONTACT_RECEIVED"
              ? t("contactSuccess")
              : t("success"),
      );
      const destination = redirectTo || result.redirect;
      router.refresh();
      if (destination) {
        navigating = true;
        router.push(destination);
      }
    } catch {
      setFailed(true);
      setMessage(t("error"));
    } finally {
      if (!navigating) {
        inFlight.current = false;
        setBusy(false);
      }
    }
  }
  return (
    <form
      className="platform-form form-grid"
      ref={form}
      onSubmit={(event) => {
        event.preventDefault();
        if (confirmation) dialog.current?.showModal();
        else void send();
      }}
    >
      {fields.map((field) => (
        <div
          className={
            field.type === "textarea" || field.type === "permissions"
              ? "field full"
              : "field"
          }
          key={field.name}
        >
          {field.type === "permissions" ? (
            <fieldset>
              <legend>{t(field.label || "permissions")}</legend>
              {field.options?.map((option) => (
                <label className="checkline check-field" key={option.value}>
                  <input
                    type="checkbox"
                    name={field.name}
                    value={option.value}
                    defaultChecked={
                      Array.isArray(field.value) &&
                      field.value.includes(option.value)
                    }
                  />
                  {option.label}
                </label>
              ))}
            </fieldset>
          ) : field.type === "checkbox" ? (
            <label className="checkline check-field">
              <input
                name={field.name}
                type="checkbox"
                defaultChecked={field.value === true}
                required={!field.optional}
              />
              {t(field.label || field.name)}
            </label>
          ) : (
            <>
              <label htmlFor={endpoint + field.name}>
                {t(field.label || field.name)}
                {field.options ? (
                  <ManagedSelect
                    id={endpoint + field.name}
                    name={field.name}
                    defaultValue={String(field.value ?? "")}
                    required={!field.optional}
                  >
                    {field.options.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </ManagedSelect>
                ) : field.type === "textarea" ? (
                  <textarea
                    id={endpoint + field.name}
                    name={field.name}
                    defaultValue={String(field.value ?? "")}
                    maxLength={field.max || 2000}
                    required={!field.optional}
                    rows={3}
                  />
                ) : (
                  <input
                    id={endpoint + field.name}
                    name={field.name}
                    type={field.type || "text"}
                    defaultValue={String(field.value ?? "")}
                    required={!field.optional}
                    min={field.min}
                    max={field.type === "number" ? field.max : undefined}
                    minLength={
                      field.type === "password" &&
                      !endpoint.endsWith("/login") &&
                      field.name !== "currentPassword"
                        ? 12
                        : undefined
                    }
                    maxLength={
                      field.type === "number" ? undefined : field.max || 254
                    }
                    autoComplete={
                      field.type === "password"
                        ? field.name === "currentPassword" ||
                          endpoint.endsWith("/login")
                          ? "current-password"
                          : "new-password"
                        : field.type === "email"
                          ? "email"
                          : undefined
                    }
                    step={field.name === "amount" ? "0.01" : undefined}
                  />
                )}
              </label>
            </>
          )}
        </div>
      ))}
      <div className="modal-actions form-actions full">
        <button
          className={label === "logout" ? "side-btn" : "primary"}
          disabled={busy}
          type="submit"
        >
          {busy ? "…" : t(label)}
        </button>
        {message && (
          <p
            role={failed ? "alert" : "status"}
            className={failed ? "form-error" : "form-success"}
          >
            {message}
          </p>
        )}
      </div>
      {confirmation && (
        <dialog ref={dialog} className="platform-dialog">
          <h2>{t("confirm")}</h2>
          <p>{t("confirmText")}</p>
          <div className="form-actions">
            <button
              className="ghost"
              type="button"
              onClick={() => dialog.current?.close()}
            >
              {t("cancel")}
            </button>
            <button
              className="primary"
              type="button"
              onClick={() => void send()}
            >
              {t("confirm")}
            </button>
          </div>
        </dialog>
      )}
    </form>
  );
}
export function Panel({
  title,
  children,
  headingHidden,
}: {
  title: string;
  children: ReactNode;
  /** Keeps the heading for assistive technology when the page banner already shows it. */
  headingHidden?: boolean;
}) {
  return (
    <section className="suite-card platform-panel">
      <h2 className={headingHidden ? "sr-only" : undefined}>{title}</h2>
      {children}
    </section>
  );
}
