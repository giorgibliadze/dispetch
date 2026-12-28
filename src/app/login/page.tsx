import { redirect } from "next/navigation";
import { LogIn, UserPlus } from "lucide-react";
import { Shell } from "@/components/platform/shell";
import { AuthPanel } from "@/components/auth/auth-panel";
import { currentUser } from "@/server/platform/access";
import { locale } from "@/server/platform/locale";
import { authCopy } from "@/lib/auth-copy";
import transfer from "../../../public/images/hero/professional-transfer.webp";

/** Customer and driver sign-in choice (also the no-JavaScript target of every sign-in link). */
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string; next?: string }>;
}) {
  const [language, user, params] = await Promise.all([
      locale(),
      currentUser(),
      searchParams,
    ]),
    a = authCopy(language),
    register = params.mode === "register";
  // Already signed in: go to the account that belongs to this role.
  if (user)
    redirect(
      user.role === "CUSTOMER"
        ? "/account/orders"
        : user.role === "DRIVER"
          ? "/driver/dashboard"
          : "/management/dashboard",
    );
  const Icon = register ? UserPlus : LogIn;
  return (
    <Shell
      language={language}
      title={a(register ? "registerTitle" : "chooseTitle")}
      description={a(register ? "registerIntro" : "chooseIntro")}
      banner={{
        icon: <Icon size={22} strokeWidth={1.8} aria-hidden="true" />,
        image: { src: transfer, alt: "", position: "50% 40%" },
      }}
    >
      <section className="doc-card auth-page">
        <AuthPanel
          language={language}
          mode={register ? "register" : "login"}
          next={typeof params.next === "string" ? params.next : ""}
        />
      </section>
    </Shell>
  );
}
