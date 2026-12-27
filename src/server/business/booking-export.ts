import "server-only";
import { PassThrough, Readable } from "node:stream";
import { once } from "node:events";
import { Prisma } from "@prisma/client";
import ExcelJS from "exceljs";
import { db } from "@/lib/db";
import { csv, spreadsheetCell } from "./export-format";
const header = [
  "Reference",
  "Customer",
  "Phone",
  "Vehicle",
  "Container",
  "Pickup",
  "Destination",
  "Status",
  "Transport date",
  "Price",
  "Currency",
  "Created at",
  "Driver",
  "Archived",
  "Archived at",
];
// Only business-facing fields: never export identity images/IDs, internal finance, credentials or tokens.
const selection = {
  id: true,
  reference: true,
  customerName: true,
  customerPhone: true,
  vehicle: true,
  containerNumber: true,
  pickup: true,
  destination: true,
  status: true,
  transportationDate: true,
  priceSnapshot: true,
  priceCurrency: true,
  createdAt: true,
  archivedAt: true,
  assignedDriver: {
    select: {
      publicDisplayName: true,
      legacyName: true,
      user: { select: { firstName: true, lastName: true } },
    },
  },
} satisfies Prisma.BookingSelect;
export function exportAllBookings(actorId: string, format: "csv" | "xlsx") {
  const output = new PassThrough({ highWaterMark: 65536 });
  const cancelled = new AbortController();
  output.once("close", () => cancelled.abort());
  const response = new Response(
    Readable.toWeb(output) as ReadableStream<Uint8Array>,
    {
      headers: {
        "Content-Type":
          format === "csv"
            ? "text/csv; charset=utf-8"
            : "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="all-bookings.${format}"`,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    },
  );
  // Bounded keyset batches inside one stable snapshot; no page/filter limits and no arbitrary row cap.
  void db
    .$transaction(
      async (tx) => {
        let count = 0,
          cursor: string | undefined,
          sheetNumber = 1,
          sheetRows = 0;
        const workbook =
          format === "xlsx"
            ? new ExcelJS.stream.xlsx.WorkbookWriter({
                stream: output,
                useSharedStrings: false,
                useStyles: true,
              })
            : null;
        function sheet() {
          const s = workbook!.addWorksheet(
            sheetNumber === 1 ? "bookings" : `bookings-${sheetNumber}`,
            {
              views: [{ state: "frozen", ySplit: 1 }],
            },
          );
          s.columns = header.map((_, index) => ({
            width: 24,
            style:
              index === 9
                ? { numFmt: "#,##0.00" }
                : index === 8
                  ? { numFmt: "yyyy-mm-dd" }
                  : index === 11 || index === 14
                    ? { numFmt: "yyyy-mm-dd hh:mm" }
                    : {},
          }));
          const row = s.addRow(header);
          row.font = { bold: true };
          row.commit();
          sheetRows = 1;
          return s;
        }
        let current = workbook ? sheet() : null;
        if (format === "csv" && !output.write(csv([header])))
          await once(output, "drain", { signal: cancelled.signal });
        for (;;) {
          if (output.destroyed) throw new Error("Export cancelled");
          const batch = await tx.booking.findMany({
            where: cursor ? { id: { gt: cursor } } : {},
            orderBy: { id: "asc" },
            take: 1000,
            select: selection,
          });
          if (!batch.length) break;
          const rows = batch.map((r) => [
            r.reference,
            r.customerName,
            r.customerPhone,
            r.vehicle,
            r.containerNumber,
            r.pickup,
            r.destination,
            r.status,
            r.transportationDate,
            r.priceSnapshot?.toFixed(2),
            r.priceCurrency,
            r.createdAt,
            r.assignedDriver?.publicDisplayName ||
              (r.assignedDriver?.user
                ? `${r.assignedDriver.user.firstName} ${r.assignedDriver.user.lastName}`
                : r.assignedDriver?.legacyName),
            r.archivedAt ? "YES" : "NO",
            r.archivedAt,
          ]);
          if (format === "csv") {
            if (!output.write(csv(rows).slice(1)))
              await once(output, "drain", { signal: cancelled.signal });
          } else
            for (const values of rows) {
              if (sheetRows === 1048576) {
                current!.commit();
                sheetNumber++;
                current = sheet();
              }
              current!
                .addRow(
                  values.map((value, index) =>
                    index === 9 && value != null
                      ? Number(value)
                      : spreadsheetCell(value),
                  ),
                )
                .commit();
              sheetRows++;
            }
          count += batch.length;
          cursor = batch[batch.length - 1].id;
          if (output.writableNeedDrain)
            await once(output, "drain", { signal: cancelled.signal });
        }
        if (output.destroyed) throw new Error("Export cancelled");
        if (current) current.commit();
        await tx.auditLog.create({
          data: {
            actorId,
            action: "BUSINESS_DATA_EXPORTED",
            resourceType: "bookings",
            resourceId: "batch",
            metadata: {
              count,
              format,
              sensitive: false,
              scope: "all",
              includesArchived: true,
            },
          },
        });
        return workbook;
      },
      {
        isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead,
        maxWait: 10000,
        timeout: 300000,
      },
    )
    .then(async (workbook) => {
      if (workbook) await workbook.commit();
      else output.end();
    })
    .catch(() => {
      output.destroy(new Error("Booking export could not be completed"));
    });
  return response;
}

/**
 * Excel export of exactly the bookings the list currently shows (same filters and order),
 * with real numbers and dates. Capped so one request stays bounded.
 */
export async function exportFilteredBookings(actorId: string, input: unknown) {
  const { bookingFilters } = await import("@/schemas/platform"),
    { bookingWhere, bookingOrder } = await import("../platform/bookings");
  const filters = bookingFilters.parse(input),
    where = bookingWhere(filters);
  const count = await db.booking.count({ where });
  if (count > 50000)
    return Response.json({ error: "EXPORT_TOO_LARGE" }, { status: 413 });
  const rows = await db.booking.findMany({
    where,
    orderBy: bookingOrder(filters.sort),
    select: {
      ...selection,
      service: { select: { nameEn: true } },
      vehicleCategory: { select: { nameEn: true } },
    },
  });
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("bookings", {
    views: [{ state: "frozen", ySplit: 1 }],
  });
  const columns = [...header, "Service", "Vehicle category"];
  sheet.columns = columns.map((_, index) => ({
    width: index === 0 ? 26 : 22,
    style:
      index === 9
        ? { numFmt: "#,##0.00" }
        : index === 8
          ? { numFmt: "yyyy-mm-dd" }
          : index === 11 || index === 14
            ? { numFmt: "yyyy-mm-dd hh:mm" }
            : {},
  }));
  sheet.addRow(columns).font = { bold: true };
  sheet.autoFilter = {
    from: { row: 1, column: 1 },
    to: { row: 1, column: columns.length },
  };
  for (const r of rows)
    sheet.addRow([
      spreadsheetCell(r.reference),
      spreadsheetCell(r.customerName),
      spreadsheetCell(r.customerPhone),
      spreadsheetCell(r.vehicle),
      spreadsheetCell(r.containerNumber),
      spreadsheetCell(r.pickup),
      spreadsheetCell(r.destination),
      r.status,
      r.transportationDate,
      r.priceSnapshot ? Number(r.priceSnapshot.toFixed(2)) : null,
      r.priceCurrency,
      r.createdAt,
      spreadsheetCell(
        r.assignedDriver?.publicDisplayName ||
          (r.assignedDriver?.user
            ? `${r.assignedDriver.user.firstName} ${r.assignedDriver.user.lastName}`
            : r.assignedDriver?.legacyName),
      ),
      r.archivedAt ? "YES" : "NO",
      r.archivedAt,
      spreadsheetCell(r.service?.nameEn),
      spreadsheetCell(r.vehicleCategory?.nameEn),
    ]);
  const bytes = new Uint8Array(await workbook.xlsx.writeBuffer());
  await db.auditLog.create({
    data: {
      actorId,
      action: "BUSINESS_DATA_EXPORTED",
      resourceType: "bookings",
      resourceId: "batch",
      metadata: { count: rows.length, format: "xlsx", scope: "filtered" },
    },
  });
  return new Response(bytes, {
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": 'attachment; filename="bookings-filtered.xlsx"',
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
