import "server-only";
import { PassThrough, Readable } from "node:stream";
import { once } from "node:events";
import { Prisma } from "@prisma/client";
import ExcelJS from "exceljs";
import { db } from "@/lib/db";
import { csv, spreadsheetText } from "./export-format";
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
          s.columns = header.map(() => ({ width: 24 }));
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
              current!.addRow(values.map(spreadsheetText)).commit();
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
