"use client";
import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { translator, type Locale } from "@/lib/platform-i18n";
import {
  chartColors,
  gel,
  monotonePath,
  periodLabel,
  statusKeys,
  statusField,
} from "@/lib/analytics-format";
import type {
  FinancialBucket,
  StatusBucket,
  StatusRow,
} from "@/server/analytics/data";
const H = 320,
  L = 85,
  R = 25,
  T = 20,
  B = 45;
function useChartWidth() {
  const ref = useRef<HTMLDivElement>(null),
    [width, setWidth] = useState(960);
  useEffect(() => {
    if (!ref.current) return;
    const observer = new ResizeObserver(([entry]) =>
      setWidth(
        Math.max(340, Math.min(960, Math.round(entry.contentRect.width))),
      ),
    );
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);
  return { ref, width };
}
type Props = { language: Locale };
function Empty({ language }: Props) {
  return (
    <p className="analytics-empty">{translator(language)("emptyAnalytics")}</p>
  );
}
function usePoint() {
  return useState<number | null>(null);
}
export function FinancialTrendChart({
  rows,
  language,
}: { rows: FinancialBucket[] } & Props) {
  const { ref, width: W } = useChartWidth();
  const t = translator(language),
    [visible, setVisible] = useState({
      gross: true,
      commission: true,
      share: false,
    }),
    [active, setActive] = usePoint(),
    keys = ["gross", "commission", "share"] as const,
    max = Math.max(
      1,
      ...rows.flatMap((r) =>
        keys.filter((k) => visible[k]).map((k) => Number(r[k])),
      ),
    ),
    x = (i: number) =>
      L +
      (rows.length === 1
        ? (W - L - R) / 2
        : (i * (W - L - R)) / (rows.length - 1)),
    y = (n: number) => H - B - (n / max) * (H - T - B),
    item = active === null ? null : rows[active];
  return (
    <div ref={ref} className="analytics-chart">
      <div className="analytics-legend">
        {keys.map((k) => (
          <button
            key={k}
            className="ghost"
            aria-pressed={visible[k]}
            onClick={() => setVisible({ ...visible, [k]: !visible[k] })}
          >
            <i style={{ background: chartColors[k] }} />
            {t(k)}
          </button>
        ))}
      </div>
      {!rows.some((r) => r.completed) ? <Empty language={language} /> : null}
      <svg
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={t("financialTrend")}
      >
        <title>{t("financialTrend")}</title>
        {Array.from({ length: 5 }, (_, i) => {
          const v = (max * i) / 4;
          return (
            <g key={i}>
              <line
                x1={L}
                x2={W - R}
                y1={y(v)}
                y2={y(v)}
                className="analytics-grid"
              />
              <text x={L - 12} y={y(v) + 4} textAnchor="end">
                {new Intl.NumberFormat(language, {
                  notation: "compact",
                  maximumFractionDigits: 1,
                }).format(v)}{" "}
                GEL
              </text>
            </g>
          );
        })}
        {keys
          .filter((k) => visible[k])
          .map((k) => (
            <g key={k}>
              <path
                d={monotonePath(
                  rows.map((r, i) => ({ x: x(i), y: y(Number(r[k])) })),
                )}
                fill="none"
                stroke={chartColors[k]}
                strokeWidth={2.75}
                strokeDasharray={k === "share" ? "6 4" : undefined}
              />
              {rows.map((r, i) => (
                <circle
                  key={r.period}
                  cx={x(i)}
                  cy={y(Number(r[k]))}
                  r={active === i ? 4 : 2.25}
                  fill={chartColors[k]}
                />
              ))}
            </g>
          ))}
        {rows.map((r, i) => (
          <g key={r.period}>
            {(i === 0 ||
              i === rows.length - 1 ||
              i % Math.max(1, Math.ceil(rows.length / 6)) === 0) && (
              <text
                x={x(i)}
                y={H - 15}
                textAnchor={
                  i === 0 ? "start" : i === rows.length - 1 ? "end" : "middle"
                }
              >
                {periodLabel(r.period, language)}
              </text>
            )}
            <rect
              x={x(i) - (W - L - R) / Math.max(1, rows.length) / 2}
              y={T}
              width={(W - L - R) / Math.max(1, rows.length)}
              height={H - T - B}
              fill="transparent"
              tabIndex={0}
              role="button"
              aria-label={`${r.from} – ${r.to}: ${keys.map((k) => t(k) + " " + gel(r[k], language)).join(", ")}`}
              onMouseEnter={() => setActive(i)}
              onMouseLeave={() => setActive(null)}
              onFocus={() => setActive(i)}
              onBlur={() => setActive(null)}
            />
          </g>
        ))}
      </svg>
      <div className="analytics-tooltip" aria-live="polite">
        {item ? (
          <>
            <strong>
              {item.from} – {item.to}
            </strong>
            {keys
              .filter((k) => visible[k])
              .map((k) => (
                <span key={k}>
                  <i style={{ background: chartColors[k] }} />
                  {t(k)}: <b>{gel(item[k], language)}</b>
                </span>
              ))}
          </>
        ) : (
          <span>{t("chartHint")}</span>
        )}
      </div>
    </div>
  );
}
export function BookingTrendChart({
  rows,
  language,
}: { rows: StatusBucket[] } & Props) {
  const { ref, width: W } = useChartWidth();
  const t = translator(language),
    [active, setActive] = usePoint(),
    keys = ["completed", "ongoing", "cancelled"] as const,
    max = Math.max(1, ...rows.flatMap((r) => keys.map((k) => r[k]))),
    ceil = Math.ceil(max / 4) * 4,
    slot = (W - L - R) / Math.max(1, rows.length),
    bw = Math.min(30, slot * 0.23),
    y = (v: number) => H - B - (v / ceil) * (H - T - B),
    item = active === null ? null : rows[active];
  return (
    <div ref={ref} className="analytics-chart">
      <div className="analytics-legend">
        {keys.map((k) => (
          <span key={k}>
            <i style={{ background: chartColors[k] }} />
            {t(k)}
          </span>
        ))}
      </div>
      {!rows.some((r) => r.total) && <Empty language={language} />}
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={t("bookingTrend")}>
        <title>{t("bookingTrend")}</title>
        {Array.from({ length: 5 }, (_, i) => (
          <g key={i}>
            <line
              x1={L}
              x2={W - R}
              y1={y((i * ceil) / 4)}
              y2={y((i * ceil) / 4)}
              className="analytics-grid"
            />
            <text x={L - 12} y={y((i * ceil) / 4) + 4} textAnchor="end">
              {(i * ceil) / 4}
            </text>
          </g>
        ))}
        {rows.map((r, i) => (
          <g key={r.period}>
            {keys.map((k, j) => (
              <rect
                key={k}
                x={L + slot * i + slot / 2 + (j - 1.5) * bw}
                y={y(r[k])}
                width={Math.max(1, bw - 2)}
                height={H - B - y(r[k])}
                rx={3}
                fill={chartColors[k]}
              />
            ))}
            {i % Math.max(1, Math.ceil(rows.length / 6)) === 0 && (
              <text x={L + slot * (i + 0.5)} y={H - 15} textAnchor="middle">
                {periodLabel(r.period, language)}
              </text>
            )}
            <rect
              x={L + slot * i}
              y={T}
              width={slot}
              height={H - T - B}
              fill="transparent"
              tabIndex={0}
              role="button"
              aria-label={`${r.from}: ${keys.map((k) => t(k) + " " + r[k]).join(", ")}`}
              onMouseEnter={() => setActive(i)}
              onMouseLeave={() => setActive(null)}
              onFocus={() => setActive(i)}
              onBlur={() => setActive(null)}
            />
          </g>
        ))}
      </svg>
      <div className="analytics-tooltip" aria-live="polite">
        {item && (
          <>
            <strong>
              {item.from} – {item.to}
            </strong>
            {keys.map((k) => (
              <span key={k}>
                {t(k)}: <b>{item[k]}</b>
              </span>
            ))}
          </>
        )}
      </div>
    </div>
  );
}
export function BookingStatusDonut({
  rows,
  language,
  hrefs,
}: { rows: StatusRow[]; hrefs: Record<string, string> } & Props) {
  const t = translator(language),
    total = rows.reduce((n, r) => n + r.count, 0),
    circ = 2 * Math.PI * 86;
  return (
    <div className="analytics-donut">
      <svg viewBox="0 0 240 240" role="img" aria-label={t("status")}>
        <title>{t("status")}</title>
        <circle
          cx={120}
          cy={120}
          r={86}
          fill="none"
          stroke="var(--analytics-track)"
          strokeWidth={28}
        />
        {statusKeys.map((k, index) => {
          const r = rows.find((r) => r.status === k),
            len = ((r?.count ?? 0) / Math.max(1, total)) * circ,
            at =
              (statusKeys
                .slice(0, index)
                .reduce(
                  (n, key) =>
                    n + (rows.find((r) => r.status === key)?.count ?? 0),
                  0,
                ) /
                Math.max(1, total)) *
              circ;
          return (
            <a key={k} href={hrefs[k]} aria-label={`${t(k)}: ${r?.count ?? 0}`}>
              <title>
                {t(k)}: {r?.count ?? 0} (
                {(((r?.count ?? 0) / Math.max(total, 1)) * 100).toFixed(1)}%)
              </title>
              <circle
                cx={120}
                cy={120}
                r={86}
                fill="none"
                stroke={chartColors[statusField[k]]}
                strokeWidth={28}
                strokeDasharray={`${len} ${circ - len}`}
                strokeDashoffset={-at}
                transform="rotate(-90 120 120)"
              />
            </a>
          );
        })}
        <text
          x={120}
          y={118}
          textAnchor="middle"
          className="analytics-donut-total"
        >
          {total}
        </text>
        <text x={120} y={142} textAnchor="middle">
          {t("totalBookings")}
        </text>
      </svg>
      <div className="analytics-donut-legend">
        {statusKeys.map((k) => {
          const r = rows.find((r) => r.status === k);
          return (
            <Link key={k} href={hrefs[k]}>
              <i style={{ background: chartColors[statusField[k]] }} />
              <span>{t(k)}</span>
              <strong>{r?.count ?? 0}</strong>
              <small>
                {(((r?.count ?? 0) / Math.max(1, total)) * 100).toFixed(1)}%
              </small>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
const scale = [
  "#E2E8F0",
  "#DBEAFE",
  "#93C5FD",
  "#60A5FA",
  "#2563EB",
  "#1E3A8A",
];
export function BookingDemandHeatmap({
  rows,
  language,
}: {
  rows: { mode: string; weekday: number; hour: number; count: number }[];
} & Props) {
  const t = translator(language),
    [mode, setMode] = useState("created"),
    [tip, setTip] = useState(""),
    items = rows.filter((r) => r.mode === mode),
    max = Math.max(1, ...items.map((r) => r.count)),
    days = [1, 2, 3, 4, 5, 6, 0],
    day = (n: number) =>
      ({
        ka: ["კვი", "ორშ", "სამ", "ოთხ", "ხუთ", "პარ", "შაბ"],
        en: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
        ru: ["Вс", "Пн", "Вт", "Ср", "Чт", "Пт", "Сб"],
      })[language][n];
  return (
    <>
      <div
        className="analytics-legend"
        role="group"
        aria-label={t("bookingDemand")}
      >
        {["created", "scheduled"].map((m) => (
          <button
            className="ghost"
            key={m}
            aria-pressed={mode === m}
            onClick={() => setMode(m)}
          >
            {t(m === "created" ? "createdDemand" : "scheduledDemand")}
          </button>
        ))}
      </div>
      <div
        className="analytics-heatmap"
        role="table"
        aria-label={t("bookingDemand")}
      >
        <div role="row" className="analytics-heat-row">
          <span />
          {days.map((d) => (
            <strong key={d} role="columnheader">
              {day(d)}
            </strong>
          ))}
        </div>
        {Array.from({ length: 24 }, (_, h) => (
          <div key={h} role="row" className="analytics-heat-row">
            <span role="rowheader">{String(h).padStart(2, "0")}:00</span>
            {days.map((d) => {
              const n =
                  items.find((r) => r.weekday === d && r.hour === h)?.count ??
                  0,
                i = n === 0 ? 0 : Math.min(5, Math.ceil((n / max) * 5)),
                label = `${day(d)}, ${h}:00–${h + 1}:00 · ${t("count")}: ${n}`;
              return (
                <button
                  type="button"
                  role="cell"
                  key={d}
                  style={{
                    background: scale[i],
                    color: i >= 4 ? "#FFFFFF" : "#0F172A",
                  }}
                  title={label}
                  aria-label={label}
                  onFocus={() => setTip(label)}
                  onMouseEnter={() => setTip(label)}
                  onMouseLeave={() => setTip("")}
                  onBlur={() => setTip("")}
                >
                  {n}
                </button>
              );
            })}
          </div>
        ))}
      </div>
      <div className="analytics-heat-legend">
        <span>{t("low")}</span>
        {scale.map((c) => (
          <i key={c} style={{ background: c }} />
        ))}
        <span>{t("high")}</span>
      </div>
      <p className="analytics-tooltip" aria-live="polite">
        {tip || "Asia/Tbilisi"}
      </p>
    </>
  );
}
