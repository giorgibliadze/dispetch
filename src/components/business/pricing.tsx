import { TableToolbar } from "../management/table-toolbar";
import { ExpandableRow } from "../management/expandable-row";
import { RowDetails, ExpandHeader, col } from "../management/row-details";
import { EditDialog } from "../management/edit-dialog";
import { QueryControls } from "../management/query-controls";
import {
  RecordCount,
  money,
  queryHref,
  type Params,
} from "../management/table-tools";
import Link from "next/link";
import { pricingConfig } from "@/server/business/pricing";
import { locationTable } from "@/server/business/locations";
import { mapCities } from "../hero/georgia-map-data";
import { MapPin } from "lucide-react";
import { CategoryIcon } from "../ui/category-icon";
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
    rows: { id: string; nameKa: string; nameEn: string; nameRu: string }[],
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
        select("locationId", data.locations, row?.locationId || "", true),
        {
          name: "zone",
          optional: true,
          value: row?.zone || "",
          options: [
            { value: "", label: t("allZones") },
            { value: "CITY", label: t("CITY") },
            { value: "OUTSIDE_CITY", label: t("OUTSIDE_CITY") },
          ],
        },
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
    <Panel title={t("fixedPrices")} headingHidden>
      <p className="note">{t("tariffNotice")}</p>
      <RecordCount total={data.total} language={language} />
      <TableToolbar>
        <QueryControls
          sorts={["priceAsc", "priceDesc"]}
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
              label: "vehicleCategories",
              options: data.categories.map((r) => ({
                value: r.id,
                label: name(r),
              })),
            },
            {
              name: "locationId",
              options: data.locations.map((r) => ({
                value: r.id,
                label: name(r),
              })),
            },
            {
              name: "zone",
              options: [
                { value: "CITY", label: t("CITY") },
                { value: "OUTSIDE_CITY", label: t("OUTSIDE_CITY") },
              ],
            },
            {
              name: "isActive",
              label: "status",
              options: [
                { value: "true", label: t("active") },
                { value: "false", label: t("inactive") },
              ],
            },
          ]}
        />
        <EditDialog title={t("addPrice")} language={language} create>
          {form(null)}
        </EditDialog>
      </TableToolbar>
      <div className="platform-table-wrap">
        <table>
          <thead>
            <tr>
              <th>{t("serviceId")}</th>
              <th className={col("sm")}>{t("vehicleCategories")}</th>
              <th className={col("lg")}>{t("transporterTypeId")}</th>
              <th className={col("md")}>{t("locationId")}</th>
              <th className={col("lg")}>{t("routeKey")}</th>
              <th className="numeric">{t("amount")}</th>
              <th className={col("sm")}>{t("status")}</th>
              <th>{t("actions")}</th>
              <ExpandHeader label={t("details")} level="lg" />
            </tr>
          </thead>
          <tbody>
            {data.prices.map((row) => {
              const service = data.services.find((r) => r.id === row.serviceId),
                category = data.categories.find((r) => r.id === row.categoryId),
                transporter = data.transporters.find(
                  (r) => r.id === row.transporterTypeId,
                ),
                location = data.locations.find((r) => r.id === row.locationId),
                place = location
                  ? `${name(location)} · ${t(row.zone || "allZones")}`
                  : t("all"),
                status = (
                  <>
                    <span className="tag">
                      {t(row.isActive ? "active" : "inactive")}
                    </span>
                    {row.isTemporary && <small>{t("temporaryTariff")}</small>}
                  </>
                );
              return (
                <ExpandableRow
                  key={row.id}
                  colSpan={9}
                  level="lg"
                  label={t("details")}
                  details={
                    <RowDetails
                      items={[
                        {
                          label: t("vehicleCategories"),
                          value: category ? name(category) : t("all"),
                          level: "sm",
                        },
                        {
                          label: t("transporterTypeId"),
                          value: transporter ? name(transporter) : t("all"),
                          level: "lg",
                        },
                        {
                          label: t("locationId"),
                          value: place,
                          level: "md",
                        },
                        {
                          label: t("routeKey"),
                          value: row.routeKey || t("all"),
                          level: "lg",
                        },
                        { label: t("status"), value: status, level: "sm" },
                      ]}
                    />
                  }
                >
                  <td>{service ? name(service) : "—"}</td>
                  <td className={col("sm")}>
                    {category ? (
                      <span className="mg-location">
                        <CategoryIcon category={category} size="sm" />
                        {name(category)}
                      </span>
                    ) : (
                      t("all")
                    )}
                  </td>
                  <td className={col("lg")}>
                    {transporter ? name(transporter) : t("all")}
                  </td>
                  <td className={col("md")}>{place}</td>
                  <td className={col("lg")}>{row.routeKey || t("all")}</td>
                  <td className="numeric">{money(row.amount, language)}</td>
                  <td className={col("sm")}>{status}</td>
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
                </ExpandableRow>
              );
            })}
          </tbody>
        </table>
      </div>
      {!data.prices.length && <p className="empty">{t("empty")}</p>}
      <Pager
        total={data.total}
        page={data.page}
        pages={data.pages}
        params={params}
        language={language}
      />
    </Panel>
  );
}

/** Cities and service areas used by location-priced services such as fuel delivery. */
export async function ServiceLocations({
  language,
  params = {},
}: {
  language: Locale;
  params?: Params;
}) {
  const data = await locationTable(params),
    t = translator(language),
    name = (r: { nameKa: string; nameEn: string; nameRu: string }) =>
      language === "ka" ? r.nameKa : language === "ru" ? r.nameRu : r.nameEn;
  const form = (row: (typeof data.items)[number] | null) => (
    <ApiForm
      endpoint={
        row
          ? `/api/management/locations/${row.id}`
          : "/api/management/locations"
      }
      method={row ? "PATCH" : "POST"}
      language={language}
      confirmation
      hidden={{ ...(row ? { version: row.version } : {}), confirmed: true }}
      fields={[
        ...(["nameKa", "nameEn", "nameRu"] as const).map((key) => ({
          name: key,
          value: row?.[key] || "",
          max: 80,
        })),
        {
          name: "mapCityId",
          optional: true,
          value: row?.mapCityId || "",
          options: [
            { value: "", label: t("notOnMap") },
            ...mapCities.map((c) => ({ value: c.id, label: c.name[language] })),
          ],
        },
        {
          name: "sortOrder",
          type: "number",
          min: 0,
          max: 9999,
          value: row?.sortOrder ?? 0,
        },
        {
          name: "isActive",
          label: "locationActive",
          type: "checkbox",
          optional: true,
          value: row?.isActive ?? false,
        },
      ]}
    />
  );
  return (
    <Panel title={t("serviceLocations")}>
      <p className="note">{t("serviceLocationsNotice")}</p>
      <TableToolbar>
        <nav className="mg-tabs" aria-label={t("status")}>
          {["", "true", "false"].map((value) => (
            <Link
              key={value}
              prefetch={false}
              scroll={false}
              aria-current={
                (params.locationActive || "") === value ? "page" : undefined
              }
              href={queryHref("/management/prices", params, {
                locationActive: value || undefined,
                locationPage: undefined,
              })}
            >
              {t(
                value === "" ? "all" : value === "true" ? "active" : "inactive",
              )}
            </Link>
          ))}
        </nav>
        <RecordCount total={data.total} language={language} />
        <EditDialog title={t("addLocation")} language={language} create>
          {form(null)}
        </EditDialog>
      </TableToolbar>
      <div className="platform-table-wrap">
        <table>
          <thead>
            <tr>
              <th>{t("locationId")}</th>
              <th className={col("md")}>{t("mapCityId")}</th>
              <th className={col("sm", "numeric")}>{t("activePrices")}</th>
              <th className={col("sm")}>{t("status")}</th>
              <th>{t("actions")}</th>
              <ExpandHeader label={t("details")} level="md" />
            </tr>
          </thead>
          <tbody>
            {data.items.map((row) => {
              const city = mapCities.find((c) => c.id === row.mapCityId),
                status = (
                  <span className={row.isActive ? "tag open" : "tag"}>
                    {t(row.isActive ? "coverageConfirmed" : "inactive")}
                  </span>
                );
              return (
                <ExpandableRow
                  key={row.id}
                  colSpan={6}
                  level="md"
                  label={t("details")}
                  details={
                    <RowDetails
                      items={[
                        {
                          label: t("mapCityId"),
                          value: city ? city.name[language] : t("notOnMap"),
                          level: "md",
                        },
                        {
                          label: t("activePrices"),
                          value: row._count.prices,
                          level: "sm",
                        },
                        { label: t("status"), value: status, level: "sm" },
                      ]}
                    />
                  }
                >
                  <td>
                    <span className="mg-location">
                      <MapPin size={15} aria-hidden="true" />
                      {name(row)}
                    </span>
                  </td>
                  <td className={col("md")}>
                    {city ? city.name[language] : t("notOnMap")}
                  </td>
                  <td className={col("sm", "numeric")}>{row._count.prices}</td>
                  <td className={col("sm")}>{status}</td>
                  <td>
                    <div className="mg-actions">
                      <EditDialog title={t("edit")} language={language}>
                        {form(row)}
                      </EditDialog>
                    </div>
                  </td>
                </ExpandableRow>
              );
            })}
          </tbody>
        </table>
      </div>
      {!data.items.length && <p className="empty">{t("empty")}</p>}
      <Pager
        total={data.total}
        page={data.page}
        pages={data.pages}
        params={params}
        language={language}
        pageKey="locationPage"
      />
    </Panel>
  );
}
