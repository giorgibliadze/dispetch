import { BookingSearch } from "../management/booking-list-tools";
import { BookingPagination } from "../management/booking-pagination";
import Image from "next/image";
import { db } from "@/lib/db";
import { QueryControls } from "../management/query-controls";
import { EmployeeManagement } from "../management/employees";
import "../management/management.css";
import { ManagementReport } from "../management/reports";
import { EditDialog } from "../management/edit-dialog";
import { RecordCount, ViewActions, queryHref } from "../management/table-tools";
import { ManagementBookingForm } from "../management/booking-form";
import { publicServices } from "@/server/business/catalog";
import { publicCategories } from "@/server/public-platform/catalog";
import { Services } from "@/components/business/services";
import { Pricing } from "@/components/business/pricing";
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
import { auditTrail } from "@/server/platform/employees";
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
  params = Object.fromEntries(
    Object.entries(params).filter(
      ([, value]) => typeof value === "string" && value !== "",
    ),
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
    ].includes(section) ||
    path.length > 2 ||
    (id && !["bookings", "drivers", "customers"].includes(section))
  )
    notFound();
  let content;
  if (section === "services")
    content = <Services language={language} params={params} />;
  else if (section === "prices")
    content = <Pricing language={language} params={params} />;
  else if (section === "customers")
    content = <Customers language={language} id={id} params={params} />;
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
    const booking = await bookingDetails(id);
    const drivers = hasPermission(user, "BOOKING_ASSIGN")
      ? await availableDrivers(booking.vehicleCategoryId || undefined)
      : [];
    content = (
      <>
        {user.role === "OWNER" && booking.priceSnapshot === null && (
          <Pricing language={language} booking={booking} />
        )}
        {user.role === "OWNER" && booking.status === "COMPLETED" && (
          <Panel title={t("invoice")}>
            <ApiForm
              endpoint={`/api/management/bookings/${id}/invoice`}
              method="DELETE"
              language={language}
              confirmation
              hidden={{ confirmed: true }}
              fields={fields(["reason"])}
              label="voidInvoice"
            />
          </Panel>
        )}
        <Panel title={booking.reference}>
          <Badge value={booking.status} language={language} />
          <Badge
            value={booking.assignedDriver ? "assigned" : "unassigned"}
            language={language}
          />
          <BookingInfo booking={booking} language={language} />
        </Panel>
        <RequestInformation booking={booking} language={language} management />
        {hasPermission(user, "BOOKING_WRITE") && (
          <Panel title={t("edit")}>
            <ApiForm
              endpoint={`/api/management/bookings/${id}`}
              method="PATCH"
              language={language}
              hidden={{ version: booking.version }}
              fields={fields([...bookingFields, "internalNotes"], {
                ...booking,
                transportationDate: booking.transportationDate
                  .toISOString()
                  .slice(0, 10),
              })}
            />
          </Panel>
        )}
        {hasPermission(user, "BOOKING_ASSIGN") &&
          booking.status === "IN_PROGRESS" && (
            <Panel title={t("assignment")}>
              <ApiForm
                endpoint={`/api/management/bookings/${id}/assignment`}
                language={language}
                hidden={{ version: booking.version, confirmed: true }}
                confirmation
                fields={[
                  {
                    name: "driverId",
                    label: "assignment",
                    value: booking.assignedDriverId || "",
                    options: [
                      { value: "", label: t("unassigned") },
                      ...drivers.map((driver) => ({
                        value: driver.id,
                        label: driver.user
                          ? `${driver.user.firstName} ${driver.user.lastName} · ${driver.licensePlate}`
                          : cleanLegacyName(driver.legacyName),
                      })),
                    ],
                    optional: true,
                  },
                  ...fields(["reason"]),
                ]}
              />
            </Panel>
          )}
        {hasPermission(user, "BOOKING_WRITE") &&
          booking.status === "IN_PROGRESS" && (
            <Panel title={t("calendar")}>
              <ApiForm
                endpoint={`/api/management/bookings/${id}/time`}
                method="PATCH"
                language={language}
                confirmation
                hidden={{ version: booking.version, confirmed: true }}
                fields={[
                  {
                    name: "date",
                    type: "date",
                    value: booking.transportationDate
                      .toISOString()
                      .slice(0, 10),
                  },
                  {
                    name: "time",
                    type: "time",
                    value: booking.preferredTime || "",
                  },
                  {
                    name: "durationMinutes",
                    type: "number",
                    value: booking.durationMinutes ?? 60,
                    min: 5,
                    max: 1440,
                  },
                ]}
              />
            </Panel>
          )}
        {hasPermission(user, "BOOKING_STATUS") && (
          <Panel title={t("status")}>
            <ApiForm
              endpoint={`/api/management/bookings/${id}/status`}
              language={language}
              confirmation
              hidden={{ version: booking.version, confirmed: true }}
              fields={[
                {
                  name: "status",
                  value: booking.status,
                  options: choices(statuses, language),
                },
                ...fields(["reason"]),
              ]}
            />
          </Panel>
        )}
        {user.role === "OWNER" && (
          <Panel title={t("archive")}>
            <ApiForm
              endpoint={`/api/management/bookings/${id}/archive`}
              language={language}
              confirmation
              label={booking.archivedAt ? "restore" : "archive"}
              hidden={{
                version: booking.version,
                confirmed: true,
                archived: !booking.archivedAt,
              }}
            />
          </Panel>
        )}
        <Panel title={t("history")}>
          <ol className="platform-history">
            {booking.statusHistory.map((row) => (
              <li key={row.id}>
                <time>{date(row.createdAt, language)}</time>
                <Badge value={row.toStatus} language={language} />
                <span>
                  {row.actor
                    ? `${row.actor.firstName} ${row.actor.lastName}`
                    : "—"}
                </span>
                <p>{row.reason}</p>
              </li>
            ))}
            {booking.assignmentHistory.map((row) => (
              <li key={row.id}>
                <time>{date(row.createdAt, language)}</time>
                <span>
                  {t("assignment")}:{" "}
                  {row.previousDriver?.user
                    ? `${row.previousDriver.user.firstName} ${row.previousDriver.user.lastName}`
                    : cleanLegacyName(row.previousDriver?.legacyName || "") ||
                      t("unassigned")}{" "}
                  →{" "}
                  {row.nextDriver?.user
                    ? `${row.nextDriver.user.firstName} ${row.nextDriver.user.lastName}`
                    : cleanLegacyName(row.nextDriver?.legacyName || "") ||
                      t("unassigned")}
                </span>
                <p>{row.reason}</p>
              </li>
            ))}
          </ol>
        </Panel>
      </>
    );
  } else if (section === "bookings") {
    const [rows, counts] = await Promise.all([
      listBookings(params),
      bookingStatusCounts(params),
    ]);
    const hiddenScope = Object.keys(params).some(
      (k) => !["q", "sort", "status", "page"].includes(k),
    );
    content = (
      <Panel title={t("bookings")}>
        <div className="booking-list-toolbar">
          <BookingSearch
            key={JSON.stringify(params)}
            language={language}
            params={params}
          />
          {user.role === "OWNER" && (
            <Exports dataset="bookings" language={language} />
          )}{" "}
          {hasPermission(user, "BOOKING_WRITE") && (
            <Link className="primary" href="/management/bookings/new">
              {t("new")}
            </Link>
          )}
        </div>
        {hiddenScope && (
          <p className="booking-scope-note">
            {t("bookingScope")}{" "}
            <Link
              href={queryHref("/management/bookings", {
                q: params.q,
                status: params.status,
                sort: params.sort,
              })}
            >
              {t("clearFilters")}
            </Link>
          </p>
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
        <BookingTable
          items={rows.items}
          language={language}
          area="management"
          owner={user.role === "OWNER"}
        />
        <BookingPagination
          page={rows.page}
          pages={rows.pages}
          total={rows.total}
          params={params}
          language={language}
        />
      </Panel>
    );
  } else if (section === "drivers" && id) {
    const driver = await driverDetails(id);
    content = (
      <>
        <Panel
          title={
            driver.user
              ? `${driver.user.firstName} ${driver.user.lastName}`
              : cleanLegacyName(driver.legacyName)
          }
        >
          <Badge value={driver.approvalStatus} language={language} />
          <p>{driver.user?.email}</p>
          <p>
            {driver.vehicleDescription} · {driver.licensePlate}
          </p>
          {driver.user && hasPermission(user, "DRIVER_WRITE") && (
            <ApiForm
              endpoint={`/api/management/drivers/${id}`}
              method="PATCH"
              language={language}
              fields={fields(profileFields, { ...driver, ...driver.user })}
            />
          )}
        </Panel>
        {driver.user && user.role === "OWNER" && (
          <Panel title={t("accountStatus")}>
            <ApiForm
              language={language}
              endpoint={`/api/management/drivers/${id}/account`}
              method="PATCH"
              confirmation
              hidden={{ confirmed: true }}
              fields={[
                { name: "email", type: "email", value: driver.user.email },
                { name: "phone", type: "tel", value: driver.user.phone },
                {
                  name: "isActive",
                  type: "checkbox",
                  optional: true,
                  value: driver.user.isActive,
                },
              ]}
            />
            <EditDialog title={t("password")} language={language}>
              <ApiForm
                language={language}
                endpoint={`/api/management/drivers/${id}/password`}
                confirmation
                hidden={{ confirmed: true }}
                fields={fields(["password", "passwordConfirmation"])}
              />
            </EditDialog>
          </Panel>
        )}
        {driver.user && hasPermission(user, "DRIVER_REVIEW") && (
          <Panel title={t("approval")}>
            <ApiForm
              endpoint={`/api/management/drivers/${id}/approval`}
              language={language}
              confirmation
              hidden={{ confirmed: true }}
              fields={[
                {
                  name: "status",
                  label: "approval",
                  value: driver.approvalStatus,
                  options: choices(approvals, language),
                },
                ...fields(["reason"]),
              ]}
            />
          </Panel>
        )}
        {user.role === "OWNER" && (
          <Panel title={t("schedule")}>
            <Schedule driverId={id} language={language} />
          </Panel>
        )}
        {user.role === "OWNER" && (
          <Panel title={t("archive")}>
            <ApiForm
              endpoint={`/api/management/drivers/${id}/archive`}
              method="PATCH"
              language={language}
              confirmation
              hidden={{ confirmed: true, archived: true }}
              fields={[]}
              label="archive"
            />
          </Panel>
        )}
        {hasPermission(user, "DRIVER_REVIEW") && (
          <Panel title={t("documents")}>
            <Documents
              scope="DRIVER"
              targetId={id}
              language={language}
              canUpload={user.role === "OWNER"}
              canReview
            />
          </Panel>
        )}
        {user.role === "OWNER" && (
          <Capabilities driverId={id} language={language} />
        )}
        {driver.user && (
          <PublicProfileReview id={id} actor={user} language={language} />
        )}
        <Panel title={t("bookings")}>
          <BookingTable
            items={driver.bookings}
            language={language}
            area="management"
            owner={user.role === "OWNER"}
          />
        </Panel>
      </>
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
      <Panel title={t("drivers")}>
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
        <RecordCount total={rows.total} language={language} />
        <QueryControls
          params={params}
          language={language}
          dates
          base="/management/drivers"
          selects={[
            {
              name: "status",
              label: "approval",
              options: choices(approvals, language),
            },
            {
              name: "isActive",
              label: "accountStatus",
              options: [
                { value: "true", label: t("active") },
                { value: "false", label: t("inactive") },
              ],
            },
            {
              name: "availability",
              options: choices(["AVAILABLE", "BUSY", "UNAVAILABLE"], language),
            },
            {
              name: "categoryId",
              label: "vehicleCategories",
              options: options(categories),
            },
            { name: "transporterTypeId", options: options(transporters) },
            {
              name: "workingStatus",
              options: choices(["working", "rest"], language),
            },
          ]}
        />
        {rows.items.length ? (
          <div className="platform-table-wrap">
            <table>
              <thead>
                <tr>
                  {[
                    "profile",
                    "phone",
                    "transporterTypeId",
                    "vehicleCategories",
                    "approval",
                    "accountStatus",
                    "availability",
                    "IN_PROGRESS",
                    "COMPLETED",
                    "actions",
                  ].map((key) => (
                    <th key={key}>{t(key)}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.items.map((driver) => (
                  <tr key={driver.id}>
                    <td>
                      <div className="mg-person">
                        {driver.photos[0] && (
                          <Image
                            className="mg-avatar"
                            src={`/api/media/${driver.photos[0].imageId}`}
                            width={34}
                            height={34}
                            alt=""
                            unoptimized
                          />
                        )}
                        <div>
                          <Link href={`/management/drivers/${driver.id}`}>
                            {driver.user
                              ? `${driver.user.firstName} ${driver.user.lastName}`
                              : cleanLegacyName(driver.legacyName)}
                          </Link>
                          <small>{driver.user?.email}</small>
                        </div>
                      </div>
                    </td>
                    <td>{driver.user?.phone || "—"}</td>
                    <td>
                      {driver.capabilities
                        .map((r) =>
                          r.transporterType
                            ? language === "ka"
                              ? r.transporterType.nameKa
                              : language === "ru"
                                ? r.transporterType.nameRu
                                : r.transporterType.nameEn
                            : "",
                        )
                        .filter(Boolean)
                        .join(", ") || "—"}
                      <small>
                        {driver.vehicleDescription} · {driver.licensePlate}
                      </small>
                    </td>
                    <td>
                      {driver.categories
                        .map((r) =>
                          language === "ka"
                            ? r.category.nameKa
                            : language === "ru"
                              ? r.category.nameRu
                              : r.category.nameEn,
                        )
                        .join(", ") || "—"}
                    </td>
                    <td>
                      <Badge
                        value={driver.approvalStatus}
                        language={language}
                      />
                    </td>
                    <td>
                      <span className="tag">
                        {t(driver.user?.isActive ? "active" : "inactive")}
                      </span>
                    </td>
                    <td>{t(driver.availability)}</td>
                    <td className="numeric">{driver._count.bookings}</td>
                    <td className="numeric">{driver.completedCount}</td>
                    <td>
                      <ViewActions
                        href={"/management/drivers/" + driver.id}
                        language={language}
                        edit={user.role === "OWNER"}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty language={language} />
        )}
        <Pager
          language={language}
          page={rows.page}
          pages={rows.pages}
          params={params}
        />
      </Panel>
    );
  } else if (section === "finance") {
    const data = await financialData(params);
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
          <RecordCount total={data.total} language={language} />
          <Exports dataset="finance" language={language} params={params} />
          {data.items.length ? (
            <div className="platform-table-wrap">
              <table>
                <thead>
                  <tr>
                    {[
                      "occurredAt",
                      "type",
                      "reference",
                      "drivers",
                      "amount",
                      "paymentStatus",
                      "note",
                    ].map((key) => (
                      <th key={key}>{t(key)}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((row) => (
                    <tr key={row.id}>
                      <td>{date(row.occurredAt, language)}</td>
                      <td>{t(row.type)}</td>
                      <td>{row.booking?.reference || "—"}</td>
                      <td>
                        {row.driver?.user
                          ? `${row.driver.user.firstName} ${row.driver.user.lastName}`
                          : cleanLegacyName(row.driver?.legacyName || "") ||
                            "—"}
                      </td>
                      <td>
                        {row.amount} {row.currency}
                      </td>
                      <td>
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
                                options: choices(["UNPAID", "PAID"], language),
                              },
                            ]}
                          />
                        </EditDialog>
                      </td>
                      <td>{row.note}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <Empty language={language} />
          )}
          <nav
            className="platform-pagination"
            aria-label={t("financialHistory")}
          >
            {data.page > 1 && (
              <Link
                href={queryHref("/management/finance", params, {
                  ledgerPage: String(data.page - 1),
                })}
              >
                {t("previous")}
              </Link>
            )}
            <span>
              {data.page} / {data.pages}
            </span>
            {data.page < data.pages && (
              <Link
                href={queryHref("/management/finance", params, {
                  ledgerPage: String(data.page + 1),
                })}
              >
                {t("next")}
              </Link>
            )}
          </nav>
        </Panel>
      </>
    );
  } else if (section === "analytics") {
    content = (
      <ManagementReport language={language} params={params} mode="analytics" />
    );
  } else if (section === "employees") {
    content = <EmployeeManagement language={language} params={params} />;
  } else {
    const logs = await auditTrail();
    content = (
      <Panel title={t("audit")}>
        <div className="platform-table-wrap">
          <table>
            <tbody>
              {logs.map((row) => (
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
      </Panel>
    );
  }
  return (
    <Shell language={language} user={user} area="management" title={t(section)}>
      <div className="management-ui">{content}</div>
    </Shell>
  );
}
