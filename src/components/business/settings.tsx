import { businessSettings } from "@/server/business/settings";
import { ApiForm } from "../platform/api-form";
import { Panel } from "../platform/server-ui";
import { translator, type Locale } from "@/lib/platform-i18n";
export async function BusinessSettings({ language }: { language: Locale }) {
  const config = await businessSettings(),
    t = translator(language);
  return (
    <Panel title={t("businessSettings")}>
      <ApiForm
        endpoint="/api/management/business-settings"
        method="PATCH"
        language={language}
        confirmation
        hidden={{ version: config.version, confirmed: true }}
        fields={[
          { name: "legalName", value: config.legalName },
          ...[
            "registrationNumber",
            "legalAddress",
            "taxLabel",
            "retentionPolicy",
          ].map((name) => ({
            name,
            optional: true,
            type: name === "retentionPolicy" ? "textarea" : "text",
            value: (config as unknown as Record<string, string>)[name] || "",
          })),
          {
            name: "taxRate",
            optional: true,
            value: config.taxRate?.toString() || "",
          },
          {
            name: "documentRetentionDays",
            optional: true,
            value: config.documentRetentionDays?.toString() || "",
          },
          {
            name: "invoiceLegalConfirmed",
            type: "checkbox",
            optional: true,
            value: config.invoiceLegalConfirmed,
          },
          {
            name: "emergencyAlwaysAvailable",
            type: "checkbox",
            optional: true,
            value: config.emergencyAlwaysAvailable,
          },
        ]}
      />
    </Panel>
  );
}
