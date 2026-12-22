import { EditDialog } from "../management/edit-dialog";
import { QueryControls } from "../management/query-controls";
import { RecordCount, money, type Params } from "../management/table-tools";
import { pricingConfig } from "@/server/business/pricing";
import { translator, type Locale } from "@/lib/platform-i18n";
import { ApiForm, Panel, Pager } from "../platform/server-ui";
export async function Pricing({
  language,
  booking,
  params = {},
}: {
  language: Locale;
  params?: Params;
  booking?: {
    id: string;
    version: number;
    serviceId: string | null;
    vehicleCategoryId: string | null;
    transporterTypeId: string | null;
  };
}) {
  const data = await pricingConfig(params),
    t = translator(language),
    name = (r: { nameKa: string; nameEn: string; nameRu: string }) =>
      language === "ka" ? r.nameKa : language === "ru" ? r.nameRu : r.nameEn;
  const select = (
    name: string,
    rows: typeof data.services,
    value: string,
    optional = false,
  ) => ({
    name,
    value,
    optional,
    options: [
      ...(optional ? [{ value: "", label: t("all") }] : []),
      ...rows.map((r) => ({ value: r.id, label: nameFor(r) })),
    ],
  });
  const nameFor = name;
  if (booking)
    return (
      <Panel title={t("setBookingPrice")}>
        <ApiForm
          language={language}
          endpoint={`/api/management/bookings/${booking.id}/price`}
          method="PATCH"
          confirmation
          hidden={{ version: booking.version, confirmed: true, routeKey: "" }}
          fields={[
            select(
              "serviceId",
              data.services,
              booking.serviceId || data.services[0]?.id || "",
            ),
            select(
              "vehicleCategoryId",
              data.categories,
              booking.vehicleCategoryId || "",
              true,
            ),
            select(
              "transporterTypeId",
              data.transporters,
              booking.transporterTypeId || "",
              true,
            ),
          ]}
        />
      </Panel>
    );
  const form = (row: (typeof data.prices)[number] | null) => (
    <ApiForm
      endpoint="/api/management/prices"
      language={language}
      confirmation
      hidden={{
        ...(row ? { id: row.id, version: row.version } : {}),
        confirmed: true,
        currency: "GEL",
      }}
      fields={[
        select(
          "serviceId",
          data.services,
          row?.serviceId || data.services[0]?.id || "",
        ),
        select("categoryId", data.categories, row?.categoryId || "", true),
        select(
          "transporterTypeId",
          data.transporters,
          row?.transporterTypeId || "",
          true,
        ),
        { name: "routeKey", optional: true, value: row?.routeKey || "" },
        { name: "amount", value: row?.amount || "" },
        {
          name: "isActive",
          type: "checkbox",
          optional: true,
          value: row?.isActive ?? true,
        },
        ...(row?.isTemporary
          ? [
              {
                name: "confirmTariff",
                type: "checkbox",
                optional: true,
                value: false,
              },
            ]
          : []),
      ]}
    />
  );
  return (
    <Panel title={t("fixedPrices")}>
      <p className="note">{t("tariffNotice")}</p>
      <div className="mg-toolbar">
        <RecordCount total={data.total} language={language} />
        <EditDialog title={t("addPrice")} language={language} create>
          {form(null)}
        </EditDialog>
      </div>
      <QueryControls
        sorts={["newest", "oldest", "priceAsc", "priceDesc"]}
        params={params}
        base="/management/prices"
        language={language}
        selects={[
          {
            name: "serviceId",
            options: data.services.map((r) => ({
              value: r.id,
              label: name(r),
            })),
          },
          {
            name: "categoryId",
            options: data.categories.map((r) => ({
              value: r.id,
              label: name(r),
            })),
          },
          {
            name: "isActive",
            options: [
              { value: "true", label: t("active") },
              { value: "false", label: t("inactive") },
            ],
          },
        ]}
      />
      <div className="platform-table-wrap">
        <table>
          <thead>
            <tr>
              {[
                "serviceId",
                "vehicleCategories",
                "transporterTypeId",
                "routeKey",
                "amount",
                "status",
                "actions",
              ].map((k) => (
                <th key={k} className={k === "amount" ? "numeric" : ""}>
                  {t(k)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.prices.map((row) => (
              <tr key={row.id}>
                <td>
                  {data.services.find((r) => r.id === row.serviceId)
                    ? name(data.services.find((r) => r.id === row.serviceId)!)
                    : "—"}
                </td>
                <td>
                  {data.categories.find((r) => r.id === row.categoryId)
                    ? name(
                        data.categories.find((r) => r.id === row.categoryId)!,
                      )
                    : t("all")}
                </td>
                <td>
                  {data.transporters.find((r) => r.id === row.transporterTypeId)
                    ? name(
                        data.transporters.find(
                          (r) => r.id === row.transporterTypeId,
                        )!,
                      )
                    : t("all")}
                </td>
                <td>{row.routeKey || t("all")}</td>
                <td className="numeric">{money(row.amount, language)}</td>
                <td>
                  <span className="tag">
                    {t(row.isActive ? "active" : "inactive")}
                  </span>
                  {row.isTemporary && <small>{t("temporaryTariff")}</small>}
                </td>
                <td>
                  <div className="mg-actions">
                    <EditDialog title={t("edit")} language={language}>
                      {form(row)}
                    </EditDialog>
                    <EditDialog
                      destructive
                      title={t("removeUnused")}
                      language={language}
                    >
                      <ApiForm
                        endpoint={"/api/management/prices/" + row.id}
                        method="DELETE"
                        language={language}
                        confirmation
                        label="removeUnused"
                        hidden={{ confirmed: true, version: row.version }}
                      />
                    </EditDialog>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!data.prices.length && <p className="empty">{t("empty")}</p>}
      <Pager
        page={data.page}
        pages={data.pages}
        params={params}
        language={language}
      />
    </Panel>
  );
}
