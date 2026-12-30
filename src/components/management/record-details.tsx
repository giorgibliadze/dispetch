import { db } from "@/lib/db";
import type { ReactNode } from "react";
import Link from "next/link";
import Image from "next/image";
import { UserRound } from "lucide-react";
import { hasPermission, type Actor } from "@/server/platform/access";
import { bookingDetails } from "@/server/platform/bookings";
import { driverDetails, availableDrivers } from "@/server/platform/drivers";
import { translator, type Locale } from "@/lib/platform-i18n";
import { cleanLegacyName } from "@/lib/driver-name";
import { gel } from "@/lib/analytics-format";
import { earnedFinance } from "@/server/business/finance";
import { activeInvoice } from "@/server/business/invoices";
import {
  ApiForm,
  Panel,
  Badge,
  fields,
  bookingFields,
  profileFields,
  choices,
  statuses,
  approvals,
  date,
} from "../platform/server-ui";
import { Pricing } from "../business/pricing";
import { Documents } from "../business/documents";
import { Capabilities } from "../business/capabilities";
import { Schedule } from "../business/schedule";
import { PublicProfileReview } from "../public/management-panels";
import { RequestInformation } from "../public/request-information";
import { EditDialog } from "./edit-dialog";
import { RecordDetails } from "./record-drawer";
import { RecordActions } from "./record-actions";
import { InvoiceDownload } from "./invoice-download";
import { ListPagination } from "./list-pagination";
import { CompactBookingTable } from "./compact-tables";
import type { Params } from "./table-tools";
export function DetailFields({
  entries,
  language,
}: {
  entries: [string, ReactNode][];
  language: Locale;
}) {
  const t = translator(language);
  return (
    <dl className="record-fields">
      {entries.map(([key, value]) => (
        <div key={key}>
          <dt>{t(key)}</dt>
          <dd>{value ?? "—"}</dd>
        </div>
      ))}
    </dl>
  );
}
const localized = (
  row: { nameKa: string; nameEn: string; nameRu: string } | null | undefined,
  language: Locale,
) =>
  row?.[
    language === "ka" ? "nameKa" : language === "ru" ? "nameRu" : "nameEn"
  ] ?? "—";
const driverName = (
  row:
    | {
        user: { firstName: string; lastName: string } | null;
        legacyName: string;
      }
    | null
    | undefined,
) =>
  row
    ? row.user
      ? row.user.firstName + " " + row.user.lastName
      : cleanLegacyName(row.legacyName)
    : "—";

export async function BookingRecordDetails({
  id,
  user,
  language,
  params,
  closeHref,
}: {
  id: string;
  user: Actor;
  language: Locale;
  params: Params;
  closeHref?: string;
}) {
  const booking = await bookingDetails(id),
    t = translator(language),
    drivers = hasPermission(user, "BOOKING_ASSIGN")
      ? await availableDrivers(booking.vehicleCategoryId || undefined)
      : [];
  const audit =
    user.role === "OWNER"
      ? await db.auditLog.findMany({
          where: { resourceType: "Booking", resourceId: id },
          select: {
            id: true,
            action: true,
            createdAt: true,
            actor: { select: { firstName: true, lastName: true } },
          },
          orderBy: [{ createdAt: "desc" }, { id: "asc" }],
          take: 50,
        })
      : [];
  const issued =
    user.role === "OWNER" && booking.status === "COMPLETED"
      ? await activeInvoice(id)
      : null;
  const editor = (
    <>
      {user.role === "OWNER" && booking.priceSnapshot === null && (
        <Pricing language={language} booking={booking} />
      )}
      {user.role === "OWNER" && booking.status === "COMPLETED" && (
        <Panel title={t("invoiceSection")}>
          <div className="invoice-panel">
            <p className={issued ? "invoice-state issued" : "invoice-state"}>
              {issued
                ? `${t("invoiceIssuedAs")}: ${issued.number} · ${date(issued.issuedAt, language)}`
                : t("invoiceNotIssued")}
            </p>
            <InvoiceDownload id={id} language={language} />
            <div className="invoice-details">
              <p className="note">
                {t("invoiceNoteHint")}
                {issued && " " + t("invoiceNoteReissue")}
              </p>
              <ApiForm
                endpoint={`/api/management/bookings/${id}/invoice`}
                method="PATCH"
                language={language}
                confirmation={!!issued}
                hidden={{ confirmed: true }}
                fields={[
                  {
                    name: "invoiceNote",
                    label: "invoiceNote",
                    type: "textarea",
                    optional: true,
                    value: booking.invoiceNote,
                  },
                ]}
                label="saveInvoiceDetails"
              />
            </div>
            {issued && (
              <details className="invoice-void">
                <summary>{t("voidInvoice")}</summary>
                <ApiForm
                  endpoint={`/api/management/bookings/${id}/invoice`}
                  method="DELETE"
                  language={language}
                  confirmation
                  hidden={{ confirmed: true }}
                  fields={fields(["reason"])}
                  label="voidInvoice"
                />
              </details>
            )}
          </div>
        </Panel>
      )}
      {hasPermission(user, "BOOKING_WRITE") && (
        <Panel title={t("edit")}>
          <ApiForm
            endpoint={`/api/management/bookings/${id}`}
            method="PATCH"
            language={language}
            hidden={{ version: booking.version }}
            fields={fields([...bookingFields, "internalNotes"], {
              ...booking,
              transportationDate: booking.transportationDate
                .toISOString()
                .slice(0, 10),
            })}
          />
        </Panel>
      )}
      {hasPermission(user, "BOOKING_ASSIGN") &&
        booking.status === "IN_PROGRESS" && (
          <Panel title={t("assignment")}>
            <ApiForm
              endpoint={`/api/management/bookings/${id}/assignment`}
              language={language}
              hidden={{ version: booking.version, confirmed: true }}
              confirmation
              fields={[
                {
                  name: "driverId",
                  label: "assignment",
                  value: booking.assignedDriverId || "",
                  options: [
                    { value: "", label: t("unassigned") },
                    ...drivers.map((driver) => ({
                      value: driver.id,
                      label: driver.user
                        ? `${driver.user.firstName} ${driver.user.lastName} · ${driver.licensePlate}`
                        : cleanLegacyName(driver.legacyName),
                    })),
                  ],
                  optional: true,
                },
                ...fields(["reason"]),
              ]}
            />
          </Panel>
        )}
      {hasPermission(user, "BOOKING_WRITE") &&
        booking.status === "IN_PROGRESS" && (
          <Panel title={t("calendar")}>
            <ApiForm
              endpoint={`/api/management/bookings/${id}/time`}
              method="PATCH"
              language={language}
              confirmation
              hidden={{ version: booking.version, confirmed: true }}
              fields={[
                {
                  name: "date",
                  type: "date",
                  value: booking.transportationDate.toISOString().slice(0, 10),
                },
                {
                  name: "time",
                  type: "time",
                  value: booking.preferredTime || "",
                },
                {
                  name: "durationMinutes",
                  type: "number",
                  value: booking.durationMinutes ?? 60,
                  min: 5,
                  max: 1440,
                },
              ]}
            />
          </Panel>
        )}
      {hasPermission(user, "BOOKING_STATUS") && (
        <Panel title={t("status")}>
          <ApiForm
            endpoint={`/api/management/bookings/${id}/status`}
            language={language}
            confirmation
            hidden={{ version: booking.version, confirmed: true }}
            fields={[
              {
                name: "status",
                value: booking.status,
                options: choices(statuses, language),
              },
              ...fields(["reason"]),
            ]}
          />
        </Panel>
      )}
    </>
  );
  const general = (
    <DetailFields
      language={language}
      entries={[
        ["customerName", booking.customerName],
        ["customerPhone", booking.customerPhone],
        ["customerEmail", booking.customerEmail],
        ["serviceId", localized(booking.service, language)],
        ["assignment", driverName(booking.assignedDriver)],
        ["preferredDriver", driverName(booking.preferredDriver)],
        ["pickup", booking.pickup],
        ["destination", booking.destination],
        ["transportationDate", date(booking.transportationDate, language)],
        ["preferredTime", booking.preferredTime],
        [
          "requestedStart",
          booking.requestedStart
            ? new Intl.DateTimeFormat(language, {
                dateStyle: "medium",
                timeStyle: "short",
                timeZone: "Asia/Tbilisi",
              }).format(booking.requestedStart)
            : null,
        ],
        [
          "requestedEnd",
          booking.requestedEnd
            ? new Intl.DateTimeFormat(language, {
                dateStyle: "medium",
                timeStyle: "short",
                timeZone: "Asia/Tbilisi",
              }).format(booking.requestedEnd)
            : null,
        ],
        ["durationMinutes", booking.durationMinutes],
        [
          "priceSnapshot",
          booking.priceSnapshot
            ? gel(booking.priceSnapshot.toFixed(2), language)
            : t("pricePending"),
        ],
        ["customerNote", booking.customerNote],
        ["internalNotes", booking.internalNotes],
        ["cancellationReason", booking.cancellationReason],
        [
          "completionDate",
          booking.completionDate
            ? date(booking.completionDate, language)
            : null,
        ],
        ["createdAt", date(booking.createdAt, language)],
        ["updatedAt", date(booking.updatedAt, language)],
      ]}
    />
  );
  const vehicle = (
    <>
      <DetailFields
        language={language}
        entries={[
          ["vehicle", booking.vehicle],
          ["manufacturer", booking.manufacturer],
          ["model", booking.model],
          ["productionYear", booking.productionYear],
          ["vehicleCategory", localized(booking.vehicleCategory, language)],
          [
            "vehicleBodyType",
            booking.vehicleBodyType ? t(booking.vehicleBodyType) : null,
          ],
          ["vin", booking.vin],
          ["containerNumber", booking.containerNumber],
          [
            "vehicleCondition",
            booking.vehicleCondition ? t(booking.vehicleCondition) : null,
          ],
          [
            "engineStarts",
            booking.engineStarts === null
              ? "—"
              : t(booking.engineStarts ? "yes" : "no"),
          ],
          [
            "vehicleDrives",
            booking.vehicleDrives === null
              ? "—"
              : t(booking.vehicleDrives ? "yes" : "no"),
          ],
          ["transporterTypeId", localized(booking.transporterType, language)],
          ["vehicleAdditionalInfo", booking.vehicleAdditionalInfo],
        ]}
      />
      <RequestInformation booking={booking} language={language} management />
    </>
  );
  const photos = (
    <div className="record-photos">
      {booking.photos.map((photo) => (
        <a
          href={"/api/media/" + photo.imageId}
          key={photo.id}
          target="_blank"
          rel="noopener noreferrer"
        >
          <Image
            unoptimized
            src={"/api/media/" + photo.imageId}
            width={600}
            height={400}
            alt={t("vehicle")}
          />
        </a>
      ))}
    </div>
  );
  const documents = (
    <>
      {booking.customerId ? (
        <Documents
          scope="CUSTOMER"
          targetId={booking.customerId}
          language={language}
          canUpload={false}
          canReview={false}
        />
      ) : (
        <p>{t("noDocuments")}</p>
      )}
      {photos}
    </>
  );
  const history = (
    <>
      <DetailFields
        language={language}
        entries={[
          ["createdAt", date(booking.createdAt, language)],
          ["updatedAt", date(booking.updatedAt, language)],
        ]}
      />
      <ol className="platform-history">
        {[
          ...audit.map((row) => ({
            id: "audit-" + row.id,
            at: row.createdAt,
            node: (
              <>
                <span>{t(row.action)}</span>
                <p>
                  {row.actor
                    ? row.actor.firstName + " " + row.actor.lastName
                    : "—"}
                </p>
              </>
            ),
          })),
          ...booking.statusHistory.map((row) => ({
            id: row.id,
            at: row.createdAt,
            node: (
              <>
                {row.fromStatus && (
                  <>
                    <Badge value={row.fromStatus} language={language} /> →{" "}
                  </>
                )}
                <Badge value={row.toStatus} language={language} />
                <p>
                  {row.actor
                    ? row.actor.firstName + " " + row.actor.lastName
                    : "—"}
                </p>
                <p>{row.reason}</p>
              </>
            ),
          })),
          ...booking.assignmentHistory.map((row) => ({
            id: row.id,
            at: row.createdAt,
            node: (
              <>
                <span>
                  {t("assignment")}: {driverName(row.previousDriver)} →{" "}
                  {driverName(row.nextDriver)}
                </span>
                <p>
                  {row.actor
                    ? row.actor.firstName + " " + row.actor.lastName
                    : "—"}
                </p>
                <p>{row.reason}</p>
              </>
            ),
          })),
        ]
          .sort(
            (a, b) =>
              b.at.getTime() - a.at.getTime() || a.id.localeCompare(b.id),
          )
          .map((row) => (
            <li key={row.id}>
              <time>{date(row.at, language)}</time>
              {row.node}
            </li>
          ))}
      </ol>
      {user.role === "OWNER" && (
        <Link
          className="ghost"
          href={"/management/audit?q=" + encodeURIComponent(id)}
        >
          {t("audit")}
        </Link>
      )}
    </>
  );
  return (
    <RecordDetails
      title={booking.reference}
      language={language}
      closeHref={closeHref}
      initialEdit={params.edit === "true"}
      status={<Badge value={booking.status} language={language} />}
      tabs={[
        { id: "general", label: t("generalInformation"), content: general },
        { id: "vehicle", label: t("vehicleInformation"), content: vehicle },
        { id: "documents", label: t("documentsPhotos"), content: documents },
        { id: "history", label: t("bookingHistory"), content: history },
      ]}
      editor={
        hasPermission(user, "BOOKING_WRITE") ||
        hasPermission(user, "BOOKING_ASSIGN") ||
        hasPermission(user, "BOOKING_STATUS") ||
        user.role === "OWNER"
          ? editor
          : undefined
      }
      actions={
        <RecordActions
          kind="bookings"
          id={id}
          version={booking.version}
          completed={booking.status === "COMPLETED"}
          owner={user.role === "OWNER"}
          archived={!!booking.archivedAt}
          canEdit={false}
          language={language}
          viewHref={"/management/bookings/" + id}
          editHref={"/management/bookings/" + id}
          navigation={false}
          closeHref={closeHref}
        />
      }
    />
  );
}

export async function DriverRecordDetails({
  id,
  user,
  language,
  params,
  closeHref,
}: {
  id: string;
  user: Actor;
  language: Locale;
  params: Params;
  closeHref?: string;
}) {
  const driver = await driverDetails(id, { page: params.detailPage ?? "1" }),
    t = translator(language),
    name = driverName(driver),
    photo = driver.photos.find((p) => p.kind === "PROFILE");
  const editor = (
    <>
      {driver.user && hasPermission(user, "DRIVER_WRITE") && (
        <ApiForm
          endpoint={`/api/management/drivers/${id}`}
          method="PATCH"
          language={language}
          fields={fields(profileFields, { ...driver, ...driver.user })}
        />
      )}
      {driver.user && user.role === "OWNER" && (
        <Panel title={t("accountStatus")}>
          <ApiForm
            language={language}
            endpoint={`/api/management/drivers/${id}/account`}
            method="PATCH"
            confirmation
            hidden={{ confirmed: true }}
            fields={[
              { name: "email", type: "email", value: driver.user.email },
              { name: "phone", type: "tel", value: driver.user.phone },
              {
                name: "isActive",
                type: "checkbox",
                optional: true,
                value: driver.user.isActive,
              },
            ]}
          />
          <EditDialog title={t("password")} language={language}>
            <ApiForm
              language={language}
              endpoint={`/api/management/drivers/${id}/password`}
              confirmation
              hidden={{ confirmed: true }}
              fields={fields(["password", "passwordConfirmation"])}
            />
          </EditDialog>
        </Panel>
      )}
      <Panel title={t("vehicleCategoriesTab")}>
        <Capabilities driverId={id} language={language} />
        {driver.user && (
          <PublicProfileReview id={id} actor={user} language={language} />
        )}
      </Panel>
    </>
  );
  const personal = (
    <>
      <div className="record-profile-heading">
        <span className="record-avatar">
          {photo ? (
            <Image
              unoptimized
              src={"/api/media/" + photo.imageId}
              width={40}
              height={40}
              alt=""
            />
          ) : (
            <UserRound size={22} />
          )}
        </span>
        <strong>{name}</strong>
      </div>
      <DetailFields
        language={language}
        entries={[
          ["driverFullName", name],
          ["phone", driver.user?.phone],
          ["email", driver.user?.email],
          ["accountStatus", t(driver.user?.isActive ? "active" : "inactive")],
          ["approval", t(driver.approvalStatus)],
          ["availability", t(driver.availability)],
          ["currentWorkload", driver.activeCount],
          ["completed", driver.completedCount],
          ["publicDisplayName", driver.publicDisplayName],
          [
            "personalId",
            driver.personalIdLast4 ? "•••••••" + driver.personalIdLast4 : "—",
          ],
          ["createdAt", date(driver.createdAt, language)],
          ["updatedAt", date(driver.updatedAt, language)],
          ["publicDescription", driver.publicDescription],
          ["serviceAreas", driver.serviceAreas.join(", ")],
        ]}
      />
      {driver.user && hasPermission(user, "DRIVER_REVIEW") && (
        <Panel title={t("approval")}>
          <ApiForm
            endpoint={`/api/management/drivers/${id}/approval`}
            language={language}
            confirmation
            hidden={{ confirmed: true }}
            fields={[
              {
                name: "status",
                label: "approval",
                value: driver.approvalStatus,
                options: choices(approvals, language),
              },
              ...fields(["reason"]),
            ]}
          />
        </Panel>
      )}
    </>
  );
  const vehicle = (
    <>
      <DetailFields
        language={language}
        entries={[
          ["vehicleDescription", driver.vehicleDescription],
          ["licensePlate", driver.licensePlate],
          ["capacity", driver.capacity],
          [
            "vehicleCategories",
            driver.categories
              .map((r) => localized(r.category, language))
              .join(", "),
          ],
          [
            "transporterTypeId",
            driver.capabilities
              .map((r) => localized(r.transporterType, language))
              .filter((s) => s !== "—")
              .join(", "),
          ],
          [
            "services",
            driver.capabilities
              .map((r) => localized(r.service, language))
              .join(", "),
          ],
        ]}
      />
      <div className="record-photos">
        {driver.photos
          .filter((photo) => photo.kind !== "PROFILE")
          .map((photo) => (
            <a
              key={photo.id}
              href={"/api/media/" + photo.imageId}
              target="_blank"
              rel="noopener noreferrer"
            >
              <Image
                unoptimized
                src={"/api/media/" + photo.imageId}
                width={600}
                height={400}
                alt={t("vehicle")}
              />
            </a>
          ))}
      </div>
    </>
  );
  const tabs = [
    { id: "personal", label: t("personalInformation"), content: personal },
    { id: "vehicle", label: t("vehicleCategoriesTab"), content: vehicle },
    {
      id: "documents",
      label: t("documents"),
      content: hasPermission(user, "DRIVER_REVIEW") ? (
        <Documents
          scope="DRIVER"
          targetId={id}
          language={language}
          canUpload={user.role === "OWNER"}
          canReview
        />
      ) : (
        <p>{t("restrictedSection")}</p>
      ),
    },
    {
      id: "schedule",
      label: t("schedule"),
      content:
        user.role === "OWNER" ? (
          <Schedule driverId={id} language={language} />
        ) : (
          <p>{t("restrictedSection")}</p>
        ),
    },
    {
      id: "bookings",
      label: t("bookings"),
      content: (
        <>
          <CompactBookingTable
            items={driver.bookings}
            language={language}
            params={{}}
            owner={user.role === "OWNER"}
            canEdit={hasPermission(user, "BOOKING_WRITE")}
          />
          <ListPagination
            language={language}
            params={params}
            base={
              closeHref ? "/management/drivers" : "/management/drivers/" + id
            }
            page={driver.page}
            pages={driver.pages}
            total={driver.total}
            pageKey="detailPage"
          />
          <Link
            className="ghost"
            href={"/management/bookings?archived=all&driverId=" + id}
          >
            {t("allBookingHistory")}
          </Link>
        </>
      ),
    },
  ];
  if (user.role === "OWNER")
    tabs.push({
      id: "finance",
      label: t("financialStatistics"),
      content: <DriverFinancialDetails id={id} language={language} />,
    });
  return (
    <RecordDetails
      title={name || t("drivers")}
      status={
        <>
          <Badge value={driver.approvalStatus} language={language} />
          <span className="tag">
            {t(driver.user?.isActive ? "active" : "inactive")}
          </span>
        </>
      }
      tabs={tabs}
      editor={user.role === "OWNER" ? editor : undefined}
      actions={
        <RecordActions
          kind="drivers"
          id={id}
          language={language}
          owner={user.role === "OWNER" && !!driver.user}
          archived={!!driver.deletedAt}
          canEdit={false}
          navigation={false}
          viewHref={"/management/drivers/" + id}
          editHref={"/management/drivers/" + id}
          closeHref={closeHref}
        />
      }
      language={language}
      closeHref={closeHref}
      initialEdit={params.edit === "true"}
    />
  );
}
async function DriverFinancialDetails({
  id,
  language,
}: {
  id: string;
  language: Locale;
}) {
  const data = await earnedFinance({ driverId: id });
  return (
    <DetailFields
      language={language}
      entries={Object.entries(data.totals).map(([key, value]) => [
        key,
        gel(value, language),
      ])}
    />
  );
}
