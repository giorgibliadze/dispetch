import { requireRoles, hasPermission } from "@/server/platform/access";
import { LinkedRow } from "./linked-row";
import Link from "next/link";
import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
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
import { ManagedSelect } from "../ui/managed-select";
import {
  ActiveFilters,
  RecordCount,
  money,
  queryHref,
  type Params,
} from "./table-tools";
import { BookingActions } from "../business/booking-actions";
import { Exports } from "../business/exports";
const name = (
  r: { nameKa: string; nameEn: string; nameRu: string },
  l: Locale,
) => (l === "ka" ? r.nameKa : l === "ru" ? r.nameRu : r.nameEn);
export async function ReportFilters({
  params,
  language,
  base,
  financial = false,
}: {
  params: Params;
  language: Locale;
  base: string;
  financial?: boolean;
}) {
  const actor = await requireRoles("OWNER", "DISPATCHER");
  const t = translator(language),
    [drivers, services, categories] = await Promise.all([
      hasPermission(actor, "DRIVER_READ")
        ? db.driverProfile.findMany({
            where: { deletedAt: null },
            select: {
              id: true,
              legacyName: true,
              user: { select: { firstName: true, lastName: true } },
            },
            orderBy: { createdAt: "desc" },
          })
        : [],
      hasPermission(actor, "BOOKING_READ")
        ? db.service.findMany({
            select: { id: true, nameKa: true, nameEn: true, nameRu: true },
          })
        : [],
      hasPermission(actor, "BOOKING_READ")
        ? db.vehicleCategory.findMany({
            select: { id: true, nameKa: true, nameEn: true, nameRu: true },
          })
        : [],
    ]);
  return (
    <>
      <form className="platform-filters suite-toolbar">
        <label>
          {t("period")}
          <ManagedSelect name="preset" defaultValue={params.preset ?? "custom"}>
            {[
              "custom",
              "today",
              "last7",
              "currentMonth",
              "previousMonth",
              "currentYear",
            ].map((k) => (
              <option key={k} value={k}>
                {t(k)}
              </option>
            ))}
          </ManagedSelect>
        </label>
        {["from", "to"].map((k) => (
          <label key={k}>
            {t(k)}
            <input type="date" name={k} defaultValue={params[k]} />
          </label>
        ))}
        {!financial && (
          <label>
            {t("dateBasis")}
            <ManagedSelect
              name="basis"
              defaultValue={params.basis ?? "created"}
            >
              {["created", "scheduled", "completed"].map((k) => (
                <option key={k} value={k}>
                  {t(k)}
                </option>
              ))}
            </ManagedSelect>
          </label>
        )}
        <label>
          {t("drivers")}
          <ManagedSelect name="driverId" defaultValue={params.driverId ?? ""}>
            <option value="">{t("all")}</option>
            {drivers.map((r) => (
              <option key={r.id} value={r.id}>
                {r.user
                  ? `${r.user.firstName} ${r.user.lastName}`
                  : r.legacyName}
              </option>
            ))}
          </ManagedSelect>
        </label>
        {(
          [
            ["serviceId", services],
            ["categoryId", categories],
          ] as const
        ).map(([key, rows]) => (
          <label key={key}>
            {t(key === "categoryId" ? "vehicleCategories" : key)}
            <ManagedSelect name={key} defaultValue={params[key] ?? ""}>
              <option value="">{t("all")}</option>
              {rows.map((r) => (
                <option key={r.id} value={r.id}>
                  {name(r, language)}
                </option>
              ))}
            </ManagedSelect>
          </label>
        ))}
        <label>
          {t("q")}
          <input name="q" defaultValue={params.q} maxLength={160} />
        </label>
        <label>
          {t("sort")}
          <ManagedSelect name="sort" defaultValue={params.sort ?? "newest"}>
            {[
              "newest",
              "oldest",
              "priceDesc",
              "priceAsc",
              "name",
              "count",
              "completed",
            ].map((k) => (
              <option key={k} value={k}>
                {t(k)}
              </option>
            ))}
          </ManagedSelect>
        </label>
        <button className="ghost">{t("filter")}</button>
      </form>
      <ActiveFilters base={base} params={params} language={language} />
      <p className="note">{t("reportingNote")}</p>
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
              {[
                "period",
                "COMPLETED",
                "completedValue",
                "earnedCommission",
                "driverPayouts",
              ].map((k) => (
                <th className={k === "period" ? "" : "numeric"} key={k}>
                  {t(k)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.period}>
                <td>{r.period}</td>
                <td className="numeric">{r.completed}</td>
                <td className="numeric">{money(r.gross, language)}</td>
                <td className="numeric">{money(r.commission, language)}</td>
                <td className="numeric">{money(r.payout, language)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th>{t("total")}</th>
              <td className="numeric">
                {rows.reduce((s, r) => s + r.completed, 0)}
              </td>
              {(["gross", "commission", "payout"] as const).map((k) => (
                <td className="numeric" key={k}>
                  {money(total(k), language)}
                </td>
              ))}
            </tr>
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
    pages = Math.max(1, Math.ceil((rows[0]?._records ?? 0) / 20)),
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
              {[
                kind,
                "bookings",
                "COMPLETED",
                "IN_PROGRESS",
                "CANCELLED",
                kind === "drivers" ? "completionRate" : "percentage",
                "completedValue",
                "earnedCommission",
                "driverPayouts",
                ...(kind === "drivers" ? ["payoutStatus"] : []),
              ].map((k, i) => (
                <th className={i ? "numeric" : ""} key={k}>
                  {t(k)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {items.map((r) => (
              <tr key={r.id} className="mg-link-row">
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
                            createdFrom: basis === "created" ? from : undefined,
                            createdTo: basis === "created" ? to : undefined,
                            completedFrom:
                              basis === "completed" ? from : undefined,
                            completedTo: basis === "completed" ? to : undefined,
                            [key]: r.id === "__none__" ? "unassigned" : r.id,
                          })
                    }
                  >
                    {name(r, language)}
                  </Link>
                </td>
                {[r.total, r.completed, r.ongoing, r.cancelled].map((v, i) => (
                  <td className="numeric" key={i}>
                    {v}
                  </td>
                ))}
                <td className="numeric">
                  {(kind === "drivers"
                    ? r.total
                      ? (r.completed / r.total) * 100
                      : 0
                    : totalCompleted
                      ? (r.completed / totalCompleted) * 100
                      : 0
                  ).toFixed(1)}
                  %
                  <div
                    className="mg-progress"
                    aria-hidden="true"
                    style={{ height: 5, marginTop: 5 }}
                  >
                    <span
                      className="completed"
                      style={{
                        width: `${kind === "drivers" ? (r.total ? (r.completed / r.total) * 100 : 0) : totalCompleted ? (r.completed / totalCompleted) * 100 : 0}%`,
                      }}
                    />
                  </div>
                </td>
                {(["gross", "commission", "payout"] as const).map((k) => (
                  <td className="numeric" key={k}>
                    {money(r[k], language)}
                  </td>
                ))}
                {kind === "drivers" && (
                  <td className="numeric">
                    {new Prisma.Decimal(r.unpaid).gt(0)
                      ? `${t("UNPAID")} · ${money(r.unpaid, language)}`
                      : t("PAID")}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th>{t("total")}</th>
              {(["total", "completed", "ongoing", "cancelled"] as const).map(
                (k) => (
                  <td className="numeric" key={k}>
                    {rows[0]?.[
                      ("_" + k) as
                        "_total" | "_completed" | "_ongoing" | "_cancelled"
                    ] ?? 0}
                  </td>
                ),
              )}
              <td className="numeric">—</td>
              {(["gross", "commission", "payout"] as const).map((k) => (
                <td className="numeric" key={k}>
                  {money(sum(k), language)}
                </td>
              ))}
              {kind === "drivers" && <td />}
            </tr>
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
  const d = await managementReport(params),
    t = translator(language),
    f = d.financial,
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
                    {[
                      "status",
                      "bookings",
                      "percentage",
                      "bookingValue",
                      ...(f ? ["recognizedRevenue"] : []),
                      "actions",
                    ].map((k, i) => (
                      <th className={i > 0 && i < 5 ? "numeric" : ""} key={k}>
                        {t(k)}
                      </th>
                    ))}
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
                      <LinkedRow key={status} href={url}>
                        <td>
                          <Link href={url}>
                            <Badge value={status} language={language} />
                          </Link>
                        </td>
                        <td className="numeric">
                          <Link href={url}>{r?.count ?? 0}</Link>
                        </td>
                        <td className="numeric">
                          {(total
                            ? ((r?.count ?? 0) / total) * 100
                            : 0
                          ).toFixed(1)}
                          %
                        </td>
                        <td className="numeric">
                          {money(r?.value ?? "0", language)}
                        </td>
                        <td className="numeric">
                          {money(r?.recognized ?? "0", language)}
                        </td>
                        <td>
                          <Link className="ghost" href={url}>
                            {t("view")}
                          </Link>
                        </td>
                      </LinkedRow>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr>
                    <th>{t("total")}</th>
                    <td className="numeric">{total}</td>
                    <td className="numeric">{total ? "100.0" : "0.0"}%</td>
                    <td className="numeric">
                      {money(value.toFixed(2), language)}
                    </td>
                    {f && (
                      <td className="numeric">
                        {money(recognized.toFixed(2), language)}
                      </td>
                    )}
                    <td />
                  </tr>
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
              aria-label={`${t("companyShare")} / ${t("driverShare")}`}
            >
              <span className="company" style={{ width: "15%" }} />
              <span className="driver" style={{ width: "85%" }} />
            </div>
            <div className="mg-split-labels">
              <div>
                {t("companyShare")}
                <strong>{money(f.totals.commission, language)}</strong>
              </div>
              <div>
                {t("driverShare")}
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
                      {[
                        "reference",
                        "completionDate",
                        "customerName",
                        "drivers",
                        "serviceId",
                        "completedValue",
                        "commissionRate",
                        "earnedCommission",
                        "driverPayouts",
                        "customerPayment",
                        "payoutStatus",
                        "actions",
                      ].map((k, i) => (
                        <th
                          key={k}
                          className={i >= 5 && i <= 8 ? "numeric" : ""}
                        >
                          {t(k)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {f.ledger.map((r) => (
                      <tr key={r.id}>
                        <td>
                          <Link href={"/management/bookings/" + r.id}>
                            {r.reference}
                          </Link>
                        </td>
                        <td>
                          {r.completionDate
                            ? date(r.completionDate, language)
                            : "—"}
                        </td>
                        <td>{r.customerName}</td>
                        <td>
                          {r.assignedDriver?.user
                            ? `${r.assignedDriver.user.firstName} ${r.assignedDriver.user.lastName}`
                            : (r.assignedDriver?.legacyName ?? "—")}
                        </td>
                        <td>{r.service ? name(r.service, language) : "—"}</td>
                        <td className="numeric">{money(r.gross, language)}</td>
                        <td className="numeric">15%</td>
                        <td className="numeric">
                          {money(r.commission, language)}
                        </td>
                        <td className="numeric">{money(r.payout, language)}</td>
                        <td>
                          <Badge value="PAID" language={language} />
                        </td>
                        <td>{t(r.payoutPaid ? "PAID" : "UNPAID")}</td>
                        <td>
                          <BookingActions
                            id={r.id}
                            completed
                            owner
                            version={r.version}
                            language={language}
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr>
                      <th colSpan={5}>{t("total")}</th>
                      <td className="numeric">
                        {money(f.totals.gross, language)}
                      </td>
                      <td className="numeric">15%</td>
                      <td className="numeric">
                        {money(f.totals.commission, language)}
                      </td>
                      <td className="numeric">
                        {money(f.totals.payout, language)}
                      </td>
                      <td colSpan={3} />
                    </tr>
                  </tfoot>
                </table>
              </div>
              {!f.ledger.length && <Empty language={language} />}
              <Pager
                page={d.filters.page}
                pages={Math.max(1, Math.ceil(f.total / 25))}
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
