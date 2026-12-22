import { DocumentLink } from "@/components/platform/nav-link";
import { locale } from "@/server/platform/locale";
import { translator } from "@/lib/platform-i18n";
import { LocaleBridge } from "@/components/platform/preferences";
import { requirePage } from "@/server/platform/access";
import { HeaderPreferences } from "@/components/layout/header-preferences";
import { WorkspaceSelects } from "@/components/ui/workspace-selects";
import Script from "next/script";
import { markup } from "@/components/reference-markup";
export default async function LegacyWorkspace() {
  await requirePage(["OWNER"], "/management/login");
  const language = await locale(),
    t = translator(language);
  return (
    <>
      <div dangerouslySetInnerHTML={{ __html: markup }} />
      <LocaleBridge />
      <HeaderPreferences />
      <DocumentLink href="/management/dashboard" className="legacy-return">
        ← {t("dashboard")}
      </DocumentLink>
      <p className="legacy-disclosure">{t("simulated")}</p>
      <WorkspaceSelects />
      <Script src="/i18n.js" strategy="afterInteractive" />
      <Script src="/qr.js" strategy="afterInteractive" />
      <Script src="/workspace.js" strategy="lazyOnload" />
    </>
  );
}
