import { KeyRound, LogIn, UserPlus } from "lucide-react";
import Link from "next/link";
import { AuthPanel } from "../auth/auth-panel";
import { Shell } from "./shell";
import { ApiForm, fields, profileFields } from "./server-ui";
import { locale } from "@/server/platform/locale";
import { translator } from "@/lib/platform-i18n";
import { heroCopy } from "@/lib/hero-copy";
import transfer from "../../../public/images/hero/professional-transfer.webp";
import towFlatbed from "../../../public/images/hero/tow-flatbed.webp";
export async function AuthScreen({
  area,
  mode,
  token = "",
  next = "",
}: {
  area: "driver" | "management" | "customer";
  mode: "login" | "register" | "recovery" | "reset";
  token?: string;
  /** Customer/driver sign-in: page to return to (validated on the server). */
  next?: string;
}) {
  const language = await locale(),
    t = translator(language),
    Icon = mode === "login" ? LogIn : mode === "register" ? UserPlus : KeyRound;
  const customer = area === "customer",
    base = customer ? "/account" : `/${area}`,
    h = heroCopy(language);
  const names =
    mode === "register" && customer
      ? [
          "firstName",
          "lastName",
          "phone",
          "email",
          "password",
          "passwordConfirmation",
        ]
      : mode === "register"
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
      accountControls={area !== "management"}
      title={t(
        mode === "login" && area === "management"
          ? "management"
          : customer && mode === "login"
            ? "customerLogin"
            : customer && mode === "register"
              ? "customerRegister"
              : mode,
      )}
      description={
        customer
          ? h(
              `customer${mode[0].toUpperCase()}${mode.slice(1)}Intro` as
                | "customerLoginIntro"
                | "customerRegisterIntro"
                | "customerRecoveryIntro"
                | "customerResetIntro",
            )
          : h(`${mode}Intro`)
      }
      banner={{
        ...(area === "management"
          ? { variant: "compact" as const }
          : {
              image: customer
                ? { src: transfer, alt: "", position: "50% 40%" }
                : { src: towFlatbed, alt: "", position: "50% 45%" },
            }),
        icon: <Icon size={22} strokeWidth={1.8} aria-hidden="true" />,
      }}
    >
      {mode === "login" && area !== "management" ? (
        // Customer and driver sign-in use the shared role form; management is unchanged.
        <section className="doc-card auth-page">
          <AuthPanel language={language} initialRole={area} next={next} />
        </section>
      ) : (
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
                  : mode === "register" && customer
                    ? "customer-register"
                    : mode)
            }
            language={language}
            redirectTo={mode === "reset" ? `${base}/login` : undefined}
            label={mode}
            fields={[
              ...fields(names),
              ...(mode === "register"
                ? [
                    customer
                      ? { name: "privacyAccepted", type: "checkbox" }
                      : { name: "terms", type: "checkbox" },
                  ]
                : []),
            ]}
            hidden={
              mode === "reset" ? { token } : mode === "register" ? {} : { area }
            }
          />
          {mode === "login" && (
            <div className="platform-auth-links">
              <Link href={`${base}/forgot-password`}>{t("forgot")}</Link>
              {area === "driver" && (
                <Link href="/driver/register">{t("register")}</Link>
              )}
              {customer && (
                <Link href="/account/register">
                  {t("createCustomerAccount")}
                </Link>
              )}
            </div>
          )}
          {mode === "register" && (
            <div className="platform-auth-links">
              <Link href="/terms">{t("termsTitle")}</Link>
              {customer && (
                <Link href="/account/login">{t("haveAccountLogin")}</Link>
              )}
            </div>
          )}
        </section>
      )}
    </Shell>
  );
}
