import { AnalyticsKpis } from "./kpi-overview";
import { Badge } from "../platform/server-ui";
import { ExpandableRow } from "../management/expandable-row";
import {
  RowDetails,
  ExpandHeader,
  col,
  type DisclosureLevel,
  type Breakpoint,
} from "../management/row-details";
import { Prisma } from "@prisma/client";
import type { ReactNode } from "react";
import Link from "next/link";
import Image from "next/image";
import { UserRound } from "lucide-react";
import { analyticsData, type Dimension } from "@/server/analytics/data";
import { translator, type Locale } from "@/lib/platform-i18n";
import { gel, percent, shareOf, statusKeys } from "@/lib/analytics-format";
import { ListPagination } from "../management/list-pagination";
import { FilterChips } from "../management/filter-chips";
import { ManagedSelect } from "../ui/managed-select";
import type { Params } from "../management/table-tools";
import {
  FinancialTrendChart,
  BookingTrendChart,
  BookingStatusDonut,
  BookingDemandHeatmap,
} from "./lazy-charts";
export function AnalyticsCard({
  title,
  children,
  id,
}: {
  title: string;
  children: ReactNode;
  id?: string;
}) {
  return (
    <section className="analytics-card" id={id}>
      <h2>{title}</h2>
      {children}
    </section>
  );
}
export function StatisticsTable({
  headers,
  children,
  footer,
  hide = [],
  expand,
  expandLabel = "",
}: {
  headers: ReactNode[];
  children: ReactNode;
  footer?: ReactNode;
  // Per column: width at which the column moves into the row's detail view.
  hide?: (Breakpoint | undefined)[];
  expand?: DisclosureLevel;
  expandLabel?: string;
}) {
  return (
    <div className="platform-table-wrap analytics-statistics">
      <table>
        <thead>
          <tr>
            {headers.map((h, i) => (
              <th key={i} className={col(hide[i], i ? "numeric" : "")}>
                {h}
              </th>
            ))}
            {expand && <ExpandHeader label={expandLabel} level={expand} />}
          </tr>
        </thead>
        <tbody>{children}</tbody>
        {footer && <tfoot>{footer}</tfoot>}
      </table>
    </div>
  );
}
function HorizontalRankingChart({
  rows,
  language,
  total,
  href,
}: {
  rows: Dimension[];
  language: Locale;
  total: number;
  href: (id: string) => string;
}) {
  const max = Math.max(1, ...rows.map((r) => r.completed));
  return (
    <div className="analytics-rankings">
      {rows.map((r) => (
        <Link key={r.id} href={href(r.id)} className="analytics-ranking">
          <span>
            {
              r[
                language === "ka"
                  ? "nameKa"
                  : language === "ru"
                    ? "nameRu"
                    : "nameEn"
              ]
            }
          </span>
          <b>
            {r.completed} <small>({total ? r.percentage : "0"}%)</small>
          </b>
          <div className="analytics-track">
            <span style={{ width: `${(r.completed / max) * 100}%` }} />
          </div>
        </Link>
      ))}
    </div>
  );
}
export async function AnalyticsDashboard({
  language,
  params,
}: {
  language: Locale;
  params: Params;
}) {
  const d = await analyticsData(params),
    t = translator(language),
    p = d.period,
    base = "/management/analytics",
    format = (n: string | null) => gel(n, language);
  const href = (patch: Params = {}, completed = false) => {
    const q = new URLSearchParams({ archived: "all" });
    for (const [k, v] of Object.entries(d.filters))
      if (
        typeof v === "string" &&
        v &&
        ["driverId", "serviceId", "categoryId", "q"].includes(k)
      )
        q.set(k === "categoryId" ? "vehicleCategoryId" : k, v);
    q.set(completed ? "completedFrom" : "createdFrom", p.from);
    q.set(completed ? "completedTo" : "createdTo", p.to);
    if (completed) q.set("status", "COMPLETED");
    for (const [k, v] of Object.entries(patch)) if (v) q.set(k, v);
    return "/management/bookings?" + q;
  };
  const dimensionHref = (kind: string, id: string) =>
    href(
      {
        [kind === "drivers"
          ? "driverId"
          : kind === "categories"
            ? "vehicleCategoryId"
            : "serviceId"]: id === "__none__" ? "unassigned" : id,
      },
      true,
    );
  const pagination = (
    rows: { records: number }[],
    key: string,
    page: number,
  ) => {
    const total = rows[0]?.records ?? 0;
    return (
      <ListPagination
        language={language}
        params={params}
        base={base}
        page={page}
        pages={Math.max(1, Math.ceil(total / 50))}
        total={total}
        pageKey={key}
      />
    );
  };
  const sortHeader = (label: string, sort: string) => {
    const query = new URLSearchParams();
    for (const [k, v] of Object.entries(params))
      if (v && k !== "page" && !k.endsWith("Page")) query.set(k, v);
    query.set("rankSort", sort);
    return (
      <Link href={base + "?" + query} prefetch={false}>
        {t(label)} {d.filters.rankSort === sort ? "↓" : ""}
      </Link>
    );
  };
  const dimensionTable = (
    rows: Dimension[],
    kind: "drivers" | "categories" | "services",
  ) => (
    <>
      <StatisticsTable
        headers={[
          t(kind),
          t("requests"),
          sortHeader("completed", "count"),
          t("ongoing"),
          t("completionRate"),
          sortHeader("gross", "value"),
        ]}
        hide={[undefined, undefined, "sm", "md", "md", "md"]}
        expand="always"
        expandLabel={t("details")}
        footer={
          <ExpandableRow
            colSpan={7}
            label={t("details")}
            details={
              <RowDetails
                items={[
                  {
                    label: t("completed"),
                    value: rows[0]?.totalCompleted ?? 0,
                    level: "sm",
                  },
                  {
                    label: t("ongoing"),
                    value: rows[0]?.totalOngoing ?? 0,
                    level: "md",
                  },
                  {
                    label: t("gross"),
                    value: format(rows[0]?.totalGross ?? "0"),
                    level: "md",
                  },
                  {
                    label: t("cancelled"),
                    value: rows[0]?.totalCancelled ?? 0,
                  },
                  {
                    label: t("commission"),
                    value: format(rows[0]?.totalCommission ?? "0"),
                  },
                  {
                    label: t("share"),
                    value: format(rows[0]?.totalShare ?? "0"),
                  },
                ]}
              />
            }
          >
            <th>{t("total")}</th>
            <td className="numeric">{rows[0]?.totalRequests ?? 0}</td>
            <td className={col("sm", "numeric")}>
              {rows[0]?.totalCompleted ?? 0}
            </td>
            <td className={col("md", "numeric")}>
              {rows[0]?.totalOngoing ?? 0}
            </td>
            <td className={col("md", "numeric")}>—</td>
            <td className={col("md", "numeric")}>
              {format(rows[0]?.totalGross ?? "0")}
            </td>
          </ExpandableRow>
        }
      >
        {rows.map((r) => {
          const hours = d.hours.find((h) => h.id === r.id);
          return (
            <ExpandableRow
              key={r.id}
              colSpan={7}
              label={t("details")}
              details={
                <RowDetails
                  items={[
                    { label: t("completed"), value: r.completed, level: "sm" },
                    { label: t("ongoing"), value: r.ongoing, level: "md" },
                    {
                      label: t("completionRate"),
                      value: percent(r.completionRate),
                      level: "md",
                    },
                    { label: t("gross"), value: format(r.gross), level: "md" },
                    { label: t("cancelled"), value: r.cancelled },
                    {
                      label: t("cancellationRate"),
                      value: percent(r.cancellationRate),
                    },
                    { label: t("commission"), value: format(r.commission) },
                    { label: t("share"), value: format(r.share) },
                    { label: t("average"), value: format(r.average) },
                    ...(kind === "drivers"
                      ? [
                          {
                            label: t("assignmentMinutes"),
                            value: r.assignmentMinutes ?? "N/A",
                          },
                          {
                            label: t("availableHours"),
                            value: hours?.availableHours ?? "N/A",
                          },
                          {
                            label: t("bookedHours"),
                            value: hours?.bookedHours ?? "N/A",
                          },
                          {
                            label: t("utilization"),
                            value: percent(hours?.utilization ?? null),
                          },
                        ]
                      : []),
                  ]}
                />
              }
            >
              <td>
                <Link href={dimensionHref(kind, r.id)}>
                  {
                    r[
                      language === "ka"
                        ? "nameKa"
                        : language === "ru"
                          ? "nameRu"
                          : "nameEn"
                    ]
                  }
                </Link>
                {kind === "drivers" && r.id !== "__none__" && (
                  <Link
                    className="analytics-detail-link"
                    href={"/management/drivers/" + r.id}
                  >
                    {t("view")}
                  </Link>
                )}
              </td>
              <td className="numeric">{r.requests}</td>
              <td className={col("sm", "numeric")}>{r.completed}</td>
              <td className={col("md", "numeric")}>{r.ongoing}</td>
              <td className={col("md", "numeric")}>
                {percent(r.completionRate)}
              </td>
              <td className={col("md", "numeric")}>{format(r.gross)}</td>
            </ExpandableRow>
          );
        })}
      </StatisticsTable>
      {pagination(
        rows,
        kind + "Page",
        d.filters[(kind + "Page") as "driversPage"],
      )}
    </>
  );
  const statusTotal = d.statuses.reduce((n, r) => n + r.count, 0),
    statusValue = d.statuses
      .reduce((n, r) => n.add(r.value), new Prisma.Decimal(0))
      .toFixed(2),
    statusRecognized = d.statuses
      .reduce((n, r) => n.add(r.recognized), new Prisma.Decimal(0))
      .toFixed(2),
    commissionPct = shareOf(d.current.commission, d.current.gross),
    sharePct = shareOf(d.current.share, d.current.gross);
  const financeTable = (rows: typeof d.daily, key: string) => (
    <>
      <StatisticsTable
        headers={[
          t("period"),
          t("completed"),
          t("gross"),
          t("commission"),
          t("share"),
          t("average"),
        ]}
        hide={[undefined, undefined, "sm", "md", "md", "md"]}
        expand="md"
        expandLabel={t("details")}
        footer={
          <ExpandableRow
            colSpan={7}
            level="md"
            label={t("details")}
            details={
              <RowDetails
                items={[
                  {
                    label: t("gross"),
                    value: format(d.current.gross),
                    level: "sm" as const,
                  },
                  ...(["commission", "share", "average"] as const).map((k) => ({
                    label: t(k),
                    value: format(d.current[k]),
                    level: "md" as const,
                  })),
                ]}
              />
            }
          >
            <th>{t("total")}</th>
            <td className="numeric">{d.current.completed}</td>
            <td className={col("sm", "numeric")}>{format(d.current.gross)}</td>
            {[d.current.commission, d.current.share, d.current.average].map(
              (v, i) => (
                <td key={i} className={col("md", "numeric")}>
                  {format(v)}
                </td>
              ),
            )}
          </ExpandableRow>
        }
      >
        {rows.map((r) => (
          <ExpandableRow
            key={r.period}
            colSpan={7}
            level="md"
            label={t("details")}
            details={
              <RowDetails
                items={[
                  {
                    label: t("gross"),
                    value: format(r.gross),
                    level: "sm" as const,
                  },
                  ...(["commission", "share", "average"] as const).map((k) => ({
                    label: t(k),
                    value: format(r[k]),
                    level: "md" as const,
                  })),
                ]}
              />
            }
          >
            <td>
              <Link
                href={href({ completedFrom: r.from, completedTo: r.to }, true)}
              >
                {r.from === r.to ? r.from : `${r.from} – ${r.to}`}
              </Link>
            </td>
            <td className="numeric">{r.completed}</td>
            <td className={col("sm", "numeric")}>{format(r.gross)}</td>
            {[r.commission, r.share, r.average].map((v, i) => (
              <td key={i} className={col("md", "numeric")}>
                {format(v)}
              </td>
            ))}
          </ExpandableRow>
        ))}
      </StatisticsTable>
      {pagination(rows, key, d.filters[key as "dailyPage"])}
    </>
  );
  return (
    <div className="analytics-dashboard">
      <AnalyticsKpis data={d} language={language} />
      <FilterChips
        base={base}
        params={params}
        language={language}
        exclude={["from", "to", "month", "year", "rankSort"]}
      />
      {(d.quality.unpricedCompleted > 0 ||
        d.quality.missingFinancialSnapshots > 0) && (
        <p className="analytics-note" role="status">
          {d.quality.unpricedCompleted > 0 && (
            <span>
              {t("unpricedNotice")} ({d.quality.unpricedCompleted}){" "}
            </span>
          )}
          {d.quality.missingFinancialSnapshots > 0 && (
            <span>
              {t("missingSnapshots")}: {d.quality.missingFinancialSnapshots}
            </span>
          )}
        </p>
      )}
      <AnalyticsCard title={t("financialTrend")}>
        <form className="analytics-inline-controls">
          {Object.entries(params)
            .filter(
              ([k, v]) =>
                v && k !== "grain" && !k.endsWith("Page") && k !== "page",
            )
            .map(([k, v]) => (
              <input type="hidden" key={k} name={k} value={v} />
            ))}
          <label>
            {t("grain")}
            <ManagedSelect name="grain" defaultValue={params.grain ?? "auto"}>
              {["auto", "day", "week", "month"].map((k) => (
                <option key={k} value={k}>
                  {t(k)}
                </option>
              ))}
            </ManagedSelect>
          </label>
          <button className="ghost">{t("apply")}</button>
        </form>
        <FinancialTrendChart rows={d.series} language={language} />
      </AnalyticsCard>
      <AnalyticsCard title={t("bookingTrend")}>
        <BookingTrendChart rows={d.statusTrend} language={language} />
      </AnalyticsCard>
      <AnalyticsCard title={t("bookingStatuses")}>
        <BookingStatusDonut
          rows={d.statuses}
          language={language}
          hrefs={Object.fromEntries(
            statusKeys.map((k) => [k, href({ status: k })]),
          )}
        />
        <StatisticsTable
          headers={[
            t("status"),
            t("count"),
            t("percentage"),
            t("value"),
            t("recognized"),
          ]}
          hide={[undefined, undefined, "sm", "md", "md"]}
          expand="md"
          expandLabel={t("details")}
          footer={
            <ExpandableRow
              colSpan={6}
              level="md"
              label={t("details")}
              details={
                <RowDetails
                  items={[
                    {
                      label: t("percentage"),
                      value: statusTotal ? "100%" : "0%",
                      level: "sm",
                    },
                    {
                      label: t("value"),
                      value: format(statusValue),
                      level: "md",
                    },
                    {
                      label: t("recognized"),
                      value: format(statusRecognized),
                      level: "md",
                    },
                  ]}
                />
              }
            >
              <th>{t("total")}</th>
              <td className="numeric">{statusTotal}</td>
              <td className={col("sm", "numeric")}>
                {statusTotal ? "100%" : "0%"}
              </td>
              <td className={col("md", "numeric")}>{format(statusValue)}</td>
              <td className={col("md", "numeric")}>
                {format(statusRecognized)}
              </td>
            </ExpandableRow>
          }
        >
          {statusKeys.map((k) => {
            const r = d.statuses.find((r) => r.status === k);
            return (
              <ExpandableRow
                key={k}
                href={href({ status: k })}
                colSpan={6}
                level="md"
                label={t("details")}
                details={
                  <RowDetails
                    items={[
                      {
                        label: t("percentage"),
                        value: `${(((r?.count ?? 0) / Math.max(1, statusTotal)) * 100).toFixed(1)}%`,
                        level: "sm",
                      },
                      {
                        label: t("value"),
                        value: format(r?.value ?? "0"),
                        level: "md",
                      },
                      {
                        label: t("recognized"),
                        value: format(r?.recognized ?? "0"),
                        level: "md",
                      },
                    ]}
                  />
                }
              >
                <td>
                  <Link href={href({ status: k })}>
                    <Badge value={k} language={language} />
                  </Link>
                </td>
                <td className="numeric">{r?.count ?? 0}</td>
                <td className={col("sm", "numeric")}>
                  {(((r?.count ?? 0) / Math.max(1, statusTotal)) * 100).toFixed(
                    1,
                  )}
                  %
                </td>
                <td className={col("md", "numeric")}>
                  {format(r?.value ?? "0")}
                </td>
                <td className={col("md", "numeric")}>
                  {format(r?.recognized ?? "0")}
                </td>
              </ExpandableRow>
            );
          })}
        </StatisticsTable>
      </AnalyticsCard>
      <AnalyticsCard title={t("commissionSplit")}>
        <div className="analytics-commission">
          <strong>{format(d.current.gross)}</strong>
          <div
            className="analytics-split"
            role="img"
            aria-label={`${t("commission")} ${percent(commissionPct)}, ${t("share")} ${percent(sharePct)}`}
          >
            <span style={{ width: `${commissionPct ?? 0}%` }} />
            <span style={{ width: `${sharePct ?? 0}%` }} />
          </div>
          <div className="analytics-split-labels">
            <div>
              <span>
                <i style={{ background: "#2563EB" }} />
                {t("commission")} · {percent(commissionPct)}
              </span>
              <b>{format(d.current.commission)}</b>
            </div>
            <div>
              <span>
                <i style={{ background: "#16A34A" }} />
                {t("share")} · {percent(sharePct)}
              </span>
              <b>{format(d.current.share)}</b>
            </div>
          </div>
          <p className="analytics-note">{t("shareNotice")}</p>
        </div>
      </AnalyticsCard>
      <AnalyticsCard title={t("categoryRanking")}>
        <form className="analytics-inline-controls">
          {Object.entries(params)
            .filter(
              ([k, v]) =>
                v && k !== "rankSort" && !k.endsWith("Page") && k !== "page",
            )
            .map(([k, v]) => (
              <input type="hidden" name={k} key={k} value={v} />
            ))}
          <label>
            {t("rankSort")}
            <ManagedSelect
              name="rankSort"
              defaultValue={params.rankSort ?? "count"}
            >
              <option value="count">{t("rankVolume")}</option>
              <option value="value">{t("rankValue")}</option>
            </ManagedSelect>
          </label>
          <button className="ghost">{t("apply")}</button>
        </form>
        <HorizontalRankingChart
          rows={d.categories}
          language={language}
          total={d.current.completed}
          href={(id) => dimensionHref("categories", id)}
        />
        {dimensionTable(d.categories, "categories")}
      </AnalyticsCard>
      <AnalyticsCard title={t("driverRanking")}>
        <div className="analytics-driver-leaderboard">
          {d.topDrivers.map((r, i) => (
            <Link
              key={r.id}
              href={
                r.id === "__none__"
                  ? dimensionHref("drivers", r.id)
                  : "/management/drivers/" + r.id
              }
            >
              <span>{i + 1}</span>
              <span className="analytics-avatar">
                {r.imageId ? (
                  <Image
                    unoptimized
                    src={"/api/media/" + r.imageId}
                    alt=""
                    width={38}
                    height={38}
                  />
                ) : (
                  <UserRound size={20} />
                )}
              </span>
              <span className="analytics-driver-name">
                <b>{r.nameEn}</b>
                <span className="analytics-track">
                  <span
                    style={{
                      width: `${(r.completed / Math.max(1, ...d.topDrivers.map((x) => x.completed))) * 100}%`,
                    }}
                  />
                </span>
              </span>
              <strong>{r.completed}</strong>
            </Link>
          ))}
        </div>
        <a className="analytics-detail-link" href="#driver-statistics">
          {t("viewAll")}
        </a>
        <p className="analytics-note">
          {t("completionCohort")}. {t("historicalNotice")}
        </p>
        <div id="driver-statistics">{dimensionTable(d.drivers, "drivers")}</div>
      </AnalyticsCard>
      <AnalyticsCard title={t("serviceRanking")}>
        <HorizontalRankingChart
          rows={d.services}
          language={language}
          total={d.current.completed}
          href={(id) => dimensionHref("services", id)}
        />
        {dimensionTable(d.services, "services")}
      </AnalyticsCard>
      <AnalyticsCard title={t("bookingDemand")}>
        <BookingDemandHeatmap rows={d.heatmap} language={language} />
      </AnalyticsCard>
      <AnalyticsCard title={t("financialDetails")}>
        <h3>{t("dailyResults")}</h3>
        {financeTable(d.daily, "dailyPage")}
        <h3>{t("monthlyResults")}</h3>
        {financeTable(d.monthly, "monthlyPage")}
      </AnalyticsCard>
      <AnalyticsCard title={t("customerActivity")}>
        <div className="analytics-secondary">
          {[
            ["repeatRate", percent(d.customers.summary.repeatRate)],
            ["retentionRate", percent(d.customers.summary.retentionRate)],
            ["knownCustomers", d.customers.summary.known],
            ["unidentifiedBookings", d.customers.summary.unidentified],
          ].map(([k, v]) => (
            <div className="analytics-small-metric" key={k}>
              <span>{t(String(k))}</span>
              <strong>{v}</strong>
            </div>
          ))}
        </div>
        <StatisticsTable
          headers={[t("period"), t("newCustomers"), t("returningCustomers")]}
          hide={[undefined, undefined, "sm"]}
          expand="sm"
          expandLabel={t("details")}
        >
          {d.customers.series
            .slice(
              (d.filters.customerSeriesPage - 1) * 50,
              d.filters.customerSeriesPage * 50,
            )
            .map((r) => (
              <ExpandableRow
                key={r.period}
                colSpan={4}
                level="sm"
                label={t("details")}
                details={
                  <RowDetails
                    items={[
                      {
                        label: t("returningCustomers"),
                        value: r.returning,
                        level: "sm",
                      },
                    ]}
                  />
                }
              >
                <td>{r.period}</td>
                <td className="numeric">{r.newCustomers}</td>
                <td className={col("sm", "numeric")}>{r.returning}</td>
              </ExpandableRow>
            ))}
        </StatisticsTable>
        <ListPagination
          base={base}
          params={params}
          language={language}
          total={d.customers.series.length}
          page={d.filters.customerSeriesPage}
          pages={Math.max(1, Math.ceil(d.customers.series.length / 50))}
          pageKey="customerSeriesPage"
        />
        <StatisticsTable
          headers={[
            t("customers"),
            t("requests"),
            t("completed"),
            t("gross"),
            t("average"),
          ]}
          hide={[undefined, undefined, "sm", "md", "md"]}
          expand="md"
          expandLabel={t("details")}
          footer={
            <ExpandableRow
              colSpan={6}
              level="md"
              label={t("details")}
              details={
                <RowDetails
                  items={[
                    {
                      label: t("completed"),
                      value: d.customers.rows[0]?.totalCompleted ?? 0,
                      level: "sm",
                    },
                    {
                      label: t("gross"),
                      value: format(d.customers.rows[0]?.totalGross ?? "0"),
                      level: "md",
                    },
                  ]}
                />
              }
            >
              <th>{t("total")}</th>
              <td className="numeric">
                {d.customers.rows[0]?.totalRequests ?? 0}
              </td>
              <td className={col("sm", "numeric")}>
                {d.customers.rows[0]?.totalCompleted ?? 0}
              </td>
              <td className={col("md", "numeric")}>
                {format(d.customers.rows[0]?.totalGross ?? "0")}
              </td>
              <td className={col("md")}>—</td>
            </ExpandableRow>
          }
        >
          {d.customers.rows.map((r) => (
            <ExpandableRow
              key={r.id}
              colSpan={6}
              level="md"
              label={t("details")}
              details={
                <RowDetails
                  items={[
                    { label: t("completed"), value: r.completed, level: "sm" },
                    { label: t("gross"), value: format(r.gross), level: "md" },
                    {
                      label: t("average"),
                      value: format(r.average),
                      level: "md",
                    },
                  ]}
                />
              }
            >
              <td>
                <Link href={href({ customerId: r.id })}>{r.name}</Link>
              </td>
              <td className="numeric">{r.requests}</td>
              <td className={col("sm", "numeric")}>{r.completed}</td>
              <td className={col("md", "numeric")}>{format(r.gross)}</td>
              <td className={col("md", "numeric")}>{format(r.average)}</td>
            </ExpandableRow>
          ))}
        </StatisticsTable>
        {pagination(d.customers.rows, "customerPage", d.filters.customerPage)}
      </AnalyticsCard>
    </div>
  );
}
