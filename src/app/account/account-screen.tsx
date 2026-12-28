import type { ReactNode } from "react";
import { ClipboardList, FileText, Settings } from "lucide-react";
import { Shell } from "@/components/platform/shell";
import { requirePage } from "@/server/platform/access";
import { locale } from "@/server/platform/locale";
import { translator } from "@/lib/platform-i18n";
import { heroCopy } from "@/lib/hero-copy";
import "@/components/management/management.css";
import "@/components/management/records.css";
import "@/components/management/features.css";

/** Signed-in customer area: only role CUSTOMER, others are sent to sign in or refused. */
export async function AccountScreen({
  page,
  children,
}: {
  page: "orders" | "order" | "settings";
  children: (language: Awaited<ReturnType<typeof locale>>) => ReactNode;
}) {
  const user = await requirePage(
      ["CUSTOMER"],
      `/account/login?next=${encodeURIComponent(page === "settings" ? "/account/settings" : "/account/orders")}`,
    ),
    language = await locale(),
    t = translator(language),
    h = heroCopy(language),
    Icon =
      page === "settings"
        ? Settings
        : page === "order"
          ? FileText
          : ClipboardList;
  return (
    <Shell
      language={language}
      user={user}
      area="account"
      title={t(page === "settings" ? "accountSettings" : "myOrders")}
      description={h(
        page === "settings"
          ? "accountSettingsIntro"
          : page === "order"
            ? "accountOrderIntro"
            : "accountOrdersIntro",
      )}
      banner={{ icon: <Icon size={22} strokeWidth={1.8} aria-hidden="true" /> }}
    >
      <div className="management-ui account-ui">{children(language)}</div>
    </Shell>
  );
}
