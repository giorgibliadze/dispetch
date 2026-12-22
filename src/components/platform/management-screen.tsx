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
  bookingDriverOptions,
} from "@/server/platform/bookings";
import {
  listDrivers,
  driverDetails,
  availableDrivers,
} from "@/server/platform/drivers";
import {
  financialData,
  analyticsData,
  financeReferences,
} from "@/server/platform/finance";
import { operationalDashboard } from "@/server/platform/dashboard";
import { listEmployees, auditTrail } from "@/server/platform/employees";
import { permissions } from "@/schemas/platform";
import { locale } from "@/server/platform/locale";
import { translator } from "@/lib/platform-i18n";
import { Charts } from "./charts";
import { Shell } from "./shell";
import { Settings } from "./settings";
import {
  ApiForm,
  Panel,
  Badge,
  Empty,
  Filters,
  Pager,
  Metrics,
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
  const [rawSection, id] = path;
  const section = rawSection === "users" ? "employees" : rawSection;
  const ownerOnly = [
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
    (id && !["bookings", "drivers"].includes(section))
  )
    notFound();
  let content;
  if (section === "vehicle-categories")
    content = <CategoryManagement language={language} />;
  else if (section === "contact-messages")
    content = (
      <ContactManagement actor={user} language={language} params={params} />
    );
  else if (section === "settings") content = <Settings language={language} />;
  else if (section === "dashboard") {
    const data = await operationalDashboard(),
      financial = user.role === "OWNER" ? await analyticsData({}) : null;
    content = (
      <>
        {data.bookings && (
          <Metrics
            values={{
              bookings: data.bookings.total,
              IN_PROGRESS: data.bookings.IN_PROGRESS,
              COMPLETED: data.bookings.COMPLETED,
              CANCELLED: data.bookings.CANCELLED,
            }}
            language={language}
          />
        )}
        {data.drivers && (
          <Metrics
            values={{
              drivers: data.drivers.total,
              APPROVED: data.drivers.APPROVED,
              PENDING: data.drivers.PENDING,
            }}
            language={language}
          />
        )}
        {financial && (
          <>
            <Metrics values={financial.totals} language={language} money />
            <Charts data={financial} language={language} />
          </>
        )}
        {user.role === "OWNER" && (
          <Panel title={t("finance")}>
            <Link className="ghost" href="/management/finance">
              {t("finance")}
            </Link>
            <Link className="ghost" href="/management/analytics">
              {t("analytics")}
            </Link>
          </Panel>
        )}
      </>
    );
  } else if (section === "bookings" && id === "new")
    content = (
      <Panel title={t("new")}>
        <ApiForm
          endpoint="/api/management/bookings"
          language={language}
          fields={fields([...bookingFields, "internalNotes"])}
          redirectTo="/management/bookings"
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
        {hasPermission(user, "BOOKING_WRITE") && (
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
    const rows = await listBookings(params),
      driverOptions = await bookingDriverOptions();
    content = (
      <Panel title={t("bookings")}>
        {hasPermission(user, "BOOKING_WRITE") && (
          <Link className="primary" href="/management/bookings/new">
            {t("new")}
          </Link>
        )}
        <Filters language={language} params={params} drivers={driverOptions} />
        <BookingTable
          items={rows.items}
          language={language}
          area="management"
        />
        <Pager
          language={language}
          page={rows.page}
          pages={rows.pages}
          params={params}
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
        {driver.user && (
          <PublicProfileReview id={id} actor={user} language={language} />
        )}
        <Panel title={t("bookings")}>
          <BookingTable
            items={driver.bookings}
            language={language}
            area="management"
          />
        </Panel>
      </>
    );
  } else if (section === "drivers") {
    const rows = await listDrivers(params);
    content = (
      <Panel title={t("drivers")}>
        <Filters language={language} kind="drivers" params={params} />
        {rows.items.length ? (
          <div className="platform-table-wrap">
            <table>
              <thead>
                <tr>
                  {[
                    "profile",
                    "phone",
                    "vehicleDescription",
                    "licensePlate",
                    "approval",
                  ].map((key) => (
                    <th key={key}>{t(key)}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.items.map((driver) => (
                  <tr key={driver.id}>
                    <td>
                      <Link href={`/management/drivers/${driver.id}`}>
                        {driver.user
                          ? `${driver.user.firstName} ${driver.user.lastName}`
                          : cleanLegacyName(driver.legacyName)}
                      </Link>
                      <small>{driver.user?.email}</small>
                    </td>
                    <td>{driver.user?.phone || "—"}</td>
                    <td>{driver.vehicleDescription}</td>
                    <td>{driver.licensePlate}</td>
                    <td>
                      <Badge
                        value={driver.approvalStatus}
                        language={language}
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
        <Filters language={language} kind="finance" params={params} />
        <Metrics values={data.totals} language={language} money />
        <Panel title={t("addTransaction")}>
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
        </Panel>
        <Panel title={t("finance")}>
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
        </Panel>
      </>
    );
  } else if (section === "analytics") {
    const data = await analyticsData(params);
    const maximum = Math.max(
      1,
      ...data.periods.map((row) => Number(row.revenue) + Number(row.expenses)),
    );
    content = (
      <>
        <Filters language={language} kind="finance" params={params} />
        <Metrics values={data.totals} language={language} money />
        <Metrics values={data.statuses} language={language} />
        <Charts data={data} language={language} />
        <Panel title={t("analytics")}>
          <div className="platform-chart">
            {data.periods.map((row) => (
              <div className="platform-chart-row" key={row.label}>
                <span>{row.label}</span>
                <div>
                  <div
                    className="chart-revenue"
                    style={{
                      width: `${(Number(row.revenue) / maximum) * 100}%`,
                    }}
                    aria-label={`${t("revenue")}: ${row.revenue}`}
                  />
                  <div
                    className="chart-expenses"
                    style={{
                      width: `${(Number(row.expenses) / maximum) * 100}%`,
                    }}
                    aria-label={`${t("expenses")}: ${row.expenses}`}
                  />
                </div>
                <span>
                  {row.revenue} / {row.expenses} GEL
                </span>
              </div>
            ))}
          </div>
          <div className="platform-table-wrap">
            <table>
              <thead>
                <tr>
                  {["period", "revenue", "expenses", "profit", "bookings"].map(
                    (key) => (
                      <th key={key}>{t(key)}</th>
                    ),
                  )}
                </tr>
              </thead>
              <tbody>
                {data.periods.map((row) => (
                  <tr key={row.label}>
                    <td>{row.label}</td>
                    <td>{row.revenue}</td>
                    <td>{row.expenses}</td>
                    <td>{row.profit}</td>
                    <td>{row.bookings}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!data.periods.length && <Empty language={language} />}
        </Panel>
        <Panel title={t("performance")}>
          {data.driverPerformance.map((row, index) => (
            <p key={index}>
              {row.driver?.user
                ? `${row.driver.user.firstName} ${row.driver.user.lastName}`
                : cleanLegacyName(row.driver?.legacyName || "")}
              : {row.completed}
            </p>
          ))}
        </Panel>
      </>
    );
  } else if (section === "employees") {
    const employees = await listEmployees();
    const permissionOptions = permissions.map((value) => ({
      value,
      label: t(value),
    }));
    content = (
      <>
        <Panel title={t("addEmployee")}>
          <ApiForm
            endpoint="/api/management/employees"
            language={language}
            fields={[
              ...fields([
                "firstName",
                "lastName",
                "email",
                "phone",
                "password",
                "passwordConfirmation",
              ]),
              {
                name: "permissions",
                type: "permissions",
                value: [...permissions],
                options: permissionOptions,
              },
            ]}
          />
        </Panel>
        {employees.map((employee) => (
          <Panel
            key={employee.id}
            title={`${employee.firstName} ${employee.lastName}`}
          >
            <ApiForm
              endpoint={`/api/management/employees/${employee.id}`}
              method="PATCH"
              language={language}
              confirmation
              hidden={{ confirmed: true }}
              fields={[
                ...fields(
                  ["firstName", "lastName", "email", "phone"],
                  employee,
                ),
                {
                  name: "isActive",
                  type: "checkbox",
                  optional: true,
                  value: employee.isActive,
                },
                {
                  name: "permissions",
                  type: "permissions",
                  value: employee.permissions,
                  options: permissionOptions,
                },
              ]}
            />
          </Panel>
        ))}
        <Link className="ghost" href="/management/audit">
          {t("audit")}
        </Link>
      </>
    );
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
      {content}
    </Shell>
  );
}
