import Link from "next/link";
import Image from "next/image";
import { UserRound } from "lucide-react";
import type { Prisma } from "@prisma/client";
import type { compactBookingSelect } from "@/server/platform/selections";
import type { listDrivers } from "@/server/platform/drivers";
import { translator, type Locale } from "@/lib/platform-i18n";
import { gel } from "@/lib/analytics-format";
import { cleanLegacyName } from "@/lib/driver-name";
import { Badge, Empty } from "../platform/server-ui";
import type { Params } from "./table-tools";
import { RecordRow } from "./record-row";
import { RecordActions } from "./record-actions";
import { recordHref } from "./record-navigation";
export type CompactBooking = Prisma.BookingGetPayload<{
  select: typeof compactBookingSelect;
}>;
export function CompactBookingTable({
  items,
  language,
  params,
  owner,
  canEdit,
  base = "/management/bookings",
}: {
  items: CompactBooking[];
  language: Locale;
  params: Params;
  owner: boolean;
  canEdit: boolean;
  base?: string;
}) {
  const t = translator(language);
  return items.length ? (
    <div className="platform-table-wrap compact-record-wrap">
      <table
        role="table"
        aria-label={t("bookings")}
        className="compact-record-table compact-bookings"
      >
        <thead role="rowgroup">
          <tr role="row">
            {[
              "bookingCustomer",
              "vehicle",
              "recordPrice",
              "status",
              "actions",
            ].map((k) => (
              <th
                role="columnheader"
                key={k}
                className={
                  k === "recordPrice"
                    ? "numeric"
                    : k === "actions"
                      ? "record-action-cell"
                      : ""
                }
              >
                {t(k)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody role="rowgroup">
          {items.map((r) => {
            const href = recordHref(base, params, r.id),
              vehicle =
                [r.manufacturer, r.model].filter(Boolean).join(" ") ||
                r.vehicle,
              category =
                r.vehicleCategory?.[
                  language === "ka"
                    ? "nameKa"
                    : language === "ru"
                      ? "nameRu"
                      : "nameEn"
                ];
            return (
              <RecordRow key={r.id} href={href}>
                <td role="cell" data-label={t("bookingCustomer")}>
                  <Link
                    className="record-primary"
                    href={href}
                    scroll={false}
                    prefetch={false}
                    title={r.reference}
                  >
                    {r.reference}
                  </Link>
                  <small title={r.customerName}>{r.customerName}</small>
                </td>
                <td role="cell" data-label={t("vehicle")}>
                  <span className="record-primary" title={vehicle}>
                    {vehicle || "—"}
                  </span>
                  <small title={category}>{category || "—"}</small>
                </td>
                <td
                  role="cell"
                  className="numeric"
                  data-label={t("priceSnapshot")}
                >
                  {r.priceSnapshot === null
                    ? t("pricePending")
                    : r.priceCurrency === "GEL"
                      ? gel(r.priceSnapshot.toFixed(2), language)
                      : `${r.priceSnapshot.toFixed(2)} ${r.priceCurrency}`}
                </td>
                <td role="cell" data-label={t("status")}>
                  <Badge value={r.status} language={language} />
                </td>
                <td
                  role="cell"
                  className="record-action-cell"
                  data-label={t("actions")}
                >
                  <RecordActions
                    kind="bookings"
                    id={r.id}
                    version={r.version}
                    completed={r.status === "COMPLETED"}
                    owner={owner}
                    canEdit={canEdit}
                    language={language}
                    viewHref={href}
                    editHref={recordHref(base, params, r.id, true)}
                  />
                </td>
              </RecordRow>
            );
          })}
        </tbody>
      </table>
    </div>
  ) : (
    <Empty language={language} />
  );
}
export function CompactDriverTable({
  items,
  language,
  params,
  owner,
}: {
  items: Awaited<ReturnType<typeof listDrivers>>["items"];
  language: Locale;
  params: Params;
  owner: boolean;
}) {
  const t = translator(language),
    base = "/management/drivers";
  return items.length ? (
    <div className="platform-table-wrap compact-record-wrap">
      <table
        role="table"
        aria-label={t("drivers")}
        className="compact-record-table compact-drivers"
      >
        <thead role="rowgroup">
          <tr role="row">
            {["drivers", "currentWorkload", "availability", "actions"].map(
              (k) => (
                <th
                  role="columnheader"
                  key={k}
                  className={
                    k === "actions"
                      ? "record-action-cell"
                      : k === "currentWorkload"
                        ? "numeric"
                        : ""
                  }
                >
                  {t(k)}
                </th>
              ),
            )}
          </tr>
        </thead>
        <tbody role="rowgroup">
          {items.map((r) => {
            const href = recordHref(base, params, r.id),
              name = r.user
                ? `${r.user.firstName} ${r.user.lastName}`
                : cleanLegacyName(r.legacyName),
              state = r.operationalState;
            return (
              <RecordRow key={r.id} href={href}>
                <td role="cell" data-label={t("drivers")}>
                  <div className="record-person">
                    <span className="record-avatar">
                      {r.photos[0] ? (
                        <Image
                          unoptimized
                          src={"/api/media/" + r.photos[0].imageId}
                          width={36}
                          height={36}
                          alt=""
                        />
                      ) : (
                        <UserRound size={20} />
                      )}
                    </span>
                    <div>
                      <Link
                        href={href}
                        className="record-primary"
                        scroll={false}
                        prefetch={false}
                        title={name}
                      >
                        {name || "—"}
                      </Link>
                      <small>{r.user?.phone || "—"}</small>
                    </div>
                  </div>
                </td>
                <td
                  role="cell"
                  className="numeric"
                  data-label={t("currentWorkload")}
                >
                  {r._count.bookings}
                </td>
                <td role="cell" data-label={t("availability")}>
                  <span
                    className={
                      "tag record-availability state-" + state.toLowerCase()
                    }
                  >
                    {t(state)}
                  </span>
                </td>
                <td
                  role="cell"
                  className="record-action-cell"
                  data-label={t("actions")}
                >
                  <RecordActions
                    kind="drivers"
                    id={r.id}
                    owner={owner && !!r.user}
                    canEdit={owner}
                    language={language}
                    viewHref={href}
                    editHref={recordHref(base, params, r.id, true)}
                  />
                </td>
              </RecordRow>
            );
          })}
        </tbody>
      </table>
    </div>
  ) : (
    <Empty language={language} />
  );
}
