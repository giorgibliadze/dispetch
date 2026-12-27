import { GlobalPeriodSelector } from "./global-period-selector";
import { FilterChips } from "./filter-chips";
import { analyticsPeriod } from "@/lib/analytics-period";
import { requireRoles } from "@/server/platform/access";
import Link from "next/link";
import { Prisma } from "@prisma/client";
import {
  managementReport,
  type StatRow,
  type PeriodRow,
} from "@/server/management/reports";
import { translator, type Locale } from "@/lib/platform-i18n";
import {
  Metrics,
  Panel,
  Badge,
  Pager,
  date,
  Empty,
} from "../platform/server-ui";
import { RecordCount, money, queryHref, type Params } from "./table-tools";
import { BookingActions } from "../business/booking-actions";
import { ExpandableRow } from "./expandable-row";
import { RowDetails, ExpandHeader, col } from "./row-details";
import { Exports } from "../business/exports";
import { shareOf } from "@/lib/analytics-format";
const name = (
  r: { nameKa: string; nameEn: string; nameRu: string },
  l: Locale,
) => (l === "ka" ? r.nameKa : l === "ru" ? r.nameRu : r.nameEn);
export async function ReportFilters({
  params,
  language,
  base,
}: {
  params: Params;
  language: Locale;
  base: string;
  financial?: boolean;
}) {
  await requireRoles("OWNER", "DISPATCHER");
  const p = analyticsPeriod(params);
  return (
    <>
      <GlobalPeriodSelector
        params={params}
        language={language}
        base={base}
        from={p.from}
        to={p.to}
      />
      <FilterChips
        params={params}
        language={language}
        base={base}
        exclude={["from", "to", "month", "year"]}
      />
    </>
  );
}
function PeriodTable({
  rows,
  language,
  title,
}: {
  rows: PeriodRow[];
  language: Locale;
  title: string;
}) {
  const t = translator(language),
    total = (k: "gross" | "commission" | "payout") =>
      rows.reduce((s, r) => s.add(r[k]), new Prisma.Decimal(0)).toFixed(2),
    max = Math.max(1, ...rows.map((r) => Number(r.gross)));
  return (
    <Panel title={title}>
      <div className="mg-chart">
        {rows
          .slice(0, 12)
          .reverse()
          .map((r) => (
            <div className="mg-chart-row" key={r.period}>
              <span>{r.period}</span>
              <div
                className="mg-progress"
                aria-label={`${t("completedValue")}: ${money(r.gross, language)}; ${t("earnedCommission")}: ${money(r.commission, language)}`}
              >
                <span
                  className="company"
                  style={{ width: `${(Number(r.commission) / max) * 100}%` }}
                />
                <span
                  className="driver"
                  style={{ width: `${(Number(r.payout) / max) * 100}%` }}
                />
              </div>
              <span className="numeric">{money(r.gross, language)}</span>
            </div>
          ))}
      </div>
      <div className="platform-table-wrap">
        <table>
          <thead>
            <tr>
              <th>{t("period")}</th>
              <th className="numeric">{t("COMPLETED")}</th>
              <th className={col("sm", "numeric")}>{t("completedValue")}</th>
              <th className={col("md", "numeric")}>{t("earnedCommission")}</th>
              <th className={col("md", "numeric")}>{t("driverPayouts")}</th>
              <ExpandHeader label={t("details")} level="md" />
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <ExpandableRow
                key={r.period}
                colSpan={6}
                level="md"
                label={t("details")}
                details={
                  <RowDetails
                    items={[
                      {
                        label: t("completedValue"),
                        value: money(r.gross, language),
                        level: "sm",
                      },
                      {
                        label: t("earnedCommission"),
                        value: money(r.commission, language),
                        level: "md",
                      },
                      {
                        label: t("driverPayouts"),
                        value: money(r.payout, language),
                        level: "md",
                      },
                    ]}
                  />
                }
              >
                <td>{r.period}</td>
                <td className="numeric">{r.completed}</td>
                <td className={col("sm", "numeric")}>
                  {money(r.gross, language)}
                </td>
                <td className={col("md", "numeric")}>
                  {money(r.commission, language)}
                </td>
                <td className={col("md", "numeric")}>
                  {money(r.payout, language)}
                </td>
              </ExpandableRow>
            ))}
          </tbody>
          <tfoot>
            <ExpandableRow
              colSpan={6}
              level="md"
              label={t("details")}
              details={
                <RowDetails
                  items={[
                    {
                      label: t("completedValue"),
                      value: money(total("gross"), language),
                      level: "sm",
                    },
                    {
                      label: t("earnedCommission"),
                      value: money(total("commission"), language),
                      level: "md",
                    },
                    {
                      label: t("driverPayouts"),
                      value: money(total("payout"), language),
                      level: "md",
                    },
                  ]}
                />
              }
            >
              <th>{t("total")}</th>
              <td className="numeric">
                {rows.reduce((s, r) => s + r.completed, 0)}
              </td>
              <td className={col("sm", "numeric")}>
                {money(total("gross"), language)}
              </td>
              <td className={col("md", "numeric")}>
                {money(total("commission"), language)}
              </td>
              <td className={col("md", "numeric")}>
                {money(total("payout"), language)}
              </td>
            </ExpandableRow>
          </tfoot>
        </table>
      </div>
      {!rows.length && <Empty language={language} />}
    </Panel>
  );
}
function DimensionTable({
  rows,
  kind,
  language,
  params,
  totalCompleted,
  from,
  to,
  basis,
}: {
  rows: StatRow[];
  kind: string;
  language: Locale;
  params: Params;
  totalCompleted: number;
  from?: string;
  to?: string;
  basis: string;
}) {
  const t = translator(language),
    title =
      kind === "drivers"
        ? "driverPerformance"
        : kind === "services"
          ? "servicePerformance"
          : "categoryPerformance",
    key =
      kind === "drivers"
        ? "driverId"
        : kind === "services"
          ? "serviceId"
          : "vehicleCategoryId",
    pageKey = kind + "Page",
    page = Math.max(1, Number(params[pageKey]) || 1),
    pages = Math.max(1, Math.ceil((rows[0]?._records ?? 0) / 50)),
    items = rows;
  const sum = (k: "gross" | "commission" | "payout") =>
    rows[0]?.[("_" + k) as "_gross" | "_commission" | "_payout"] ?? "0.00";
  return (
    <Panel title={t(title)}>
      <RecordCount total={rows[0]?._records ?? 0} language={language} />
      <div className="platform-table-wrap">
        <table>
          <thead>
            <tr>
              <th>{t(kind)}</th>
              <th className="numeric">{t("bookings")}</th>
              <th className={col("sm", "numeric")}>{t("COMPLETED")}</th>
              <th className={col("md", "numeric")}>{t("IN_PROGRESS")}</th>
              <th className={col("md", "numeric mg-rate")}>
                {t(kind === "drivers" ? "completionRate" : "percentage")}
              </th>
              <th className={col("md", "numeric")}>{t("completedValue")}</th>
              <ExpandHeader label={t("details")} />
            </tr>
          </thead>
          <tbody>
            {items.map((r) => {
              const rate =
                kind === "drivers"
                  ? r.total
                    ? (r.completed / r.total) * 100
                    : 0
                  : totalCompleted
                    ? (r.completed / totalCompleted) * 100
                    : 0;
              return (
                <ExpandableRow
                  key={r.id}
                  colSpan={7}
                  label={t("details")}
                  details={
                    <RowDetails
                      items={[
                        {
                          label: t("COMPLETED"),
                          value: r.completed,
                          level: "sm",
                        },
                        {
                          label: t("IN_PROGRESS"),
                          value: r.ongoing,
                          level: "md",
                        },
                        {
                          label: t(
                            kind === "drivers"
                              ? "completionRate"
                              : "percentage",
                          ),
                          value: `${rate.toFixed(1)}%`,
                          level: "md",
                        },
                        {
                          label: t("completedValue"),
                          value: money(r.gross, language),
                          level: "md",
                        },
                        { label: t("CANCELLED"), value: r.cancelled },
                        {
                          label: t("earnedCommission"),
                          value: money(r.commission, language),
                        },
                        {
                          label: t("driverPayouts"),
                          value: money(r.payout, language),
                        },
                        ...(kind === "drivers"
                          ? [
                              {
                                label: t("payoutStatus"),
                                value: new Prisma.Decimal(r.unpaid).gt(0)
                                  ? `${t("UNPAID")} · ${money(r.unpaid, language)}`
                                  : t("PAID"),
                              },
                            ]
                          : []),
                      ]}
                    />
                  }
                >
                  <td>
                    <Link
                      href={
                        kind === "drivers" && r.id !== "__none__"
                          ? `/management/drivers/${r.id}`
                          : queryHref("/management/bookings", {
                              ...params,
                              archived: "all",
                              preset: undefined,
                              basis: undefined,
                              sort: undefined,
                              page: undefined,
                              categoryId: undefined,
                              from: basis === "scheduled" ? from : undefined,
                              to: basis === "scheduled" ? to : undefined,
                              createdFrom:
                                basis === "created" ? from : undefined,
                              createdTo: basis === "created" ? to : undefined,
                              completedFrom:
                                basis === "completed" ? from : undefined,
                              completedTo:
                                basis === "completed" ? to : undefined,
                              [key]: r.id === "__none__" ? "unassigned" : r.id,
                            })
                      }
                    >
                      {name(r, language)}
                    </Link>
                  </td>
                  <td className="numeric">{r.total}</td>
                  <td className={col("sm", "numeric")}>{r.completed}</td>
                  <td className={col("md", "numeric")}>{r.ongoing}</td>
                  <td className={col("md", "numeric mg-rate")}>
                    {rate.toFixed(1)}%
                    <div className="mg-progress" aria-hidden="true">
                      <span
                        className="completed"
                        style={{ width: `${rate}%` }}
                      />
                    </div>
                  </td>
                  <td className={col("md", "numeric")}>
                    {money(r.gross, language)}
                  </td>
                </ExpandableRow>
              );
            })}
          </tbody>
          <tfoot>
            <ExpandableRow
              colSpan={7}
              label={t("details")}
              details={
                <RowDetails
                  items={[
                    {
                      label: t("COMPLETED"),
                      value: rows[0]?._completed ?? 0,
                      level: "sm",
                    },
                    {
                      label: t("IN_PROGRESS"),
                      value: rows[0]?._ongoing ?? 0,
                      level: "md",
                    },
                    {
                      label: t("completedValue"),
                      value: money(sum("gross"), language),
                      level: "md",
                    },
                    { label: t("CANCELLED"), value: rows[0]?._cancelled ?? 0 },
                    {
                      label: t("earnedCommission"),
                      value: money(sum("commission"), language),
                    },
                    {
                      label: t("driverPayouts"),
                      value: money(sum("payout"), language),
                    },
                  ]}
                />
              }
            >
              <th>{t("total")}</th>
              <td className="numeric">{rows[0]?._total ?? 0}</td>
              <td className={col("sm", "numeric")}>
                {rows[0]?._completed ?? 0}
              </td>
              <td className={col("md", "numeric")}>{rows[0]?._ongoing ?? 0}</td>
              <td className={col("md", "numeric")}>—</td>
              <td className={col("md", "numeric")}>
                {money(sum("gross"), language)}
              </td>
            </ExpandableRow>
          </tfoot>
        </table>
      </div>
      <nav className="platform-pagination" aria-label={t(title)}>
        {page > 1 && (
          <Link href={queryHref("", params, { [pageKey]: String(page - 1) })}>
            {t("previous")}
          </Link>
        )}
        <span>
          {page} / {pages}
        </span>
        {page < pages && (
          <Link href={queryHref("", params, { [pageKey]: String(page + 1) })}>
            {t("next")}
          </Link>
        )}
      </nav>
    </Panel>
  );
}
export async function ManagementReport({
  language,
  params,
  mode = "dashboard",
  canCreate = false,
}: {
  language: Locale;
  params: Params;
  mode?: "dashboard" | "finance" | "analytics";
  canCreate?: boolean;
}) {
  const period = analyticsPeriod(params);
  const d = await managementReport({
      ...params,
      from: period.from,
      to: period.to,
    }),
    t = translator(language),
    shareText = (...args: Parameters<typeof shareOf>) => {
      const v = shareOf(...args);
      return v === null ? "—" : `${v}%`;
    },
    f = d.financial,
    companyPct = f ? shareOf(f.totals.commission, f.totals.gross) : null,
    driverPct = f ? shareOf(f.totals.payout, f.totals.gross) : null,
    total = d.statuses.reduce((s, r) => s + r.count, 0),
    value = d.statuses.reduce((s, r) => s.add(r.value), new Prisma.Decimal(0)),
    recognized = d.statuses.reduce(
      (s, r) => s.add(r.recognized),
      new Prisma.Decimal(0),
    ),
    base = "/management/" + mode;
  return (
    <>
      <ReportFilters
        params={params}
        language={language}
        base={base}
        financial={mode === "finance"}
      />
      {mode === "dashboard" && (
        <Panel title={t("quickActions")}>
          <div className="mg-actions">
            {canCreate && (
              <Link className="primary" href="/management/bookings/new">
                {t("new")}
              </Link>
            )}
            {f &&
              [
                ["drivers", "drivers"],
                ["users", "employees"],
                ["customers", "customers"],
                ["vehicle-categories", "vehicleCategories"],
                ["prices", "fixedPrices"],
              ].map(([path, key]) => (
                <Link key={path} className="ghost" href={"/management/" + path}>
                  {t(key)}
                </Link>
              ))}
          </div>
        </Panel>
      )}
      {mode !== "finance" && (
        <>
          <Metrics
            language={language}
            values={{
              bookings: total,
              COMPLETED:
                d.statuses.find((r) => r.status === "COMPLETED")?.count ?? 0,
              IN_PROGRESS:
                d.statuses.find((r) => r.status === "IN_PROGRESS")?.count ?? 0,
              CANCELLED:
                d.statuses.find((r) => r.status === "CANCELLED")?.count ?? 0,
              unassigned: d.unassigned,
              drivers: d.drivers.reduce((sum, r) => sum + r.count, 0),
              ...Object.fromEntries(
                d.drivers.map((r) => [r.availability, r.count]),
              ),
              ...(f ? { customers: d.customers } : {}),
            }}
          />
          <Panel title={t("distribution")}>
            <div className="mg-progress" aria-label={t("distribution")}>
              {["COMPLETED", "IN_PROGRESS", "CANCELLED"].map((status) => (
                <span
                  key={status}
                  className={
                    status === "COMPLETED"
                      ? "completed"
                      : status === "IN_PROGRESS"
                        ? "in-progress"
                        : "cancelled"
                  }
                  style={{
                    width: `${total ? ((d.statuses.find((r) => r.status === status)?.count ?? 0) / total) * 100 : 0}%`,
                  }}
                />
              ))}
            </div>
            <div className="platform-table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>{t("status")}</th>
                    <th className="numeric">{t("bookings")}</th>
                    <th className={col("sm", "numeric")}>{t("percentage")}</th>
                    <th className={col("sm", "numeric")}>
                      {t("bookingValue")}
                    </th>
                    {f && (
                      <th className={col("md", "numeric")}>
                        {t("recognizedRevenue")}
                      </th>
                    )}
                    <th className={col("md")}>{t("actions")}</th>
                    <ExpandHeader
                      label={t("details")}
                      level={f ? "md" : "sm"}
                    />
                  </tr>
                </thead>
                <tbody>
                  {["COMPLETED", "IN_PROGRESS", "CANCELLED"].map((status) => {
                    const r = d.statuses.find((r) => r.status === status),
                      url = queryHref("/management/bookings", {
                        archived: "all",
                        status,
                        ...(d.filters.basis === "created"
                          ? {
                              createdFrom: d.filters.from,
                              createdTo: d.filters.to,
                            }
                          : d.filters.basis === "completed"
                            ? {
                                completedFrom: d.filters.from,
                                completedTo: d.filters.to,
                              }
                            : { from: d.filters.from, to: d.filters.to }),
                        driverId: d.filters.driverId,
                        serviceId: d.filters.serviceId,
                        vehicleCategoryId: d.filters.categoryId,
                        q: d.filters.q,
                      });
                    return (
                      <ExpandableRow
                        key={status}
                        href={url}
                        colSpan={f ? 7 : 6}
                        level={f ? "md" : "sm"}
                        label={t("details")}
                        details={
                          <RowDetails
                            items={[
                              {
                                label: t("percentage"),
                                value: `${(total
                                  ? ((r?.count ?? 0) / total) * 100
                                  : 0
                                ).toFixed(1)}%`,
                                level: "sm",
                              },
                              {
                                label: t("bookingValue"),
                                value: money(r?.value ?? "0", language),
                                level: "sm",
                              },
                              ...(f
                                ? [
                                    {
                                      label: t("recognizedRevenue"),
                                      value: money(
                                        r?.recognized ?? "0",
                                        language,
                                      ),
                                      level: "md" as const,
                                    },
                                  ]
                                : []),
                            ]}
                          />
                        }
                      >
                        <td>
                          <Link href={url}>
                            <Badge value={status} language={language} />
                          </Link>
                        </td>
                        <td className="numeric">
                          <Link href={url}>{r?.count ?? 0}</Link>
                        </td>
                        <td className={col("sm", "numeric")}>
                          {(total
                            ? ((r?.count ?? 0) / total) * 100
                            : 0
                          ).toFixed(1)}
                          %
                        </td>
                        <td className={col("sm", "numeric")}>
                          {money(r?.value ?? "0", language)}
                        </td>
                        {f && (
                          <td className={col("md", "numeric")}>
                            {money(r?.recognized ?? "0", language)}
                          </td>
                        )}
                        <td className={col("md")}>
                          <Link className="ghost" href={url}>
                            {t("view")}
                          </Link>
                        </td>
                      </ExpandableRow>
                    );
                  })}
                </tbody>
                <tfoot>
                  <ExpandableRow
                    colSpan={f ? 7 : 6}
                    level={f ? "md" : "sm"}
                    label={t("details")}
                    details={
                      <RowDetails
                        items={[
                          {
                            label: t("percentage"),
                            value: `${total ? "100.0" : "0.0"}%`,
                            level: "sm",
                          },
                          {
                            label: t("bookingValue"),
                            value: money(value.toFixed(2), language),
                            level: "sm",
                          },
                          ...(f
                            ? [
                                {
                                  label: t("recognizedRevenue"),
                                  value: money(recognized.toFixed(2), language),
                                  level: "md" as const,
                                },
                              ]
                            : []),
                        ]}
                      />
                    }
                  >
                    <th>{t("total")}</th>
                    <td className="numeric">{total}</td>
                    <td className={col("sm", "numeric")}>
                      {total ? "100.0" : "0.0"}%
                    </td>
                    <td className={col("sm", "numeric")}>
                      {money(value.toFixed(2), language)}
                    </td>
                    {f && (
                      <td className={col("md", "numeric")}>
                        {money(recognized.toFixed(2), language)}
                      </td>
                    )}
                    <td className={col("md")} />
                  </ExpandableRow>
                </tfoot>
              </table>
            </div>
          </Panel>
        </>
      )}
      {f && (
        <>
          <Panel title={t("completedValue")}>
            <div className="mg-gross">{money(f.totals.gross, language)}</div>
            <div
              className="mg-progress mg-split platform-charts"
              role="img"
              aria-label={`${t("companyShare")} · ${shareText(f.totals.commission, f.totals.gross)}, ${t("driverShare")} · ${shareText(f.totals.payout, f.totals.gross)}`}
            >
              <span
                className="company"
                style={{ width: `${companyPct ?? 0}%` }}
              />
              <span
                className="driver"
                style={{ width: `${driverPct ?? 0}%` }}
              />
            </div>
            <div className="mg-split-labels">
              <div>
                {t("companyShare")} ·{" "}
                {shareText(f.totals.commission, f.totals.gross)}
                <strong>{money(f.totals.commission, language)}</strong>
              </div>
              <div>
                {t("driverShare")} ·{" "}
                {shareText(f.totals.payout, f.totals.gross)}
                <strong>{money(f.totals.payout, language)}</strong>
              </div>
            </div>
            <p className="note">{t("notNetProfit")}</p>
          </Panel>
          <Metrics
            language={language}
            money
            values={{
              additionalExpenses: f.expenses,
              earnedNetProfit: f.net,
              ongoingValue:
                d.statuses.find((r) => r.status === "IN_PROGRESS")?.value ??
                "0.00",
            }}
          />
          {f.missing > 0 && (
            <p className="note" role="status">
              {t("priceMissing")} ({f.missing})
            </p>
          )}
          {mode !== "dashboard" && (
            <Panel title={t("completedTransactions")}>
              <RecordCount language={language} total={f.total} />
              <Exports
                dataset="finance"
                language={language}
                params={{
                  ...params,
                  from: d.filters.from,
                  to: d.filters.to,
                  report: "completed",
                }}
              />
              <div className="platform-table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>
                        {t("reference")} / {t("completionDate")}
                      </th>
                      <th className={col("lg")}>{t("customerName")}</th>
                      <th className={col("md")}>
                        {t("drivers")} / {t("serviceId")}
                      </th>
                      <th className="numeric">{t("completedValue")}</th>
                      <th className={col("lg")}>{t("payoutStatus")}</th>
                      <th className={col("sm")}>{t("actions")}</th>
                      <ExpandHeader label={t("details")} />
                    </tr>
                  </thead>
                  <tbody>
                    {f.ledger.map((r) => (
                      <ExpandableRow
                        key={r.id}
                        colSpan={7}
                        label={t("details")}
                        details={
                          <RowDetails
                            items={[
                              {
                                label: t("customerName"),
                                value: r.customerName,
                                level: "lg",
                              },
                              {
                                label: `${t("drivers")} / ${t("serviceId")}`,
                                value: `${
                                  r.assignedDriver?.user
                                    ? `${r.assignedDriver.user.firstName} ${r.assignedDriver.user.lastName}`
                                    : (r.assignedDriver?.legacyName ?? "—")
                                } · ${r.service ? name(r.service, language) : "—"}`,
                                level: "md",
                              },
                              {
                                label: t("payoutStatus"),
                                value: t(r.payoutPaid ? "PAID" : "UNPAID"),
                                level: "lg",
                              },
                              {
                                label: t("actions"),
                                value: (
                                  <BookingActions
                                    id={r.id}
                                    completed
                                    owner
                                    version={r.version}
                                    language={language}
                                  />
                                ),
                                level: "sm",
                              },
                              {
                                label: t("commissionRate"),
                                value: shareText(r.commission, r.gross),
                              },
                              {
                                label: t("earnedCommission"),
                                value: money(r.commission, language),
                              },
                              {
                                label: t("driverPayouts"),
                                value: money(r.payout, language),
                              },
                              {
                                label: t("customerPayment"),
                                value: (
                                  <Badge value="PAID" language={language} />
                                ),
                              },
                            ]}
                          />
                        }
                      >
                        <td>
                          <Link href={"/management/bookings/" + r.id}>
                            {r.reference}
                          </Link>
                          <small>
                            {r.completionDate
                              ? date(r.completionDate, language)
                              : "—"}
                          </small>
                        </td>
                        <td className={col("lg")}>{r.customerName}</td>
                        <td className={col("md")}>
                          {r.assignedDriver?.user
                            ? `${r.assignedDriver.user.firstName} ${r.assignedDriver.user.lastName}`
                            : (r.assignedDriver?.legacyName ?? "—")}
                          <small>
                            {r.service ? name(r.service, language) : "—"}
                          </small>
                        </td>
                        <td className="numeric">{money(r.gross, language)}</td>
                        <td className={col("lg")}>
                          {t(r.payoutPaid ? "PAID" : "UNPAID")}
                        </td>
                        <td className={col("sm")}>
                          <BookingActions
                            id={r.id}
                            completed
                            owner
                            version={r.version}
                            language={language}
                          />
                        </td>
                      </ExpandableRow>
                    ))}
                  </tbody>
                  <tfoot>
                    <ExpandableRow
                      colSpan={7}
                      label={t("details")}
                      details={
                        <RowDetails
                          items={[
                            {
                              label: t("commissionRate"),
                              value: shareText(
                                f.totals.commission,
                                f.totals.gross,
                              ),
                            },
                            {
                              label: t("earnedCommission"),
                              value: money(f.totals.commission, language),
                            },
                            {
                              label: t("driverPayouts"),
                              value: money(f.totals.payout, language),
                            },
                          ]}
                        />
                      }
                    >
                      <th>{t("total")}</th>
                      <td className={col("lg")} />
                      <td className={col("md")} />
                      <td className="numeric">
                        {money(f.totals.gross, language)}
                      </td>
                      <td className={col("lg")} />
                      <td className={col("sm")} />
                    </ExpandableRow>
                  </tfoot>
                </table>
              </div>
              {!f.ledger.length && <Empty language={language} />}
              <Pager
                page={d.filters.page}
                pages={Math.max(1, Math.ceil(f.total / 50))}
                params={params}
                language={language}
              />
            </Panel>
          )}
          {f.dimensions.map(({ kind, rows }) => (
            <DimensionTable
              key={kind}
              kind={kind}
              rows={rows}
              language={language}
              params={params}
              totalCompleted={
                total
                  ? (d.statuses.find((r) => r.status === "COMPLETED")?.count ??
                    0)
                  : 0
              }
              from={d.filters.from}
              to={d.filters.to}
              basis={d.filters.basis}
            />
          ))}
          <PeriodTable
            rows={f.periods}
            language={language}
            title={t("dailyStatistics")}
          />
          <PeriodTable
            rows={f.monthly}
            language={language}
            title={t("monthlyStatistics")}
          />
        </>
      )}
    </>
  );
}
