import { Badge } from "../platform/server-ui";
import { LinkedRow } from "../management/linked-row";
import { Prisma } from "@prisma/client";
import type { ReactNode } from "react";
import Link from "next/link";
import Image from "next/image";
import { TrendingUp, TrendingDown, Minus, UserRound } from "lucide-react";
import { analyticsData, type Dimension } from "@/server/analytics/data";
import { translator, type Locale } from "@/lib/platform-i18n";
import { gel, percent, statusKeys } from "@/lib/analytics-format";
import { GlobalPeriodSelector } from "../management/global-period-selector";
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
export function MetricCard({
  label,
  value,
  change,
  comparison,
  inverse = false,
}: {
  label: string;
  value: string | number;
  change: string | null;
  comparison: string;
  inverse?: boolean;
}) {
  const n = Number(change),
    Icon =
      change === null || n === 0 ? Minus : n > 0 ? TrendingUp : TrendingDown;
  return (
    <article className="analytics-metric">
      <p>{label}</p>
      <strong>{value}</strong>
      <small
        className={
          change === null || n === 0
            ? ""
            : n > 0 !== inverse
              ? "analytics-positive"
              : "analytics-negative"
        }
      >
        <Icon size={14} />
        {change === null ? "N/A" : `${n > 0 ? "+" : ""}${change}%`}
      </small>
      <span>{comparison}</span>
    </article>
  );
}
export function StatisticsTable({
  headers,
  children,
  footer,
}: {
  headers: ReactNode[];
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div className="platform-table-wrap analytics-statistics">
      <table>
        <thead>
          <tr>
            {headers.map((h, i) => (
              <th key={i} className={i ? "numeric" : ""}>
                {h}
              </th>
            ))}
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
    format = (n: string | null) => gel(n, language),
    comparison = `${t("previousPeriod")} · ${p.previousFrom} – ${p.previousTo}`;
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
          t("cancelled"),
          t("completionRate"),
          t("cancellationRate"),
          sortHeader("gross", "value"),
          t("commission"),
          t("share"),
          t("average"),
          ...(kind === "drivers"
            ? [
                t("assignmentMinutes"),
                t("availableHours"),
                t("bookedHours"),
                t("utilization"),
              ]
            : []),
        ]}
        footer={
          <tr>
            <th>{t("total")}</th>
            {[
              rows[0]?.totalRequests ?? 0,
              rows[0]?.totalCompleted ?? 0,
              rows[0]?.totalOngoing ?? 0,
              rows[0]?.totalCancelled ?? 0,
              "—",
              "—",
              format(rows[0]?.totalGross ?? "0"),
              format(rows[0]?.totalCommission ?? "0"),
              format(rows[0]?.totalShare ?? "0"),
              "—",
              ...(kind === "drivers" ? ["—", "—", "—", "—"] : []),
            ].map((v, i) => (
              <td key={i} className="numeric">
                {v}
              </td>
            ))}
          </tr>
        }
      >
        {rows.map((r) => {
          const hours = d.hours.find((h) => h.id === r.id);
          return (
            <tr key={r.id}>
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
              {[
                r.requests,
                r.completed,
                r.ongoing,
                r.cancelled,
                percent(r.completionRate),
                percent(r.cancellationRate),
                format(r.gross),
                format(r.commission),
                format(r.share),
                format(r.average),
                ...(kind === "drivers"
                  ? [
                      r.assignmentMinutes ?? "N/A",
                      hours?.availableHours ?? "N/A",
                      hours?.bookedHours ?? "N/A",
                      percent(hours?.utilization ?? null),
                    ]
                  : []),
              ].map((v, i) => (
                <td key={i} className="numeric">
                  {v}
                </td>
              ))}
            </tr>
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
  const statusTotal = d.statuses.reduce((n, r) => n + r.count, 0);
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
        footer={
          <tr>
            <th>{t("total")}</th>
            <td className="numeric">{d.current.completed}</td>
            {[
              d.current.gross,
              d.current.commission,
              d.current.share,
              d.current.average,
            ].map((v, i) => (
              <td key={i} className="numeric">
                {format(v)}
              </td>
            ))}
          </tr>
        }
      >
        {rows.map((r) => (
          <tr key={r.period}>
            <td>
              <Link
                href={href({ completedFrom: r.from, completedTo: r.to }, true)}
              >
                {r.from === r.to ? r.from : `${r.from} – ${r.to}`}
              </Link>
            </td>
            <td className="numeric">{r.completed}</td>
            {[r.gross, r.commission, r.share, r.average].map((v, i) => (
              <td key={i} className="numeric">
                {format(v)}
              </td>
            ))}
          </tr>
        ))}
      </StatisticsTable>
      {pagination(rows, key, d.filters[key as "dailyPage"])}
    </>
  );
  return (
    <div className="analytics-dashboard">
      <div className="analytics-title">
        <span className="sr-only">{t("period")}</span>
        <GlobalPeriodSelector
          params={params}
          language={language}
          base={base}
          from={p.from}
          to={p.to}
        />
      </div>
      <p className="analytics-note">
        {t("reportingDefinition")} {p.from} – {p.to} · Asia/Tbilisi
      </p>
      <FilterChips
        base={base}
        params={params}
        language={language}
        exclude={["from", "to", "month", "year", "rankSort"]}
      />
      <div className="analytics-kpis">
        {(["gross", "commission", "completed", "average"] as const).map((k) => (
          <MetricCard
            key={k}
            label={t(k)}
            value={k === "completed" ? d.current[k] : format(d.current[k])}
            change={d.changes[k]}
            comparison={comparison}
          />
        ))}
      </div>
      <div className="analytics-secondary">
        {(["requests", "completionRate", "cancellationRate"] as const).map(
          (k) => (
            <MetricCard
              key={k}
              label={t(k)}
              value={k === "requests" ? d.current[k] : percent(d.current[k])}
              change={d.changes[k]}
              comparison={comparison}
              inverse={k === "cancellationRate"}
            />
          ),
        )}
        {[
          ["activeDrivers", d.availability.active],
          ["availableDrivers", d.availability.available],
          ["newCustomers", d.customers.summary.newCustomers],
          ["returningCustomers", d.customers.summary.returning],
        ].map(([k, v]) => (
          <div key={k!} className="analytics-small-metric">
            <span>{t(String(k))}</span>
            <strong>{v ?? "N/A"}</strong>
          </div>
        ))}
      </div>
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
          footer={
            <tr>
              <th>{t("total")}</th>
              <td className="numeric">{statusTotal}</td>
              <td className="numeric">{statusTotal ? "100%" : "0%"}</td>
              <td className="numeric">
                {format(
                  d.statuses
                    .reduce((n, r) => n.add(r.value), new Prisma.Decimal(0))
                    .toFixed(2),
                )}
              </td>
              <td className="numeric">
                {format(
                  d.statuses
                    .reduce(
                      (n, r) => n.add(r.recognized),
                      new Prisma.Decimal(0),
                    )
                    .toFixed(2),
                )}
              </td>
            </tr>
          }
        >
          {statusKeys.map((k) => {
            const r = d.statuses.find((r) => r.status === k);
            return (
              <LinkedRow key={k} href={href({ status: k })}>
                <td>
                  <Link href={href({ status: k })}>
                    <Badge value={k} language={language} />
                  </Link>
                </td>
                <td className="numeric">{r?.count ?? 0}</td>
                <td className="numeric">
                  {(((r?.count ?? 0) / Math.max(1, statusTotal)) * 100).toFixed(
                    1,
                  )}
                  %
                </td>
                <td className="numeric">{format(r?.value ?? "0")}</td>
                <td className="numeric">{format(r?.recognized ?? "0")}</td>
              </LinkedRow>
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
            aria-label={`${t("commission")} 15%, ${t("share")} 85%`}
          >
            <span />
            <span />
          </div>
          <div className="analytics-split-labels">
            <div>
              <span>
                <i style={{ background: "#2563EB" }} />
                {t("commission")} · 15%
              </span>
              <b>{format(d.current.commission)}</b>
            </div>
            <div>
              <span>
                <i style={{ background: "#16A34A" }} />
                {t("share")} · 85%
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
        >
          {d.customers.series
            .slice(
              (d.filters.customerSeriesPage - 1) * 50,
              d.filters.customerSeriesPage * 50,
            )
            .map((r) => (
              <tr key={r.period}>
                <td>{r.period}</td>
                <td className="numeric">{r.newCustomers}</td>
                <td className="numeric">{r.returning}</td>
              </tr>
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
          footer={
            <tr>
              <th>{t("total")}</th>
              <td className="numeric">
                {d.customers.rows[0]?.totalRequests ?? 0}
              </td>
              <td className="numeric">
                {d.customers.rows[0]?.totalCompleted ?? 0}
              </td>
              <td className="numeric">
                {format(d.customers.rows[0]?.totalGross ?? "0")}
              </td>
              <td>—</td>
            </tr>
          }
        >
          {d.customers.rows.map((r) => (
            <tr key={r.id}>
              <td>
                <Link href={href({ customerId: r.id })}>{r.name}</Link>
              </td>
              <td className="numeric">{r.requests}</td>
              <td className="numeric">{r.completed}</td>
              <td className="numeric">{format(r.gross)}</td>
              <td className="numeric">{format(r.average)}</td>
            </tr>
          ))}
        </StatisticsTable>
        {pagination(d.customers.rows, "customerPage", d.filters.customerPage)}
      </AnalyticsCard>
    </div>
  );
}
