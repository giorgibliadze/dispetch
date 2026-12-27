import Link from "next/link";
import { ArrowLeft, Eye, MapPin, PackageSearch } from "lucide-react";
import { myOrders, type CustomerOrderDetail } from "@/server/account/orders";
import { translator, type Locale } from "@/lib/platform-i18n";
import { Badge, Panel, Pager, date } from "../platform/server-ui";
import { QueryControls } from "../management/query-controls";
import { TableToolbar } from "../management/table-toolbar";
import { RecordCount, money, type Params } from "../management/table-tools";
import { ExpandableRow } from "../management/expandable-row";
import { RowDetails, ExpandHeader, col } from "../management/row-details";
import { CategoryIcon } from "../ui/category-icon";

type Named = { nameKa: string; nameEn: string; nameRu: string };
const BASE = "/account/orders";

function namer(language: Locale) {
  return (r: Named | null | undefined) =>
    !r
      ? "—"
      : language === "ka"
        ? r.nameKa
        : language === "ru"
          ? r.nameRu
          : r.nameEn;
}

/** "ჩემი შეკვეთები": the signed-in customer's own bookings, read-only. */
export async function CustomerOrders({
  language,
  params,
}: {
  language: Locale;
  params: Params;
}) {
  const t = translator(language),
    name = namer(language),
    data = await myOrders(params);
  const filtered = Object.keys(params).some(
    (k) => !["sort", "page"].includes(k),
  );
  return (
    <Panel title={t("myOrders")} headingHidden>
      <TableToolbar>
        <QueryControls
          base={BASE}
          params={params}
          language={language}
          sorts={["newest", "oldest"]}
          dates={{ from: "from", to: "to", label: "orderDate" }}
          selects={[
            {
              name: "status",
              options: ["IN_PROGRESS", "COMPLETED", "CANCELLED"].map((v) => ({
                value: v,
                label: t(v),
              })),
            },
            {
              name: "serviceId",
              options: data.services.map((s) => ({
                value: s.id,
                label: name(s),
              })),
            },
          ]}
        />
      </TableToolbar>
      <RecordCount total={data.total} language={language} />
      {data.items.length ? (
        <div className="platform-table-wrap mg-sheet">
          <table>
            <thead>
              <tr>
                <th>{t("orderNumber")}</th>
                <th className={col("sm")}>{t("orderDate")}</th>
                <th className={col("md")}>{t("serviceId")}</th>
                <th className={col("lg")}>{t("route")}</th>
                <th>{t("status")}</th>
                <th className={col("sm", "numeric")}>{t("price")}</th>
                <th className={col("sm")}>
                  <span className="sr-only">{t("view")}</span>
                </th>
                <ExpandHeader label={t("details")} />
              </tr>
            </thead>
            <tbody>
              {data.items.map((row) => {
                const price = row.priceSnapshot
                    ? money(row.priceSnapshot, language)
                    : t("priceAssistance"),
                  route = row.destination
                    ? `${row.pickup} → ${row.destination}`
                    : row.pickup;
                return (
                  <ExpandableRow
                    key={row.id}
                    colSpan={8}
                    label={t("details")}
                    details={
                      <RowDetails
                        items={[
                          {
                            label: t("orderDate"),
                            value: date(row.createdAt, language),
                            level: "sm",
                          },
                          {
                            label: t("serviceId"),
                            value: name(row.service),
                            level: "md",
                          },
                          {
                            label: t("vehicleCategories"),
                            value: name(row.vehicleCategory),
                          },
                          { label: t("route"), value: route, level: "lg" },
                          { label: t("price"), value: price, level: "sm" },
                        ]}
                      />
                    }
                  >
                    <td>
                      <Link href={`${BASE}/${row.id}`}>{row.reference}</Link>
                    </td>
                    <td className={col("sm")}>
                      {date(row.createdAt, language)}
                    </td>
                    <td className={col("md")}>
                      <span className="mg-location">
                        {row.vehicleCategory && (
                          <CategoryIcon
                            category={row.vehicleCategory}
                            size="sm"
                          />
                        )}
                        {name(row.service)}
                      </span>
                    </td>
                    <td className={col("lg")}>{route}</td>
                    <td>
                      <Badge value={row.status} language={language} />
                    </td>
                    <td className={col("sm", "numeric")}>{price}</td>
                    <td className={col("sm")}>
                      <Link
                        className="ghost"
                        href={`${BASE}/${row.id}`}
                        title={t("view")}
                        aria-label={`${t("view")} ${row.reference}`}
                      >
                        <Eye size={16} aria-hidden />
                      </Link>
                    </td>
                  </ExpandableRow>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="account-empty">
          <PackageSearch size={36} strokeWidth={1.5} aria-hidden />
          <p>{t(filtered ? "noMatchingOrders" : "noOrdersYet")}</p>
          {!filtered && (
            <Link className="primary" href="/#booking">
              {t("bookService")}
            </Link>
          )}
        </div>
      )}
      <Pager
        total={data.total}
        page={data.page}
        pages={data.pages}
        params={params}
        language={language}
      />
      <p className="note">{t("ordersReadOnlyNote")}</p>
    </Panel>
  );
}

/** Read-only order view; changes go through the dispatch team. */
export function CustomerOrderDetails({
  row,
  language,
}: {
  row: CustomerOrderDetail;
  language: Locale;
}) {
  const t = translator(language),
    name = namer(language),
    details = Object.entries(
      (row.serviceDetails ?? {}) as Record<string, string | number>,
    );
  const items: [string, React.ReactNode][] = [
    ["orderNumber", row.reference],
    ["orderDate", date(row.createdAt, language)],
    ["serviceId", name(row.service)],
    [
      "vehicleCategories",
      row.vehicleCategory ? (
        <span className="mg-location">
          <CategoryIcon category={row.vehicleCategory} size="sm" />
          {name(row.vehicleCategory)}
        </span>
      ) : (
        "—"
      ),
    ],
    ["pickup", row.pickup],
    ["destination", row.destination || "—"],
    ...(row.serviceLocation
      ? ([
          [
            "locationId",
            <span className="mg-location" key="l">
              <MapPin size={15} aria-hidden />
              {name(row.serviceLocation)} ·{" "}
              {t(
                row.locationZone === "OUTSIDE_CITY"
                  ? "fuelOutsideCity"
                  : "fuelInCity",
              )}
            </span>,
          ],
        ] as [string, React.ReactNode][])
      : []),
    [
      "transportationDate",
      `${date(row.transportationDate, language)}${row.preferredTime ? " · " + row.preferredTime : ""}`,
    ],
    [
      "vehicle",
      `${row.manufacturer} ${row.model} ${row.productionYear ?? ""}`.trim() ||
        row.vehicle,
    ],
    ["status", <Badge value={row.status} language={language} key="s" />],
    [
      "price",
      row.priceSnapshot
        ? money(row.priceSnapshot, language)
        : t("priceAssistance"),
    ],
    ...details.map(
      ([key, value]) =>
        [
          key,
          ["fuelType", "assistanceType"].includes(key)
            ? t(String(value))
            : value,
        ] as [string, React.ReactNode],
    ),
    ["customerNote", row.customerNote || "—"],
  ];
  return (
    <>
      <Link className="ghost mg-back" href={BASE}>
        <ArrowLeft size={16} aria-hidden /> {t("myOrders")}
      </Link>
      <Panel title={`${t("orderNumber")} ${row.reference}`}>
        <dl className="platform-details">
          {items.map(([key, value]) => (
            <div key={key}>
              <dt>{t(key)}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      </Panel>
      <Panel title={t("statusHistory")}>
        <ol className="account-timeline">
          {row.statusHistory.map((h, index) => (
            <li key={index}>
              <Badge value={h.toStatus} language={language} />
              <time>{date(h.createdAt, language)}</time>
            </li>
          ))}
        </ol>
        <p className="note">{t("ordersReadOnlyNote")}</p>
      </Panel>
    </>
  );
}
