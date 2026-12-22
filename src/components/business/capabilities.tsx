import { capabilityConfig, bodyTypes } from "@/server/business/capabilities";
import { translator, type Locale } from "@/lib/platform-i18n";
import { ApiForm } from "../platform/api-form";
import { Panel } from "../platform/server-ui";
export async function Capabilities({
  driverId,
  language,
}: {
  driverId: string;
  language: Locale;
}) {
  const config = await capabilityConfig(driverId),
    t = translator(language),
    name = (row: { nameKa: string; nameEn: string; nameRu: string }) =>
      language === "ka"
        ? row.nameKa
        : language === "ru"
          ? row.nameRu
          : row.nameEn;
  const forms = [...config.capabilities, null];
  return (
    <Panel title={t("capabilities")}>
      {forms.map((row, i) => (
        <ApiForm
          key={row?.id || i}
          language={language}
          endpoint={`/api/management/drivers/${driverId}/capabilities`}
          method="PUT"
          confirmation
          hidden={{ confirmed: true }}
          fields={[
            {
              name: "serviceId",
              value: row?.serviceId || config.services[0]?.id || "",
              options: config.services.map((r) => ({
                value: r.id,
                label: name(r),
              })),
            },
            {
              name: "transporterTypeId",
              value: row?.transporterTypeId || "",
              optional: true,
              options: [
                { value: "", label: "—" },
                ...config.transporters.map((r) => ({
                  value: r.id,
                  label: name(r),
                })),
              ],
            },
            {
              name: "vehicleTypes",
              label: "vehicleBodyType",
              type: "permissions",
              value: row?.vehicleTypes || [],
              options: bodyTypes.map((value) => ({ value, label: t(value) })),
            },
            ...["supportsNonDriving", "supportsNonStarting", "enabled"].map(
              (key) => ({
                name: key,
                type: "checkbox",
                optional: true,
                value: row ? row[key as "enabled"] : false,
              }),
            ),
            {
              name: "maxVehicles",
              type: "number",
              value: row?.maxVehicles || 1,
              min: 1,
              max: 20,
            },
          ]}
        />
      ))}
    </Panel>
  );
}
