"use client";
import { useRef, useState } from "react";
import { ArrowRight, CheckCircle2, LoaderCircle } from "lucide-react";
import { notifyDataChanged } from "@/lib/data-sync";
import styles from "./company-pages.module.css";
import { contactNames, type ContactText } from "./contact-form-text";

const names = contactNames;
type Name = (typeof names)[number];

/** Texts arrive translated from the server, so the dictionaries stay out of the browser bundle. */
export function ContactFormClient({ text }: { text: ContactText }) {
  const t = (key: keyof ContactText) => text[key],
    p = t,
    pending = useRef(false),
    alert = useRef<HTMLParagraphElement>(null),
    [busy, setBusy] = useState(false),
    [status, setStatus] = useState<"" | "success" | "error">(""),
    [errors, setErrors] = useState<Partial<Record<Name, string>>>({}),
    [message, setMessage] = useState("");
  const placeholders = {
    fullName: p("namePlaceholder"),
    phone: p("phonePlaceholder"),
    email: p("emailPlaceholder"),
    subject: p("subjectPlaceholder"),
    message: p("messagePlaceholder"),
  };
  return (
    <form
      className={`platform-form form-grid ${styles.contactForm}`}
      noValidate
      aria-busy={busy}
      onSubmit={async (event) => {
        event.preventDefault();
        if (pending.current) return;
        // Lock before the first await so a double submit cannot slip past the guard.
        pending.current = true;
        const form = event.currentTarget,
          data = new FormData(form);
        let parsed;
        try {
          // The schema (and zod) loads on the first submit, not with the page.
          const { contactInput } = await import("@/schemas/public-platform");
          parsed = contactInput.safeParse(
            Object.fromEntries(names.map((name) => [name, data.get(name)])),
          );
        } catch {
          pending.current = false;
          setStatus("error");
          setMessage(t("error"));
          return;
        }
        setStatus("");
        if (!parsed.success) {
          pending.current = false;
          const next: Partial<Record<Name, string>> = {};
          for (const issue of parsed.error.issues) {
            const name = issue.path[0] as Name;
            if (names.includes(name))
              next[name] = p(
                name === "email"
                  ? "emailError"
                  : name === "phone"
                    ? "phoneError"
                    : "fieldError",
              );
          }
          setErrors(next);
          setMessage(p("validation"));
          setStatus("error");
          requestAnimationFrame(() =>
            (
              form.elements.namedItem(
                names.find((name) => next[name])!,
              ) as HTMLElement | null
            )?.focus(),
          );
          return;
        }
        setBusy(true);
        setErrors({});
        setMessage("");
        try {
          // The existing API still validates and commits ContactMessage in PostgreSQL.
          const response = await fetch("/api/public/contact", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(parsed.data),
          });
          const result = await response.json();
          if (!response.ok || result.message !== "CONTACT_RECEIVED")
            throw new Error("CONTACT_FAILED");
          setStatus("success");
          setMessage(t("contactSuccess"));
          notifyDataChanged();
        } catch {
          setStatus("error");
          setMessage(t("error"));
          requestAnimationFrame(() => alert.current?.focus());
        } finally {
          pending.current = false;
          setBusy(false);
        }
      }}
    >
      {names.map((name) => (
        <div
          className={`field ${name === "message" || name === "subject" || name === "email" ? "full" : ""} ${styles.formField}`}
          key={name}
        >
          <label htmlFor={`contact-${name}`}>
            {t(name)} <span aria-hidden="true">*</span>
          </label>
          {name === "message" ? (
            <textarea
              id={`contact-${name}`}
              name={name}
              rows={5}
              maxLength={4000}
              required
              placeholder={placeholders[name]}
              aria-invalid={!!errors[name]}
              aria-describedby={
                errors[name] ? `contact-${name}-error` : undefined
              }
            />
          ) : (
            <input
              id={`contact-${name}`}
              name={name}
              type={
                name === "email" ? "email" : name === "phone" ? "tel" : "text"
              }
              autoComplete={
                name === "fullName"
                  ? "name"
                  : name === "phone"
                    ? "tel"
                    : name === "email"
                      ? "email"
                      : "off"
              }
              maxLength={name === "phone" ? 30 : name === "email" ? 254 : 160}
              required
              placeholder={placeholders[name]}
              aria-invalid={!!errors[name]}
              aria-describedby={
                errors[name] ? `contact-${name}-error` : undefined
              }
            />
          )}
          {errors[name] && (
            <small id={`contact-${name}-error`} className="form-error">
              {errors[name]}
            </small>
          )}
        </div>
      ))}
      <p className={`full ${styles.formNote}`}>{p("formNote")}</p>
      <div className={`full ${styles.formActions}`}>
        <button type="submit" className="primary" disabled={busy}>
          {busy ? (
            <LoaderCircle
              size={17}
              className={styles.loadingIcon}
              aria-hidden
            />
          ) : (
            <ArrowRight size={17} aria-hidden />
          )}
          {p(busy ? "sending" : "sendMessage")}
        </button>
        {message && (
          <p
            ref={alert}
            tabIndex={-1}
            role={status === "error" ? "alert" : "status"}
            className={status === "error" ? "form-error" : "form-success"}
          >
            {status === "success" && <CheckCircle2 size={18} aria-hidden />}
            {message}
          </p>
        )}
      </div>
    </form>
  );
}
