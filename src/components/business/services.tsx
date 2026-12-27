import Image from "next/image";
import Link from "next/link";
import { ListPagination } from "../management/list-pagination";
import { EditDialog } from "../management/edit-dialog";
import { ExpandableRow } from "../management/expandable-row";
import { RowDetails, ExpandHeader, col } from "../management/row-details";
import { QueryControls } from "../management/query-controls";
import { RecordCount, type Params } from "../management/table-tools";
import { serviceConfig, serviceImages } from "@/server/business/services";
import { translator, type Locale } from "@/lib/platform-i18n";
import { ApiForm, Panel } from "../platform/server-ui";
export async function Services({
  language,
  params = {},
}: {
  language: Locale;
  params?: Params;
}) {
  const config = await serviceConfig(params),
    t = translator(language);
  type Row = (typeof config.services)[number];
  const serviceFields = (row: Row | null) => [
    ...(
      [
        "nameKa",
        "nameEn",
        "nameRu",
        "descriptionKa",
        "descriptionEn",
        "descriptionRu",
      ] as const
    ).map((name) => ({
      name,
      type: name.startsWith("description") ? "textarea" : "text",
      max: name.startsWith("description") ? 1500 : 100,
      value: row?.[name] ?? "",
    })),
    {
      name: "imagePath",
      value: row?.imagePath ?? serviceImages[0],
      options: serviceImages.map((value, index) => ({
        value,
        label: t(
          [
            "imageCarrier",
            "imageFlatbed",
            "imageOperations",
            "imageFuel",
            "imageSos",
            "imageTow",
            "imageDriver",
          ][index],
        ),
      })),
    },
    {
      name: "sortOrder",
      type: "number",
      min: 0,
      max: 9999,
      value: row?.sortOrder ?? (config.total + 1) * 10,
    },
    {
      name: "durationMinutes",
      type: "number",
      min: 5,
      max: 1440,
      value: row?.durationMinutes ?? 60,
    },
    {
      name: "slotIntervalMinutes",
      type: "number",
      min: 5,
      max: 240,
      value: row?.slotIntervalMinutes ?? 30,
    },
    ...(
      [
        "isActive",
        "requiresVehicle",
        "requiresCategory",
        "requiresContainer",
        "locationPricing",
      ] as const
    ).map((name) => ({
      name,
      type: "checkbox",
      optional: true,
      value: row ? row[name] : name === "isActive",
    })),
  ];
  return (
    <>
      <Panel title={t("services")} headingHidden>
        <p>{t("servicesNotice")}</p>
      </Panel>
      <Panel title={t("services")} headingHidden>
        <div className="mg-panel-head">
          <RecordCount total={config.total} language={language} />
          <EditDialog title={t("addService")} language={language} create>
            <ApiForm
              language={language}
              endpoint="/api/management/services"
              confirmation
              hidden={{ confirmed: true }}
              fields={serviceFields(null)}
            />
          </EditDialog>
        </div>
        <QueryControls
          base="/management/services"
          sorts={["displayOrder", "name"]}
          selects={[
            {
              name: "isActive",
              label: "status",
              options: [
                { value: "true", label: t("active") },
                { value: "false", label: t("inactive") },
              ],
            },
          ]}
          params={params}
          language={language}
        />
        <div className="platform-table-wrap">
          <table>
            <thead>
              <tr>
                <th>{t("services")}</th>
                <th className={col("sm")}>{t("status")}</th>
                <th className={col("md", "numeric")}>{t("sortOrder")}</th>
                <th className={col("sm", "numeric")}>{t("durationMinutes")}</th>
                <th>{t("actions")}</th>
                <ExpandHeader label={t("details")} level="sm" />
              </tr>
            </thead>
            <tbody>
              {config.services
                .filter(
                  (row) =>
                    !params.q ||
                    [row.nameKa, row.nameEn, row.nameRu]
                      .join(" ")
                      .toLowerCase()
                      .includes(params.q.toLowerCase()),
                )
                .map((row) => (
                  <ExpandableRow
                    key={row.id}
                    colSpan={6}
                    level="sm"
                    label={t("details")}
                    details={
                      <RowDetails
                        items={[
                          {
                            label: t("status"),
                            value: t(row.isActive ? "active" : "inactive"),
                            level: "sm",
                          },
                          {
                            label: t("sortOrder"),
                            value: row.sortOrder,
                            level: "md",
                          },
                          {
                            label: t("durationMinutes"),
                            value: row.durationMinutes,
                            level: "sm",
                          },
                          {
                            label: t("pricing"),
                            value: (
                              <Link
                                href={`/management/prices?serviceId=${row.id}`}
                              >
                                {t(
                                  row.locationPricing
                                    ? "locationPricingOn"
                                    : "fixedPrices",
                                )}
                              </Link>
                            ),
                          },
                        ]}
                      />
                    }
                  >
                    <td>
                      <div className="mg-person">
                        <Image
                          src={row.imagePath}
                          width={44}
                          height={30}
                          alt=""
                          className="mg-service-thumb"
                        />
                        <div>
                          {language === "ka"
                            ? row.nameKa
                            : language === "ru"
                              ? row.nameRu
                              : row.nameEn}
                          <small>
                            <Link
                              href={`/management/prices?serviceId=${row.id}`}
                            >
                              {t(
                                row.locationPricing
                                  ? "locationPricingOn"
                                  : "fixedPrices",
                              )}
                            </Link>
                          </small>
                        </div>
                      </div>
                    </td>
                    <td className={col("sm")}>
                      <span className="tag">
                        {t(row.isActive ? "active" : "inactive")}
                      </span>
                    </td>
                    <td className={col("md", "numeric")}>{row.sortOrder}</td>
                    <td className={col("sm", "numeric")}>
                      {row.durationMinutes}
                    </td>
                    <td>
                      <EditDialog title={t("edit")} language={language}>
                        <ApiForm
                          language={language}
                          endpoint={`/api/management/services/${row.id}`}
                          method="PATCH"
                          confirmation
                          hidden={{ version: row.version, confirmed: true }}
                          fields={serviceFields(row)}
                        />
                      </EditDialog>
                    </td>
                  </ExpandableRow>
                ))}
            </tbody>
          </table>
        </div>
        <ListPagination
          params={params}
          language={language}
          base="/management/services"
          total={config.total}
          page={config.page}
          pages={Math.max(1, Math.ceil(config.total / 50))}
        />
      </Panel>
      {[...config.transporters, null].map((row, index) => (
        <Panel
          key={row?.id || index}
          title={
            row
              ? language === "ka"
                ? row.nameKa
                : language === "ru"
                  ? row.nameRu
                  : row.nameEn
              : t("transporterTypeId")
          }
        >
          <EditDialog
            title={t(row ? "edit" : "new")}
            language={language}
            create={!row}
          >
            <ApiForm
              language={language}
              endpoint="/api/management/transporters"
              confirmation
              hidden={{ ...(row ? { id: row.id } : {}), confirmed: true }}
              fields={[
                ...["nameKa", "nameEn", "nameRu", "description"].map(
                  (name) => ({
                    name,
                    value: row?.[name as "nameKa"] || "",
                    optional: name === "description",
                  }),
                ),
                {
                  name: "isActive",
                  type: "checkbox",
                  optional: true,
                  value: row?.isActive ?? false,
                },
              ]}
            />
          </EditDialog>
          <ListPagination
            params={params}
            language={language}
            base="/management/services"
            total={config.equipmentTotal}
            page={config.equipmentPage}
            pages={Math.max(1, Math.ceil(config.equipmentTotal / 50))}
            pageKey="equipmentPage"
          />
        </Panel>
      ))}
    </>
  );
}
