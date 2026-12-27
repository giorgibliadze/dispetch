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
  return (
    <>
      <Panel title={t("services")} headingHidden>
        <p>{t("servicesNotice")}</p>
      </Panel>
      <Panel title={t("services")} headingHidden>
        <QueryControls
          base="/management/services"
          sorts={["name", "displayOrder"]}
          selects={[
            {
              name: "isActive",
              options: [
                { value: "true", label: t("active") },
                { value: "false", label: t("inactive") },
              ],
            },
          ]}
          params={params}
          language={language}
        />
        <RecordCount total={config.total} language={language} />
        <div className="platform-table-wrap">
          <table>
            <thead>
              <tr>
                <th>{t("services")}</th>
                <th className={col("sm")}>{t("status")}</th>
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
                    colSpan={5}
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
                            label: t("durationMinutes"),
                            value: row.durationMinutes,
                            level: "sm",
                          },
                        ]}
                      />
                    }
                  >
                    <td>
                      {language === "ka"
                        ? row.nameKa
                        : language === "ru"
                          ? row.nameRu
                          : row.nameEn}
                    </td>
                    <td className={col("sm")}>
                      <span className="tag">
                        {t(row.isActive ? "active" : "inactive")}
                      </span>
                    </td>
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
                          fields={[
                            ...[
                              "nameKa",
                              "nameEn",
                              "nameRu",
                              "descriptionKa",
                              "descriptionEn",
                              "descriptionRu",
                            ].map((name) => ({
                              name,
                              type: name.startsWith("description")
                                ? "textarea"
                                : "text",
                              value: row[name as "nameKa"],
                            })),
                            {
                              name: "imagePath",
                              value: row.imagePath,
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
                            ...[
                              "isActive",
                              "requiresVehicle",
                              "requiresCategory",
                              "requiresContainer",
                            ].map((name) => ({
                              name,
                              type: "checkbox",
                              optional: true,
                              value: row[name as "isActive"],
                            })),
                            {
                              name: "durationMinutes",
                              type: "number",
                              min: 5,
                              max: 1440,
                              value: row.durationMinutes,
                            },
                            {
                              name: "slotIntervalMinutes",
                              type: "number",
                              min: 5,
                              max: 240,
                              value: row.slotIntervalMinutes,
                            },
                          ]}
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
