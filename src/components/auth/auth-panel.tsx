"use client";
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import {
  ArrowLeft,
  ChevronRight,
  Eye,
  EyeOff,
  LogIn,
  Truck,
  UserRound,
} from "lucide-react";
import { authCopy } from "@/lib/auth-copy";
import type { Locale } from "@/lib/platform-i18n";
import "./auth.css";

export type AuthRole = "customer" | "driver";
const routes = {
  customer: {
    forgot: "/account/forgot-password",
    register: "/account/register",
  },
  driver: { forgot: "/driver/forgot-password", register: "/driver/register" },
} as const;

/**
 * Customer and driver sign-in: two role cards, then the matching form. The chosen role only
 * picks the form; the server checks the account's real role (area) before creating a session.
 */
export function AuthPanel({
  language,
  mode = "login",
  initialRole = null,
  next = "",
  heading = "h2",
}: {
  language: Locale;
  mode?: "login" | "register";
  initialRole?: AuthRole | null;
  /** Page to return to after signing in (validated on the server). */
  next?: string;
  heading?: "h1" | "h2";
}) {
  const c = authCopy(language),
    [role, setRole] = useState<AuthRole | null>(initialRole),
    title = useRef<HTMLHeadingElement>(null),
    moved = useRef(false),
    Heading = heading;
  useEffect(() => {
    // Move focus to the new heading after the user switches between the cards and a form.
    if (moved.current) title.current?.focus();
  }, [role]);
  const switchTo = (next: AuthRole | null) => {
    moved.current = true;
    setRole(next);
  };
  if (role && mode === "login")
    return (
      <LoginForm
        key={role}
        role={role}
        language={language}
        next={next}
        onBack={() => switchTo(null)}
        title={
          <Heading ref={title} tabIndex={-1} className="auth-title">
            {c(role === "customer" ? "customerAuth" : "driverAuth")}
          </Heading>
        }
      />
    );
  const cards = [
    {
      role: "customer" as const,
      Icon: UserRound,
      title: c(mode === "login" ? "customerCard" : "customerRegisterCard"),
      body: c(mode === "login" ? "customerCardBody" : "customerRegisterBody"),
    },
    {
      role: "driver" as const,
      Icon: Truck,
      title: c(mode === "login" ? "driverCard" : "driverRegisterCard"),
      body: c(mode === "login" ? "driverCardBody" : "driverRegisterBody"),
    },
  ];
  return (
    <div className="auth-panel">
      <Heading ref={title} tabIndex={-1} className="auth-title">
        {c(mode === "login" ? "chooseTitle" : "registerTitle")}
      </Heading>
      <p className="auth-intro">
        {c(mode === "login" ? "chooseIntro" : "registerIntro")}
      </p>
      <div className="auth-roles">
        {cards.map(({ role: value, Icon, title: label, body }) => {
          const inner = (
            <>
              <span className="auth-role-icon" aria-hidden="true">
                <Icon size={30} strokeWidth={1.7} />
              </span>
              <span className="auth-role-text">
                <strong>{label}</strong>
                <small>{body}</small>
              </span>
              <ChevronRight
                className="auth-role-arrow"
                size={20}
                aria-hidden="true"
              />
            </>
          );
          return mode === "login" ? (
            <button
              type="button"
              key={value}
              className={`auth-role auth-role-${value}`}
              onClick={() => switchTo(value)}
            >
              {inner}
            </button>
          ) : (
            <Link
              key={value}
              className={`auth-role auth-role-${value}`}
              href={routes[value].register}
            >
              {inner}
            </Link>
          );
        })}
      </div>
    </div>
  );
}

function LoginForm({
  role,
  language,
  next,
  onBack,
  title,
}: {
  role: AuthRole;
  language: Locale;
  next: string;
  onBack: () => void;
  title: React.ReactNode;
}) {
  const c = authCopy(language),
    id = useId(),
    [visible, setVisible] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: String(form.get("email") ?? "").trim(),
          password: String(form.get("password") ?? ""),
          area: role,
          ...(next ? { next } : {}),
        }),
      });
      const result = (await response.json().catch(() => ({}))) as {
        redirect?: string;
        error?: string;
      };
      if (!response.ok) {
        setError(
          response.status === 401
            ? c("invalid")
            : response.status === 403
              ? c(role === "customer" ? "wrongRoleCustomer" : "wrongRoleDriver")
              : response.status === 429
                ? c("tooMany")
                : c("failed"),
        );
        setBusy(false);
        return;
      }
      // A full navigation renders every page part (sidebar, avatar) with the new session.
      window.location.assign(
        result.redirect?.startsWith("/") && !result.redirect.startsWith("//")
          ? result.redirect
          : "/",
      );
    } catch {
      setError(c("failed"));
      setBusy(false);
    }
  }
  return (
    <div className={`auth-panel auth-form-panel auth-${role}`}>
      <div className="auth-form-head">
        <span className="auth-role-icon" aria-hidden="true">
          {role === "customer" ? (
            <UserRound size={24} strokeWidth={1.8} />
          ) : (
            <Truck size={24} strokeWidth={1.8} />
          )}
        </span>
        {title}
      </div>
      <form className="auth-form" onSubmit={submit} noValidate={false}>
        <label htmlFor={`${id}-email`}>{c("email")}</label>
        <input
          id={`${id}-email`}
          name="email"
          type="email"
          autoComplete="username"
          inputMode="email"
          required
          maxLength={254}
        />
        <label htmlFor={`${id}-password`}>{c("password")}</label>
        <div className="auth-password">
          <input
            id={`${id}-password`}
            name="password"
            type={visible ? "text" : "password"}
            autoComplete="current-password"
            required
            maxLength={128}
          />
          <button
            type="button"
            className="auth-eye"
            aria-label={c(visible ? "hidePassword" : "showPassword")}
            aria-pressed={visible}
            aria-controls={`${id}-password`}
            onClick={() => setVisible((value) => !value)}
          >
            {visible ? (
              <EyeOff size={18} aria-hidden="true" />
            ) : (
              <Eye size={18} aria-hidden="true" />
            )}
          </button>
        </div>
        <Link className="auth-forgot" href={routes[role].forgot}>
          {c("forgot")}
        </Link>
        {error && (
          <p className="auth-error" role="alert">
            {error}
          </p>
        )}
        <button className="primary auth-submit" disabled={busy}>
          <LogIn size={17} aria-hidden="true" />
          {c(busy ? "submitting" : "submit")}
        </button>
      </form>
      <div className="auth-form-foot">
        <button type="button" className="auth-back" onClick={onBack}>
          <ArrowLeft size={16} aria-hidden="true" />
          {c("back")}
        </button>
        <Link className="auth-register" href={routes[role].register}>
          {c(role === "customer" ? "register" : "driverRegister")}
        </Link>
      </div>
    </div>
  );
}
