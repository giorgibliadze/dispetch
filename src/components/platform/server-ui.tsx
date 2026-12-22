import { cleanLegacyName } from "@/lib/driver-name";
import Link from "next/link";
import { ApiForm, type Field, Panel } from "./api-form";
import { ManagedSelect } from "@/components/ui/managed-select";
import { translator, type Locale } from "@/lib/platform-i18n";
export { Panel, ApiForm };
export const statuses = ["IN_PROGRESS", "COMPLETED", "CANCELLED"] as const;
export const approvals = [
  "PENDING",
  "APPROVED",
  "REJECTED",
  "SUSPENDED",
] as const;
export function choices(
  values: readonly string[],
  language: Locale,
  empty = false,
) {
  const t = translator(language);
  return [
    ...(empty ? [{ value: "", label: t("all") }] : []),
    ...values.map((value) => ({ value, label: t(value) })),
  ];
}
export function fields(
  names: string[],
  values: Record<string, unknown> = {},
): Field[] {
  return names.map((name) => ({
    name,
    value: values[name] as Field["value"],
    type: ["customerNote", "internalNotes", "note", "reason"].includes(name)
      ? "textarea"
      : name.toLowerCase().includes("password")
        ? "password"
        : name.toLowerCase().includes("email")
          ? "email"
          : name.toLowerCase().includes("phone")
            ? "tel"
            : name === "capacity"
              ? "number"
              : ["transportationDate", "occurredAt"].includes(name)
                ? "date"
                : name === "amount"
                  ? "number"
                  : "text",
    optional: [
      "vin",
      "customerEmail",
      "customerNote",
      "internalNotes",
      "note",
      "reason",
    ].includes(name),
    min: name === "capacity" ? 1 : name === "amount" ? 0.01 : undefined,
    max:
      name === "capacity"
        ? 20
        : name === "internalNotes"
          ? 4000
          : name === "vin"
            ? 17
            : undefined,
  }));
}
export const bookingFields = [
  "customerName",
  "customerPhone",
  "customerEmail",
  "vehicle",
  "vin",
  "pickup",
  "destination",
  "transportationDate",
  "customerNote",
];
export const profileFields = [
  "firstName",
  "lastName",
  "phone",
  "vehicleDescription",
  "licensePlate",
  "capacity",
];
export function Badge({
  value,
  language,
}: {
  value: string;
  language: Locale;
}) {
  return (
    <span
      className={`tag platform-badge ${{ IN_PROGRESS: "transit", COMPLETED: "open", CANCELLED: "cancelled", PENDING: "transit", APPROVED: "open", REJECTED: "cancelled", SUSPENDED: "cancelled", assigned: "assigned" }[value] || ""} status-${value.toLowerCase()}`}
    >
      {translator(language)(value)}
    </span>
  );
}
export function Empty({ language }: { language: Locale }) {
  return <p className="empty">{translator(language)("empty")}</p>;
}
export function Pager({
  page,
  pages,
  params,
  language,
}: {
  language: Locale;
  page: number;
  pages: number;
  params: Record<string, string | undefined>;
}) {
  const href = (value: number) => {
    const query = new URLSearchParams();
    for (const [key, item] of Object.entries(params))
      if (item) query.set(key, item);
    query.set("page", String(value));
    return "?" + query.toString();
  };
  return pages > 1 ? (
    <nav
      className="platform-pagination"
      aria-label={translator(language)("bookings")}
    >
      {page > 1 && (
        <Link
          href={href(page - 1)}
          aria-label={translator(language)("previous")}
        >
          ←
        </Link>
      )}
      <span>
        {page} / {pages}
      </span>
      {page < pages && (
        <Link href={href(page + 1)} aria-label={translator(language)("next")}>
          →
        </Link>
      )}
    </nav>
  ) : null;
}
export function Filters({
  language,
  kind = "bookings",
  params = {},
  drivers = [],
  operational = true,
}: {
  language: Locale;
  kind?: "bookings" | "drivers" | "finance";
  drivers?: { value: string; label: string }[];
  operational?: boolean;
  params?: Record<string, string | undefined>;
}) {
  const t = translator(language);
  return (
    <form className="suite-toolbar platform-filters">
      {kind !== "finance" && (
        <label>
          {t("q")}
          <input name="q" defaultValue={params.q} maxLength={160} />
        </label>
      )}
      {kind !== "finance" && (
        <label>
          {t("status")}
          <ManagedSelect
            name="status"
            defaultValue={params.status || ""}
            aria-label={t("status")}
          >
            {choices(
              kind === "drivers" ? approvals : statuses,
              language,
              true,
            ).map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </ManagedSelect>
        </label>
      )}
      {kind !== "drivers" && (
        <>
          <label>
            {t("from")}
            <input name="from" type="date" defaultValue={params.from} />
          </label>
          <label>
            {t("to")}
            <input name="to" type="date" defaultValue={params.to} />
          </label>
        </>
      )}
      {kind === "bookings" && operational && (
        <>
          <label>
            {t("archive")}
            <ManagedSelect
              name="archived"
              defaultValue={params.archived || "active"}
              aria-label={t("archive")}
            >
              {choices(["active", "archived", "all"], language).map(
                (option) => (
                  <option value={option.value} key={option.value}>
                    {option.label}
                  </option>
                ),
              )}
            </ManagedSelect>
          </label>
          <label>
            {t("assignment")}
            <ManagedSelect
              name="driverId"
              defaultValue={params.driverId || ""}
              aria-label={t("assignment")}
            >
              <option value="">{t("all")}</option>
              <option value="unassigned">{t("unassigned")}</option>
              {drivers.map((driver) => (
                <option key={driver.value} value={driver.value}>
                  {driver.label}
                </option>
              ))}
            </ManagedSelect>
          </label>
        </>
      )}
      {kind === "finance" && (
        <label>
          {t("group")}
          <ManagedSelect name="group" defaultValue={params.group || "month"}>
            {choices(["month", "year"], language).map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </ManagedSelect>
        </label>
      )}
      <button className="ghost" type="submit">
        {t("filter")}
      </button>
    </form>
  );
}
type BookingRow = {
  id: string;
  reference: string;
  customerName: string;
  vehicle: string;
  pickup: string;
  destination: string;
  transportationDate: Date;
  status: string;
  vehicleCategory?: { nameKa: string; nameEn: string; nameRu: string } | null;
  preferredDriver?: {
    publicDisplayName: string;
    user: { firstName: string; lastName: string } | null;
    legacyName: string;
  } | null;
  assignedDriver?: {
    legacyName: string;
    user: { firstName: string; lastName: string } | null;
  } | null;
};
export function BookingTable({
  items,
  language,
  area,
}: {
  items: BookingRow[];
  language: Locale;
  area: "driver" | "management";
}) {
  const t = translator(language);
  return items.length ? (
    <div className="platform-table-wrap">
      <table>
        <thead>
          <tr>
            {[
              "reference",
              "vehicle",
              "pickup",
              "destination",
              "transportationDate",
              "status",
              ...(area === "management" ? ["assignment"] : []),
            ].map((key) => (
              <th key={key}>{t(key)}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {items.map((row) => (
            <tr key={row.id}>
              <td>
                <Link href={`/${area}/bookings/${row.id}`}>
                  {row.reference}
                </Link>
                <small>{row.customerName}</small>
              </td>
              <td>
                {row.vehicle}
                {row.vehicleCategory && (
                  <small>
                    {language === "ka"
                      ? row.vehicleCategory.nameKa
                      : language === "ru"
                        ? row.vehicleCategory.nameRu
                        : row.vehicleCategory.nameEn}
                  </small>
                )}
              </td>
              <td>{row.pickup}</td>
              <td>{row.destination}</td>
              <td>{date(row.transportationDate, language)}</td>
              <td>
                <Badge value={row.status} language={language} />
              </td>
              {area === "management" && (
                <td>
                  {row.assignedDriver
                    ? row.assignedDriver.user
                      ? `${row.assignedDriver.user.firstName} ${row.assignedDriver.user.lastName}`
                      : cleanLegacyName(row.assignedDriver.legacyName)
                    : t("unassigned")}
                  {row.preferredDriver && (
                    <small>
                      {t("preferredDriver")}:{" "}
                      {row.preferredDriver.publicDisplayName ||
                        row.preferredDriver.user?.firstName ||
                        row.preferredDriver.legacyName}
                    </small>
                  )}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  ) : (
    <Empty language={language} />
  );
}
export function date(value: Date | string, language: Locale) {
  return new Intl.DateTimeFormat(
    language === "ka" ? "ka-GE" : language === "ru" ? "ru-RU" : "en-GB",
    { dateStyle: "medium", timeZone: "Asia/Tbilisi" },
  ).format(new Date(value));
}
export function BookingInfo({
  booking,
  language,
}: {
  booking: Record<string, unknown>;
  language: Locale;
}) {
  const t = translator(language);
  return (
    <dl className="platform-details">
      {[
        "reference",
        ...bookingFields,
        "internalNotes",
        "cancellationReason",
        "completionDate",
        "createdAt",
        "updatedAt",
      ]
        .filter(
          (key) =>
            booking[key] !== undefined &&
            booking[key] !== null &&
            booking[key] !== "",
        )
        .map((key) => (
          <div key={key}>
            <dt>{t(key === "cancellationReason" ? "reason" : key)}</dt>
            <dd>
              {booking[key] instanceof Date
                ? date(booking[key] as Date, language)
                : String(booking[key])}
            </dd>
          </div>
        ))}
    </dl>
  );
}
export function Metrics({
  values,
  language,
  money = false,
}: {
  values: Record<string, string | number>;
  language: Locale;
  money?: boolean;
}) {
  const t = translator(language);
  return (
    <div className="stats platform-metrics">
      {Object.entries(values).map(([key, value]) => (
        <section className="stat" key={key}>
          <div className="stat-top">
            <span>{t(key)}</span>
            <span className="stat-icon" aria-hidden="true">
              ▦
            </span>
          </div>
          <strong>
            {value}
            {money ? " GEL" : ""}
          </strong>
        </section>
      ))}
    </div>
  );
}
