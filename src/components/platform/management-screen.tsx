import { sectionHero } from "../hero/section-hero";
import {
  RegisteredCustomerDetails,
  RegisteredCustomers,
} from "../management/registered-customers";
import { AnalyticsHeaderControl } from "../analytics/kpi-overview";
import "../management/records.css";
import {
  BookingRecordDetails,
  DriverRecordDetails,
} from "../management/record-details";
import {
  CompactBookingTable,
  CompactDriverTable,
} from "../management/compact-tables";
import { closeRecordHref } from "../management/record-navigation";
import { TableToolbar } from "../management/table-toolbar";
import { FilterChips } from "../management/filter-chips";
import { ListPagination } from "../management/list-pagination";
import { analyticsPeriod } from "@/lib/analytics-period";
import { AnalyticsDashboard } from "../analytics/dashboard";
import { BookingSearch } from "../management/booking-list-tools";
import { BookingPagination } from "../management/booking-pagination";
import Image from "next/image";
import { db } from "@/lib/db";
import { QueryControls } from "../management/query-controls";
import { EmployeeManagement } from "../management/employees";
import "../management/management.css";
import "../management/features.css";
import { ManagementReport } from "../management/reports";
import { EditDialog } from "../management/edit-dialog";
import { ExpandableRow } from "../management/expandable-row";
import { DownloadLink } from "../management/download-link";
import { RowDetails, ExpandHeader, col } from "../management/row-details";
import { RecordCount, ViewActions, queryHref } from "../management/table-tools";
import { ManagementBookingForm } from "../management/booking-form";
import { publicServices } from "@/server/business/catalog";
import { publicCategories } from "@/server/public-platform/catalog";
import { Services } from "@/components/business/services";
import { Pricing, ServiceLocations } from "@/components/business/pricing";
import { Customers } from "@/components/business/customers";
import { Exports } from "@/components/business/exports";
import { Capabilities } from "@/components/business/capabilities";
import { Schedule } from "@/components/business/schedule";
import { AccountForm } from "@/components/business/accounts";
import { Documents } from "@/components/business/documents";
import { BusinessSettings } from "@/components/business/settings";
import {
  CategoryManagement,
  ContactManagement,
  PublicProfileReview,
} from "@/components/public/management-panels";
import { RequestInformation } from "@/components/public/request-information";
import { cleanLegacyName } from "@/lib/driver-name";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { OperationalPermission } from "@prisma/client";
import { requirePage, hasPermission } from "@/server/platform/access";
import {
  listBookings,
  bookingDetails,
  bookingStatusCounts,
} from "@/server/platform/bookings";
import {
  listDrivers,
  driverDetails,
  availableDrivers,
} from "@/server/platform/drivers";
import { financialData, financeReferences } from "@/server/platform/finance";
import { auditTable } from "@/server/platform/employees";
import { locale } from "@/server/platform/locale";
import { translator } from "@/lib/platform-i18n";
import { Shell } from "./shell";
import { Settings } from "./settings";
import {
  ApiForm,
  Panel,
  Badge,
  Empty,
  Pager,
  BookingTable,
  BookingInfo,
  fields,
  bookingFields,
  profileFields,
  choices,
  statuses,
  approvals,
  date,
} from "./server-ui";
export async function ManagementScreen(
  path: string[],
  params: Record<string, string | undefined>,
) {
  const searchableSection = [
    "bookings",
    "drivers",
    "customers",
    "employees",
    "users",
    "vehicle-categories",
    "prices",
    "services",
    "finance",
    "contact-messages",
    "audit",
    "registered-customers",
  ].includes(path[0]);
  params = Object.fromEntries(
    Object.entries(params)
      .map(([key, value]) => [
        key,
        key === "q" && searchableSection ? value?.trim() : value,
      ])
      .filter(([, value]) => typeof value === "string" && value !== ""),
  );
  const [rawSection, id] = path;
  const section = rawSection === "users" ? "employees" : rawSection;
  const ownerOnly = [
    "services",
    "prices",
    "customers",
    "finance",
    "analytics",
    "employees",
    "audit",
    "vehicle-categories",
  ].includes(section);
  const permission: OperationalPermission | undefined =
    section === "bookings"
      ? id === "new"
        ? "BOOKING_WRITE"
        : "BOOKING_READ"
      : section === "drivers"
        ? "DRIVER_READ"
        : section === "contact-messages"
          ? "BOOKING_READ"
          : section === "registered-customers"
            ? "CUSTOMER_ACCOUNT_READ"
            : undefined;
  const user = await requirePage(
      ownerOnly ? ["OWNER"] : ["OWNER", "DISPATCHER"],
      "/management/login",
      permission,
    ),
    language = await locale(),
    t = translator(language);
  if (
    ![
      "services",
      "prices",
      "customers",
      "dashboard",
      "bookings",
      "drivers",
      "finance",
      "analytics",
      "employees",
      "settings",
      "audit",
      "vehicle-categories",
      "contact-messages",
      "registered-customers",
    ].includes(section) ||
    path.length > 2 ||
    (id &&
      !["bookings", "drivers", "customers", "registered-customers"].includes(
        section,
      ))
  )
    notFound();
  let content;
  if (section === "services")
    content = <Services language={language} params={params} />;
  else if (section === "prices")
    content = (
      <>
        <Pricing language={language} params={params} />
        <ServiceLocations language={language} params={params} />
      </>
    );
  else if (section === "customers")
    content = <Customers language={language} id={id} params={params} />;
  else if (section === "registered-customers")
    content = id ? (
      <RegisteredCustomerDetails id={id} language={language} actor={user} />
    ) : (
      <RegisteredCustomers language={language} params={params} actor={user} />
    );
  else if (section === "vehicle-categories")
    content = <CategoryManagement language={language} params={params} />;
  else if (section === "contact-messages")
    content = (
      <ContactManagement actor={user} language={language} params={params} />
    );
  else if (section === "settings")
    content = (
      <>
        <Settings language={language} />
        {user.role === "OWNER" && <BusinessSettings language={language} />}
      </>
    );
  else if (section === "dashboard") {
    content = (
      <ManagementReport
        language={language}
        params={params}
        canCreate={hasPermission(user, "BOOKING_WRITE")}
      />
    );
  } else if (section === "bookings" && id === "new")
    content = (
      <Panel title={t("new")}>
        <ManagementBookingForm
          language={language}
          catalog={await publicServices()}
          categories={await publicCategories()}
        />
      </Panel>
    );
  else if (section === "bookings" && id) {
    content = (
      <BookingRecordDetails
        id={id}
        user={user}
        language={language}
        params={params}
      />
    );
  } else if (section === "bookings") {
    const [rows, counts] = await Promise.all([
      listBookings(params),
      bookingStatusCounts(params),
    ]);
    const hiddenScope = Object.keys(params).some(
      (k) =>
        ![
          "q",
          "sort",
          "status",
          "page",
          "detail",
          "edit",
          "detailPage",
        ].includes(k),
    );
    content = (
      <Panel title={t("bookings")} headingHidden>
        <div className="booking-list-toolbar">
          <BookingSearch language={language} params={params} />
          {user.role === "OWNER" && (
            <Exports dataset="bookings" language={language} />
          )}
          {user.role === "OWNER" && (
            <DownloadLink
              language={language}
              label={t("exportFilteredXlsx")}
              href={`/api/management/exports?${new URLSearchParams({
                ...Object.fromEntries(
                  Object.entries(params).filter(
                    (e): e is [string, string] =>
                      !!e[1] &&
                      !["page", "detail", "edit", "detailPage"].includes(e[0]),
                  ),
                ),
                dataset: "bookings",
                format: "xlsx",
                scope: "filtered",
              })}`}
            />
          )}{" "}
          {hasPermission(user, "BOOKING_WRITE") && (
            <Link className="primary" href="/management/bookings/new">
              {t("new")}
            </Link>
          )}
        </div>
        {hiddenScope && (
          <FilterChips
            base="/management/bookings"
            params={params}
            language={language}
            exclude={["status"]}
          />
        )}
        <div className="mg-tabs" aria-label={t("status")}>
          {["", ...statuses].map((status) => (
            <Link
              key={status}
              prefetch={false}
              aria-current={
                (params.status || "") === status ? "page" : undefined
              }
              href={queryHref("/management/bookings", params, {
                status,
                page: undefined,
              })}
            >
              {t(status || "all")} ·{" "}
              {status
                ? counts[status] || 0
                : Object.values(counts).reduce((a, b) => a + b, 0)}
            </Link>
          ))}
        </div>
        <CompactBookingTable
          items={rows.items}
          params={params}
          language={language}
          owner={user.role === "OWNER"}
          canEdit={hasPermission(user, "BOOKING_WRITE")}
        />

        <BookingPagination
          page={rows.page}
          pages={rows.pages}
          total={rows.total}
          params={params}
          language={language}
        />
        {params.detail && (
          <BookingRecordDetails
            key={params.detail}
            id={params.detail}
            user={user}
            language={language}
            params={params}
            closeHref={closeRecordHref("/management/bookings", params)}
          />
        )}
      </Panel>
    );
  } else if (section === "drivers" && id) {
    content = (
      <DriverRecordDetails
        id={id}
        user={user}
        language={language}
        params={params}
      />
    );
  } else if (section === "drivers") {
    const rows = await listDrivers(params),
      [categories, transporters, services] = await Promise.all([
        db.vehicleCategory.findMany({
          where: { isActive: true },
          select: { id: true, nameKa: true, nameEn: true, nameRu: true },
        }),
        db.transporterType.findMany({
          where: { isActive: true },
          select: { id: true, nameKa: true, nameEn: true, nameRu: true },
        }),
        db.service.findMany({
          where: { isActive: true },
          select: { id: true, nameKa: true, nameEn: true, nameRu: true },
        }),
      ]),
      options = (rs: typeof categories) =>
        rs.map((r) => ({
          value: r.id,
          label:
            language === "ka"
              ? r.nameKa
              : language === "ru"
                ? r.nameRu
                : r.nameEn,
        }));
    content = (
      <Panel title={t("drivers")} headingHidden>
        <RecordCount total={rows.total} language={language} />
        <TableToolbar>
          <QueryControls
            params={params}
            language={language}
            base="/management/drivers"
            selects={[
              {
                name: "status",
                label: "approval",
                options: choices(approvals, language),
              },
            ]}
          />
          {user.role === "OWNER" && (
            <Exports dataset="drivers" language={language} params={params} />
          )}
          {user.role === "OWNER" && (
            <EditDialog title={t("addDriver")} language={language} create>
              <AccountForm
                language={language}
                role="DRIVER"
                categories={options(categories)}
                services={options(services)}
                transporters={options(transporters)}
              />
            </EditDialog>
          )}
        </TableToolbar>
        <CompactDriverTable
          items={rows.items}
          params={params}
          language={language}
          owner={user.role === "OWNER"}
        />
        <Pager
          total={rows.total}
          language={language}
          page={rows.page}
          pages={rows.pages}
          params={params}
        />
        {params.detail && (
          <DriverRecordDetails
            key={params.detail}
            id={params.detail}
            user={user}
            language={language}
            params={params}
            closeHref={closeRecordHref("/management/drivers", params)}
          />
        )}
      </Panel>
    );
  } else if (section === "finance") {
    const period = analyticsPeriod(params);
    const data = await financialData({
      ...params,
      from: period.from,
      to: period.to,
    });
    const { bookings, drivers } = await financeReferences();
    content = (
      <>
        <ManagementReport language={language} params={params} mode="finance" />
        <Panel title={t("addTransaction")}>
          <EditDialog title={t("addTransaction")} create language={language}>
            <ApiForm
              endpoint="/api/management/finance"
              language={language}
              confirmation
              hidden={{ confirmed: true }}
              fields={[
                {
                  name: "bookingId",
                  label: "booking",
                  optional: true,
                  options: [
                    { value: "", label: "—" },
                    ...bookings.map((row) => ({
                      value: row.id,
                      label: row.reference,
                    })),
                  ],
                },
                {
                  name: "driverId",
                  label: "drivers",
                  optional: true,
                  options: [
                    { value: "", label: "—" },
                    ...drivers.map((driver) => ({
                      value: driver.id,
                      label: driver.user
                        ? `${driver.user.firstName} ${driver.user.lastName}`
                        : cleanLegacyName(driver.legacyName),
                    })),
                  ],
                },
                {
                  name: "type",
                  options: choices(
                    [
                      "REVENUE",
                      "DRIVER_PAYMENT",
                      "TRANSPORT_EXPENSE",
                      "ADDITIONAL_EXPENSE",
                    ],
                    language,
                  ),
                },
                {
                  name: "paymentStatus",
                  options: choices(["UNPAID", "PAID"], language),
                },
                ...fields(["amount", "occurredAt", "note"]),
              ]}
            />
          </EditDialog>
        </Panel>
        <Panel title={t("financialHistory")}>
          <TableToolbar>
            <QueryControls
              base="/management/finance"
              language={language}
              params={params}
              sorts={["newest", "oldest", "priceAsc", "priceDesc"]}
            />
            <RecordCount total={data.total} language={language} />
            <Exports dataset="finance" language={language} params={params} />
          </TableToolbar>
          {data.items.length ? (
            <div className="platform-table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>{t("occurredAt")}</th>
                    <th className={col("md")}>{t("type")}</th>
                    <th className={col("lg")}>{t("reference")}</th>
                    <th className={col("lg")}>{t("drivers")}</th>
                    <th className="numeric">{t("amount")}</th>
                    <th className={col("sm")}>{t("paymentStatus")}</th>
                    <ExpandHeader label={t("details")} />
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((row) => {
                    const driver = row.driver?.user
                        ? `${row.driver.user.firstName} ${row.driver.user.lastName}`
                        : cleanLegacyName(row.driver?.legacyName || "") || "—",
                      status = (
                        <>
                          <span className="tag">{t(row.paymentStatus)}</span>
                          <EditDialog title={t("edit")} language={language}>
                            <ApiForm
                              endpoint={`/api/management/finance/${row.id}`}
                              method="PATCH"
                              language={language}
                              confirmation
                              hidden={{ confirmed: true }}
                              fields={[
                                {
                                  name: "paymentStatus",
                                  value: row.paymentStatus,
                                  options: choices(
                                    ["UNPAID", "PAID"],
                                    language,
                                  ),
                                },
                              ]}
                            />
                          </EditDialog>
                        </>
                      );
                    return (
                      <ExpandableRow
                        key={row.id}
                        colSpan={7}
                        label={t("details")}
                        details={
                          <RowDetails
                            items={[
                              {
                                label: t("type"),
                                value: t(row.type),
                                level: "md",
                              },
                              {
                                label: t("reference"),
                                value: row.booking?.reference || "—",
                                level: "lg",
                              },
                              {
                                label: t("drivers"),
                                value: driver,
                                level: "lg",
                              },
                              {
                                label: t("paymentStatus"),
                                value: status,
                                level: "sm",
                              },
                              { label: t("note"), value: row.note || "—" },
                            ]}
                          />
                        }
                      >
                        <td>{date(row.occurredAt, language)}</td>
                        <td className={col("md")}>{t(row.type)}</td>
                        <td className={col("lg")}>
                          {row.booking?.reference || "—"}
                        </td>
                        <td className={col("lg")}>{driver}</td>
                        <td className="numeric">
                          {row.amount} {row.currency}
                        </td>
                        <td className={col("sm")}>{status}</td>
                      </ExpandableRow>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <Empty language={language} />
          )}
          <ListPagination
            language={language}
            params={params}
            base="/management/finance"
            page={data.page}
            pages={data.pages}
            total={data.total}
            pageKey="ledgerPage"
          />
        </Panel>
      </>
    );
  } else if (section === "analytics") {
    content = <AnalyticsDashboard language={language} params={params} />;
  } else if (section === "employees") {
    content = <EmployeeManagement language={language} params={params} />;
  } else {
    const logs = await auditTable(params);
    content = (
      <Panel title={t("audit")} headingHidden>
        <QueryControls
          params={params}
          language={language}
          base="/management/audit"
          sorts={["newest", "oldest"]}
        />
        <div className="platform-table-wrap">
          <table>
            <tbody>
              {logs.items.map((row) => (
                <tr key={row.id}>
                  <td>{date(row.createdAt, language)}</td>
                  <td>
                    {row.actor
                      ? `${row.actor.firstName} ${row.actor.lastName}`
                      : "—"}
                  </td>
                  <td>{t(row.action)}</td>
                  <td>{t(row.resourceType)}</td>
                  <td>{row.resourceId}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <ListPagination
          params={params}
          language={language}
          base="/management/audit"
          page={logs.page}
          pages={logs.pages}
          total={logs.total}
        />
      </Panel>
    );
  }
  const hero = sectionHero("management", section, id, language);
  return (
    <Shell
      language={language}
      user={user}
      area="management"
      title={t(
        section === "prices"
          ? "fixedPrices"
          : section === "registered-customers"
            ? "registeredCustomers"
            : section,
      )}
      description={
        section === "analytics" ? t("kpiSubtitle") : hero.description
      }
      banner={{ icon: hero.icon }}
      action={
        section === "analytics" ? (
          <AnalyticsHeaderControl params={params} language={language} />
        ) : undefined
      }
    >
      <div className="management-ui">{content}</div>
    </Shell>
  );
}
