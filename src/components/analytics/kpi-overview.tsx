import type { LucideIcon } from "lucide-react";
import {
  Wallet,
  ChartNoAxesCombined,
  CircleCheck,
  ChartColumnIncreasing,
  Activity,
  Truck,
  UserPlus,
  Users,
  TrendingUp,
  TrendingDown,
  Minus,
  CalendarDays,
} from "lucide-react";
import type { analyticsData } from "@/server/analytics/data";
import { analyticsPeriod } from "@/lib/analytics-period";
import { translator, type Locale } from "@/lib/platform-i18n";
import { gel, percent } from "@/lib/analytics-format";
import { GlobalPeriodSelector } from "../management/global-period-selector";
import type { Params } from "../management/table-tools";
import { CalculationInfo } from "./calculation-info";
import "./kpi-overview.css";
type Data = Awaited<ReturnType<typeof analyticsData>>;
const primary = {
  gross: { tone: "blue", icon: Wallet },
  commission: { tone: "green", icon: ChartNoAxesCombined },
  completed: { tone: "amber", icon: CircleCheck },
  average: { tone: "purple", icon: ChartColumnIncreasing },
} as const;
function Trend({
  change,
  inverse = false,
  language,
}: {
  change: string | null;
  inverse?: boolean;
  language: Locale;
}) {
  const t = translator(language);
  if (change === null)
    return <small className="kpi-no-comparison">{t("kpiNoComparison")}</small>;
  const n = Number(change),
    Icon = n === 0 ? Minus : n > 0 ? TrendingUp : TrendingDown;
  return (
    <small
      className={
        "kpi-trend " +
        (n === 0 ? "" : n > 0 !== inverse ? "kpi-favorable" : "kpi-unfavorable")
      }
    >
      <span>
        <Icon size={13} />
        {n > 0 ? "+" : ""}
        {change}%
      </span>
      <span>{t("kpiVsPrevious")}</span>
    </small>
  );
}
function Sparkline({ values, label }: { values: number[]; label: string }) {
  if (values.length < 3 || !values.every(Number.isFinite)) return null;
  const min = Math.min(...values),
    max = Math.max(...values);
  if (max === min) return null;
  const points = values
    .map(
      (v, i) =>
        `${2 + (i * 88) / (values.length - 1)},${24 - ((v - min) / (max - min)) * 20}`,
    )
    .join(" ");
  return (
    <svg
      className="kpi-sparkline"
      viewBox="0 0 92 28"
      role="img"
      aria-label={label}
    >
      <title>{label}</title>
      <polyline
        points={points}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
export function AnalyticsHeaderControl({
  params,
  language,
}: {
  params: Params;
  language: Locale;
}) {
  const p = analyticsPeriod(params);
  return (
    <div className="management-ui analytics-header-period">
      <CalendarDays className="kpi-calendar" size={18} aria-hidden />
      <GlobalPeriodSelector
        params={params}
        language={language}
        base="/management/analytics"
        from={p.from}
        to={p.to}
      />
    </div>
  );
}
export function AnalyticsKpis({
  data: d,
  language,
}: {
  data: Data;
  language: Locale;
}) {
  const t = translator(language),
    p = d.period,
    comparison = `${t("previousPeriod")}: ${p.previousFrom} – ${p.previousTo}`,
    reliable =
      d.quality.unpricedCompleted === 0 &&
      d.quality.missingFinancialSnapshots === 0 &&
      d.previous.completed > 0;
  return (
    <section className="kpi-overview" aria-label={t("kpiOverview")}>
      <div className="kpi-report-meta">
        <span>
          {p.from} – {p.to} <span className="kpi-timezone">· Asia/Tbilisi</span>
        </span>
        <CalculationInfo label={t("kpiCalculationInfo")}>
          {t("reportingDefinition") +
            " " +
            comparison +
            ". " +
            t("historicalNotice")}
        </CalculationInfo>
      </div>
      <div className="analytics-kpis">
        {(Object.keys(primary) as (keyof typeof primary)[]).map((k) => {
          const { tone, icon: Icon } = primary[k],
            value =
              k === "completed"
                ? String(d.current[k])
                : gel(d.current[k], language),
            money = value.endsWith(" GEL"),
            values = d.series.map((r) =>
              k === "completed"
                ? r.completed
                : r[k] === null
                  ? NaN
                  : Number(r[k]),
            );
          return (
            <article
              key={k}
              className={"analytics-metric kpi-primary kpi-" + tone}
            >
              <div className="kpi-card-top">
                <p>{t(k)}</p>
                <span className="kpi-icon">
                  <Icon size={21} strokeWidth={1.8} />
                </span>
              </div>
              <strong className="kpi-value">
                {money ? (
                  <>
                    <span>{value.slice(0, -4)}</span>
                    <small>GEL</small>
                  </>
                ) : (
                  value
                )}
              </strong>
              <div className="kpi-card-bottom">
                <div title={d.changes[k] === null ? undefined : comparison}>
                  <Trend change={d.changes[k]} language={language} />
                </div>
                {reliable && d.changes[k] !== null && (
                  <Sparkline
                    values={values}
                    label={t("kpiRecordedTrend") + " · " + t(k)}
                  />
                )}
              </div>
            </article>
          );
        })}
      </div>
      <section
        className="kpi-operations"
        aria-labelledby="kpi-operations-title"
      >
        <h2 id="kpi-operations-title">
          <span className="kpi-activity">
            <Activity size={18} strokeWidth={1.8} />
          </span>
          {t("kpiOperationalOverview")}
        </h2>
        <div className="kpi-operations-layout">
          <div className="kpi-booking-group">
            <h3>{t("kpiBookingPerformance")}</h3>
            <div className="kpi-booking-metrics">
              {(
                ["requests", "completionRate", "cancellationRate"] as const
              ).map((k, i) => {
                const value = d.current[k],
                  isRate = k !== "requests",
                  number = value === null ? null : Number(value);
                return (
                  <div
                    key={k}
                    className={
                      "kpi-operational-block kpi-" + ["blue", "green", "red"][i]
                    }
                  >
                    <span>{t(k)}</span>
                    <strong>{isRate ? percent(value) : value}</strong>
                    {isRate && number !== null && (
                      <div
                        className="kpi-progress"
                        role="progressbar"
                        aria-label={t(k)}
                        aria-valuenow={number}
                        aria-valuemin={0}
                        aria-valuemax={100}
                      >
                        <span
                          style={{
                            width: Math.max(0, Math.min(100, number)) + "%",
                          }}
                        />
                      </div>
                    )}
                    <div title={d.changes[k] === null ? undefined : comparison}>
                      <Trend
                        change={d.changes[k]}
                        inverse={k === "cancellationRate"}
                        language={language}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
          <div className="kpi-people-group">
            <h3>{t("kpiDriversCustomers")}</h3>
            <div className="kpi-people-metrics">
              {(
                [
                  {
                    key: "activeDrivers",
                    value: d.availability.active,
                    icon: Truck,
                    tone: "blue",
                  },
                  {
                    key: "availableDrivers",
                    value: d.availability.available,
                    icon: CircleCheck,
                    tone: "green",
                  },
                  {
                    key: "newCustomers",
                    value: d.customers.summary.newCustomers,
                    icon: UserPlus,
                    tone: "purple",
                  },
                  {
                    key: "returningCustomers",
                    value: d.customers.summary.returning,
                    icon: Users,
                    tone: "amber",
                  },
                ] satisfies {
                  key: string;
                  value: number | null;
                  icon: LucideIcon;
                  tone: string;
                }[]
              ).map(({ key, value, icon: Icon, tone }) => (
                <div key={key} className={"kpi-person-metric kpi-" + tone}>
                  <span className="kpi-icon">
                    <Icon size={19} strokeWidth={1.8} />
                  </span>
                  <div>
                    <span>{t(key)}</span>
                    <strong>{value ?? "N/A"}</strong>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </section>
  );
}
