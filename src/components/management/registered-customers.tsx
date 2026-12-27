import Link from "next/link";
import { ArrowLeft, UserCheck, UserX } from "lucide-react";
import type { Actor } from "@/server/platform/access";
import { hasPermission } from "@/server/platform/access";
import {
  customerAccountDetails,
  listCustomerAccounts,
} from "@/server/management/customer-accounts";
import { translator, type Locale } from "@/lib/platform-i18n";
import { ApiForm, Panel, Pager, date } from "../platform/server-ui";
import { TableToolbar } from "./table-toolbar";
import { QueryControls } from "./query-controls";
import { RecordCount, ViewActions, money, type Params } from "./table-tools";
import { ExpandableRow } from "./expandable-row";
import { RowDetails, ExpandHeader, col } from "./row-details";
import { EditDialog } from "./edit-dialog";
import { DownloadLink } from "./download-link";
import { ColumnToggle } from "./column-toggle";

const BASE = "/management/registered-customers";
const statusTag = { active: "open", inactive: "transit", deleted: "cancelled" };

/** Owner and dispatcher list of self-registered customer accounts. */
export async function RegisteredCustomers({
  language,
  params,
  actor,
}: {
  language: Locale;
  params: Params;
  actor: Actor;
}) {
  const t = translator(language),
    data = await listCustomerAccounts(params),
    query = new URLSearchParams(
      Object.entries(params).filter(
        (e): e is [string, string] => !!e[1] && !/page$/i.test(e[0]),
      ),
    );
  return (
    <Panel title={t("registeredCustomers")} headingHidden>
      <TableToolbar>
        <QueryControls
          base={BASE}
          params={params}
          language={language}
          sorts={["newest", "oldest", "name"]}
          dates={{
            from: "registeredFrom",
            to: "registeredTo",
            label: "registeredAt",
          }}
          selects={[
            {
              name: "status",
              label: "accountStatus",
              options: ["active", "inactive", "deleted"].map((value) => ({
                value,
                label: t("account_" + value),
              })),
            },
            {
              name: "activity",
              label: "bookingActivity",
              options: ["withBookings", "withoutBookings", "recent"].map(
                (value) => ({ value, label: t(value) }),
              ),
            },
          ]}
        />
      </TableToolbar>
      <div className="mg-sheet-bar">
        <RecordCount total={data.total} language={language} />
        <ColumnToggle
          table="registered-customers"
          language={language}
          columns={[
            { key: "contact", label: t("contactColumn") },
            { key: "registered", label: t("registeredAt") },
            { key: "bookings", label: t("totalBookings") },
            { key: "last", label: t("lastBooking") },
          ]}
        />
        <DownloadLink
          href={`/api/management/customer-accounts/export?${query}`}
          label={t("exportFilteredXlsx")}
          language={language}
        />
      </div>
      {data.items.length ? (
        <div
          className="platform-table-wrap mg-sheet"
          data-sheet="registered-customers"
        >
          <table>
            <thead>
              <tr>
                <th>{t("customerName")}</th>
                <th className={col("md")} data-column="contact">
                  {t("phone")} / {t("email")}
                </th>
                <th className={col("lg")} data-column="registered">
                  {t("registeredAt")}
                </th>
                <th className={col("sm")}>{t("accountStatus")}</th>
                <th className={col("md", "numeric")} data-column="bookings">
                  {t("totalBookings")}
                </th>
                <th className={col("lg")} data-column="last">
                  {t("lastBooking")}
                </th>
                <th>{t("actions")}</th>
                <ExpandHeader label={t("details")} />
              </tr>
            </thead>
            <tbody>
              {data.items.map((row) => {
                const status = (
                  <span className={`tag ${statusTag[row.status]}`}>
                    {t("account_" + row.status)}
                  </span>
                );
                return (
                  <ExpandableRow
                    key={row.id}
                    colSpan={8}
                    label={t("details")}
                    details={
                      <RowDetails
                        items={[
                          { label: t("phone"), value: row.phone, level: "md" },
                          { label: t("email"), value: row.email, level: "md" },
                          {
                            label: t("registeredAt"),
                            value: date(row.createdAt, language),
                            level: "lg",
                          },
                          {
                            label: t("accountStatus"),
                            value: status,
                            level: "sm",
                          },
                          {
                            label: t("totalBookings"),
                            value: row.totalBookings,
                            level: "md",
                          },
                          {
                            label: t("lastBooking"),
                            value: row.lastBookingAt
                              ? date(row.lastBookingAt, language)
                              : "—",
                            level: "lg",
                          },
                          {
                            label: t("lastLogin"),
                            value: row.lastLoginAt
                              ? date(row.lastLoginAt, language)
                              : "—",
                          },
                        ]}
                      />
                    }
                  >
                    <td>
                      <Link href={`${BASE}/${row.id}`}>
                        {row.deletedAt
                          ? t("deletedAccount")
                          : `${row.firstName} ${row.lastName}`}
                      </Link>
                    </td>
                    <td className={col("md")} data-column="contact">
                      {row.phone}
                      <small>{row.email}</small>
                    </td>
                    <td className={col("lg")} data-column="registered">
                      {date(row.createdAt, language)}
                    </td>
                    <td className={col("sm")}>{status}</td>
                    <td className={col("md", "numeric")} data-column="bookings">
                      {row.totalBookings}
                    </td>
                    <td className={col("lg")} data-column="last">
                      {row.lastBookingAt
                        ? date(row.lastBookingAt, language)
                        : "—"}
                    </td>
                    <td>
                      <ViewActions
                        href={`${BASE}/${row.id}`}
                        language={language}
                        edit={
                          !row.deletedAt &&
                          hasPermission(actor, "CUSTOMER_ACCOUNT_WRITE")
                        }
                      />
                    </td>
                  </ExpandableRow>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="empty">
          {Object.keys(params).some((k) => k !== "sort")
            ? t("noMatchingRecords")
            : t("noRegisteredCustomers")}
        </p>
      )}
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

/** One registered customer: profile, status, bookings and account history. */
export async function RegisteredCustomerDetails({
  id,
  language,
  actor,
}: {
  id: string;
  language: Locale;
  actor: Actor;
}) {
  const t = translator(language),
    row = await customerAccountDetails(id),
    canWrite = hasPermission(actor, "CUSTOMER_ACCOUNT_WRITE") && !row.deletedAt,
    name = (r: { nameKa: string; nameEn: string; nameRu: string }) =>
      language === "ka" ? r.nameKa : language === "ru" ? r.nameRu : r.nameEn;
  return (
    <>
      <Link className="ghost mg-back" href={BASE}>
        <ArrowLeft size={16} aria-hidden /> {t("registeredCustomers")}
      </Link>
      <Panel
        title={
          row.deletedAt
            ? t("deletedAccount")
            : `${row.firstName} ${row.lastName}`
        }
      >
        <dl className="platform-details">
          <div>
            <dt>{t("accountStatus")}</dt>
            <dd>
              <span
                className={`tag ${statusTag[row.status as keyof typeof statusTag]}`}
              >
                {t("account_" + row.status)}
              </span>
            </dd>
          </div>
          <div>
            <dt>{t("phone")}</dt>
            <dd>{row.deletedAt ? "—" : row.phone}</dd>
          </div>
          <div>
            <dt>{t("email")}</dt>
            <dd>{row.deletedAt ? "—" : row.email}</dd>
          </div>
          <div>
            <dt>{t("registeredAt")}</dt>
            <dd>{date(row.createdAt, language)}</dd>
          </div>
          <div>
            <dt>{t("lastLogin")}</dt>
            <dd>{row.lastLoginAt ? date(row.lastLoginAt, language) : "—"}</dd>
          </div>
          <div>
            <dt>{t("totalBookings")}</dt>
            <dd>{row.totalBookings}</dd>
          </div>
          <div>
            <dt>{t("lastBooking")}</dt>
            <dd>
              {row.lastBookingAt ? date(row.lastBookingAt, language) : "—"}
            </dd>
          </div>
          {row.deletedAt && (
            <div>
              <dt>{t("deletedAt")}</dt>
              <dd>{date(row.deletedAt, language)}</dd>
            </div>
          )}
        </dl>
        {canWrite && (
          <div className="mg-actions mg-account-actions">
            <EditDialog title={t("editCustomer")} language={language}>
              <ApiForm
                endpoint={`/api/management/customer-accounts/${row.id}`}
                method="PATCH"
                language={language}
                confirmation
                hidden={{
                  updatedAt: row.updatedAt.toISOString(),
                  confirmed: true,
                }}
                fields={[
                  { name: "firstName", value: row.firstName, max: 80 },
                  { name: "lastName", value: row.lastName, max: 80 },
                  { name: "phone", type: "tel", value: row.phone, max: 30 },
                  { name: "email", type: "email", value: row.email, max: 254 },
                ]}
              />
            </EditDialog>
            <EditDialog
              title={t(row.isActive ? "deactivateAccount" : "activateAccount")}
              language={language}
            >
              <p>
                {t(
                  row.isActive
                    ? "deactivateAccountNotice"
                    : "activateAccountNotice",
                )}
              </p>
              <ApiForm
                endpoint={`/api/management/customer-accounts/${row.id}/status`}
                language={language}
                confirmation
                label={row.isActive ? "deactivateAccount" : "activateAccount"}
                hidden={{ isActive: !row.isActive, confirmed: true }}
              />
            </EditDialog>
            <EditDialog
              destructive
              title={t("deleteAccount")}
              language={language}
            >
              <p>{t("deleteAccountNotice")}</p>
              <ApiForm
                endpoint={`/api/management/customer-accounts/${row.id}`}
                method="DELETE"
                language={language}
                confirmation
                label="deleteAccount"
                hidden={{ confirmed: true }}
                redirectTo={BASE}
              />
            </EditDialog>
            <span className="mg-account-state">
              {row.isActive ? (
                <UserCheck size={16} aria-hidden />
              ) : (
                <UserX size={16} aria-hidden />
              )}
            </span>
          </div>
        )}
      </Panel>
      <Panel title={t("bookings")}>
        {row.bookings.length ? (
          <div className="platform-table-wrap mg-sheet">
            <table>
              <thead>
                <tr>
                  <th>{t("reference")}</th>
                  <th className={col("md")}>{t("serviceId")}</th>
                  <th className={col("sm")}>{t("createdAt")}</th>
                  <th>{t("status")}</th>
                  <th className="numeric">{t("price")}</th>
                </tr>
              </thead>
              <tbody>
                {row.bookings.map((b) => (
                  <tr key={b.id}>
                    <td>
                      {hasPermission(actor, "BOOKING_READ") ? (
                        <Link href={`/management/bookings/${b.id}`}>
                          {b.reference}
                        </Link>
                      ) : (
                        b.reference
                      )}
                    </td>
                    <td className={col("md")}>
                      {b.service ? name(b.service) : "—"}
                    </td>
                    <td className={col("sm")}>{date(b.createdAt, language)}</td>
                    <td>
                      <span className="tag">{t(b.status)}</span>
                    </td>
                    <td className="numeric">
                      {b.priceSnapshot
                        ? money(b.priceSnapshot, language)
                        : t("priceAssistance")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="empty">{t("noOrdersYet")}</p>
        )}
      </Panel>
      <Panel title={t("accountHistory")}>
        {row.history.length ? (
          <ul className="mg-history">
            {row.history.map((h) => (
              <li key={h.id}>
                <time>{date(h.createdAt, language)}</time> · {t(h.action)}
                {h.actor && h.actor.role !== "CUSTOMER"
                  ? ` · ${h.actor.firstName} ${h.actor.lastName}`
                  : ""}
              </li>
            ))}
          </ul>
        ) : (
          <p className="empty">{t("empty")}</p>
        )}
      </Panel>
    </>
  );
}
