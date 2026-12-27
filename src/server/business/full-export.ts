import "server-only";
import { PassThrough, Readable } from "node:stream";
import { once } from "node:events";
import { Prisma } from "@prisma/client";
import ExcelJS from "exceljs";
import { db } from "@/lib/db";
import { csv, spreadsheetCell } from "./export-format";
import { reveal } from "./protection";
export function exportAllRecords(
  actorId: string,
  dataset: "customers" | "drivers" | "finance",
  format: "csv" | "xlsx",
  sensitive = false,
) {
  const output = new PassThrough({ highWaterMark: 65536 }),
    cancelled = new AbortController();
  output.once("close", () => cancelled.abort());
  const header =
    dataset === "customers"
      ? [
          "Customer ID",
          "First name",
          "Last name",
          "Phone",
          "Email",
          "Personal ID",
          "Archived",
          "Created at",
        ]
      : dataset === "drivers"
        ? [
            "Driver ID",
            "First name",
            "Last name",
            "Phone",
            "Email",
            "Active",
            "Vehicle",
            "Plate",
            "Approval",
            "Archived",
            "Created at",
          ]
        : [
            "Transaction ID",
            "Type",
            "Amount",
            "Currency",
            "Payment status",
            "Date",
            "Booking",
            "Booking status",
            "Booking archived",
          ];
  const response = new Response(
    Readable.toWeb(output) as ReadableStream<Uint8Array>,
    {
      headers: {
        "Content-Type":
          format === "csv"
            ? "text/csv; charset=utf-8"
            : "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="all-${dataset}.${format}"`,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    },
  );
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
            sheetNumber === 1 ? dataset : dataset + "-" + sheetNumber,
            { views: [{ state: "frozen", ySplit: 1 }] },
          );
          s.columns = header.map(() => ({ width: 24 }));
          const r = s.addRow(header);
          r.font = { bold: true };
          r.commit();
          sheetRows = 1;
          return s;
        }
        let current = workbook ? sheet() : null;
        if (format === "csv" && !output.write(csv([header])))
          await once(output, "drain", { signal: cancelled.signal });
        for (;;) {
          if (output.destroyed) throw new Error("Export cancelled");
          const where = cursor ? { id: { gt: cursor } } : {};
          let ids: string[], rows: unknown[][];
          if (dataset === "customers") {
            const batch = await tx.customer.findMany({
              where,
              orderBy: { id: "asc" },
              take: 1000,
              select: {
                id: true,
                firstName: true,
                lastName: true,
                phone: true,
                email: true,
                personalIdLast4: true,
                personalIdCipher: sensitive,
                archivedAt: true,
                createdAt: true,
              },
            });
            ids = batch.map((r) => r.id);
            rows = batch.map((r) => [
              r.id,
              r.firstName,
              r.lastName,
              r.phone,
              r.email,
              sensitive && r.personalIdCipher
                ? reveal(
                    Buffer.from(r.personalIdCipher, "base64"),
                    "personal-id",
                  ).toString()
                : "*******" + r.personalIdLast4,
              !!r.archivedAt,
              r.createdAt,
            ]);
          } else if (dataset === "drivers") {
            const batch = await tx.driverProfile.findMany({
              where,
              orderBy: { id: "asc" },
              take: 1000,
              select: {
                id: true,
                legacyName: true,
                vehicleDescription: true,
                licensePlate: true,
                approvalStatus: true,
                deletedAt: true,
                createdAt: true,
                user: {
                  select: {
                    firstName: true,
                    lastName: true,
                    phone: true,
                    email: true,
                    isActive: true,
                  },
                },
              },
            });
            ids = batch.map((r) => r.id);
            rows = batch.map((r) => [
              r.id,
              r.user?.firstName ?? r.legacyName,
              r.user?.lastName,
              r.user?.phone,
              r.user?.email,
              r.user?.isActive,
              r.vehicleDescription,
              r.licensePlate,
              r.approvalStatus,
              !!r.deletedAt,
              r.createdAt,
            ]);
          } else {
            const batch = await tx.financialTransaction.findMany({
              where,
              orderBy: { id: "asc" },
              take: 1000,
              select: {
                id: true,
                type: true,
                amount: true,
                currency: true,
                paymentStatus: true,
                occurredAt: true,
                booking: {
                  select: { reference: true, status: true, archivedAt: true },
                },
              },
            });
            ids = batch.map((r) => r.id);
            rows = batch.map((r) => [
              r.id,
              r.type,
              r.amount.toFixed(2),
              r.currency,
              r.paymentStatus,
              r.occurredAt,
              r.booking?.reference,
              r.booking?.status,
              r.booking ? !!r.booking.archivedAt : "",
            ]);
          }
          if (!rows.length) break;
          count += rows.length;
          cursor = ids.at(-1);
          if (workbook) {
            for (const row of rows) {
              if (sheetRows >= 1048576) {
                current!.commit();
                sheetNumber++;
                current = sheet();
              }
              current!
                .addRow(
                  row.map((value, index) =>
                    // Amounts are numbers in Excel; CSV keeps the fixed two-decimal text.
                    dataset === "finance" && index === 2 && value !== ""
                      ? Number(value)
                      : spreadsheetCell(value),
                  ),
                )
                .commit();
              sheetRows++;
            }
          } else if (!output.write(csv(rows).replace(/^\uFEFF/, "")))
            await once(output, "drain", { signal: cancelled.signal });
        }
        if (current) current.commit();
        await tx.auditLog.create({
          data: {
            actorId,
            action: sensitive
              ? "SENSITIVE_CUSTOMER_EXPORT"
              : "BUSINESS_DATA_EXPORTED",
            resourceType: dataset,
            resourceId: "batch",
            metadata: {
              count,
              format,
              sensitive,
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
    .catch(() => output.destroy(new Error("Export could not be completed")));
  return response;
}
