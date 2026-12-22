import { cleanLegacyName } from "@/lib/driver-name";
import { translator, type Locale } from "@/lib/platform-i18n";
import { Panel, Empty } from "./server-ui";
type Analytics = {
  periods: {
    label: string;
    revenue: string;
    expenses: string;
    profit: string;
    bookings: number;
  }[];
  statuses: Record<string, number>;
  driverPerformance: {
    driver:
      | {
          legacyName: string;
          user: { firstName: string; lastName: string } | null;
        }
      | undefined;
    completed: number;
  }[];
};
// Decimal strings are converted only for CSS geometry; all totals are calculated with Prisma.Decimal.
export function Charts({
  data,
  language,
}: {
  data: Analytics;
  language: Locale;
}) {
  const t = translator(language);
  const sets = [
    {
      title: "revenue",
      rows: data.periods.map((row) => ({
        label: row.label,
        value: row.revenue,
      })),
    },
    {
      title: "expenses",
      rows: data.periods.map((row) => ({
        label: row.label,
        value: row.expenses,
      })),
    },
    {
      title: "profit",
      rows: data.periods.map((row) => ({
        label: row.label,
        value: row.profit,
      })),
    },
    {
      title: "bookings",
      rows: data.periods.map((row) => ({
        label: row.label,
        value: row.bookings,
      })),
    },
    {
      title: "status",
      rows: Object.entries(data.statuses).map(([key, value]) => ({
        label: t(key),
        value,
      })),
    },
    {
      title: "performance",
      rows: data.driverPerformance.map((row) => ({
        label: row.driver?.user
          ? `${row.driver.user.firstName} ${row.driver.user.lastName}`
          : cleanLegacyName(row.driver?.legacyName || "") || "—",
        value: row.completed,
      })),
    },
  ];
  return (
    <div className="suite-grid platform-charts">
      {sets.map((set) => {
        const max = Math.max(
          1,
          ...set.rows.map((row) => Math.abs(Number(row.value))),
        );
        return (
          <Panel key={set.title} title={t(set.title)}>
            {set.rows.length ? (
              <div
                className="platform-bars"
                role="img"
                aria-label={t(set.title)}
              >
                {set.rows.map((row, index) => (
                  <div className="platform-bar" key={index}>
                    <span>{row.label}</span>
                    <div>
                      <i
                        style={{
                          width: `${(Math.abs(Number(row.value)) / max) * 100}%`,
                        }}
                      />
                    </div>
                    <strong>{row.value}</strong>
                  </div>
                ))}
              </div>
            ) : (
              <Empty language={language} />
            )}
          </Panel>
        );
      })}
    </div>
  );
}
