import { earnedFinance } from "@/server/business/finance";
import { pricingConfig } from "@/server/business/pricing";
import { financeReferences } from "@/server/platform/finance";
import { Metrics, Panel } from "../platform/server-ui";
import { ManagedSelect } from "@/components/ui/managed-select";
import { translator, type Locale } from "@/lib/platform-i18n";
export async function FinanceOverview({
  language,
  params,
}: {
  language: Locale;
  params: Record<string, string | undefined>;
}) {
  const data = await earnedFinance(params),
    config = await pricingConfig(),
    refs = await financeReferences(),
    t = translator(language);
  const max = Math.max(1, ...data.periods.map((r) => Number(r.gross)));
  return (
    <>
      <form className="suite-toolbar platform-filters">
        {["from", "to"].map((name) => (
          <label key={name}>
            {t(name)}
            <input type="date" name={name} defaultValue={params[name]} />
          </label>
        ))}
        {["month", "year"].map((name) => (
          <label key={name}>
            {t(name)}
            <input
              type="number"
              name={name}
              min={name === "month" ? 1 : 2000}
              max={name === "month" ? 12 : 2200}
              defaultValue={params[name]}
            />
          </label>
        ))}
        <label>
          {t("drivers")}
          <ManagedSelect name="driverId" defaultValue={params.driverId || ""}>
            <option value="">{t("all")}</option>
            {refs.drivers.map((row) => (
              <option key={row.id} value={row.id}>
                {row.user
                  ? `${row.user.firstName} ${row.user.lastName}`
                  : row.legacyName}
              </option>
            ))}
          </ManagedSelect>
        </label>
        <label>
          {t("serviceId")}
          <ManagedSelect name="serviceId" defaultValue={params.serviceId || ""}>
            <option value="">{t("all")}</option>
            {config.services.map((row) => (
              <option key={row.id} value={row.id}>
                {language === "ka"
                  ? row.nameKa
                  : language === "ru"
                    ? row.nameRu
                    : row.nameEn}
              </option>
            ))}
          </ManagedSelect>
        </label>
        <label>
          {t("group")}
          <ManagedSelect name="group" defaultValue={params.group || "month"}>
            {["month", "year"].map((v) => (
              <option key={v} value={v}>
                {t(v)}
              </option>
            ))}
          </ManagedSelect>
        </label>
        <button className="ghost">{t("filter")}</button>
      </form>
      <Metrics values={data.totals} language={language} money />
      {data.unpricedCompleted > 0 && (
        <p className="note">
          {t("unpricedCompleted")}: {data.unpricedCompleted}
        </p>
      )}
      <Panel title={t("earnedCommission")}>
        <div className="platform-chart">
          {data.periods.map((row) => (
            <div className="platform-chart-row" key={row.period}>
              <span>{row.period}</span>
              <div>
                <div
                  className="chart-revenue"
                  style={{ width: `${(Number(row.gross) / max) * 100}%` }}
                  aria-label={`${t("completedGross")}: ${row.gross}`}
                />
                <div
                  className="chart-expenses"
                  style={{ width: `${(Number(row.commission) / max) * 100}%` }}
                  aria-label={`${t("earnedCommission")}: ${row.commission}`}
                />
              </div>
              <span>
                {row.gross} / {row.commission} GEL
              </span>
            </div>
          ))}
        </div>
      </Panel>
    </>
  );
}
