import { KeyRound, LogIn, UserPlus } from "lucide-react";
import Link from "next/link";
import { Shell } from "./shell";
import { ApiForm, fields, profileFields } from "./server-ui";
import { locale } from "@/server/platform/locale";
import { translator } from "@/lib/platform-i18n";
import { heroCopy } from "@/lib/hero-copy";
export async function AuthScreen({
  area,
  mode,
  token = "",
}: {
  area: "driver" | "management";
  mode: "login" | "register" | "recovery" | "reset";
  token?: string;
}) {
  const language = await locale(),
    t = translator(language),
    Icon = mode === "login" ? LogIn : mode === "register" ? UserPlus : KeyRound;
  const names =
    mode === "register"
      ? [
          ...profileFields.slice(0, 3),
          "email",
          "password",
          "passwordConfirmation",
          ...profileFields.slice(3),
        ]
      : mode === "login"
        ? ["email", "password"]
        : mode === "recovery"
          ? ["email"]
          : ["password", "passwordConfirmation"];
  return (
    <Shell
      language={language}
      title={t(mode === "login" && area === "management" ? "management" : mode)}
      description={heroCopy(language)(`${mode}Intro`)}
      banner={{
        ...(area === "management" ? { variant: "compact" as const } : {}),
        icon: <Icon size={22} strokeWidth={1.8} aria-hidden="true" />,
      }}
    >
      <section className="doc-card platform-auth">
        <h2
          className={
            mode === "login" && area === "management" ? undefined : "sr-only"
          }
        >
          {t(mode)}
        </h2>
        <ApiForm
          endpoint={
            "/api/auth/" +
            (mode === "recovery"
              ? "forgot-password"
              : mode === "reset"
                ? "reset-password"
                : mode)
          }
          language={language}
          redirectTo={mode === "reset" ? `/${area}/login` : undefined}
          label={mode}
          fields={[
            ...fields(names),
            ...(mode === "register"
              ? [{ name: "terms", type: "checkbox" }]
              : []),
          ]}
          hidden={
            mode === "reset" ? { token } : mode === "register" ? {} : { area }
          }
        />
        {mode === "login" && (
          <div className="platform-auth-links">
            <Link href={`/${area}/forgot-password`}>{t("forgot")}</Link>
            {area === "driver" && (
              <Link href="/driver/register">{t("register")}</Link>
            )}
          </div>
        )}
        {mode === "register" && <Link href="/terms">{t("termsTitle")}</Link>}
      </section>
    </Shell>
  );
}
