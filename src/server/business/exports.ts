import { exportAllBookings } from "./booking-export";
import { Prisma } from "@prisma/client";
import { reportConditions } from "../management/reports";
import { commission } from "./commission";
import { financialWhere } from "../platform/finance";
import "server-only";
import { z } from "zod";
import ExcelJS from "exceljs";
import { db } from "@/lib/db";
import { requireOwner } from "../platform/access";
import { ensure } from "../platform/errors";
import { customerWhere } from "./customers";
import { csv, spreadsheetText } from "./export-format";
import { reveal } from "./protection";
export async function exportData(input: unknown, sensitive = false) {
  const actor = await requireOwner(),
    data = z
      .object({
        dataset: z.enum(["customers", "bookings", "drivers", "finance"]),
        format: z.enum(["csv", "xlsx"]),
      })
      .parse(input),
    filters = input as Record<string, string>;
  ensure(!sensitive || data.dataset === "customers", 400, "VALIDATION_FAILED");
  if (data.dataset === "bookings")
    return exportAllBookings(actor.id, data.format);
  let rows: unknown[][] = [];
  if (data.dataset === "finance" && filters.report === "completed") {
    const { f, where } = reportConditions(input, true);
    const ids = await db.$queryRaw<{ id: string }[]>(
      Prisma.sql`SELECT b.id FROM "Booking" b WHERE ${where} ORDER BY ${f.sort === "oldest" ? Prisma.sql`b."completionDate" ASC` : f.sort === "priceAsc" ? Prisma.sql`b."priceSnapshot" ASC NULLS LAST` : f.sort === "priceDesc" ? Prisma.sql`b."priceSnapshot" DESC NULLS LAST` : Prisma.sql`b."completionDate" DESC`},b.id LIMIT 50001`,
    );
    ensure(ids.length <= 50000, 413, "EXPORT_TOO_LARGE");
    const records = await db.booking.findMany({
      where: { id: { in: ids.map((r) => r.id) } },
      select: {
        id: true,
        reference: true,
        completionDate: true,
        customerName: true,
        priceSnapshot: true,
        financeSnapshot: true,
        assignedDriver: {
          select: {
            legacyName: true,
            user: { select: { firstName: true, lastName: true } },
          },
        },
        service: { select: { nameEn: true } },
        transactions: {
          where: { type: "DRIVER_PAYMENT" },
          select: { paymentStatus: true },
        },
      },
    });
    const byId = new Map(records.map((r) => [r.id, r]));
    rows = [
      [
        "Reference",
        "Completion date",
        "Customer",
        "Driver",
        "Service",
        "Gross GEL",
        "Commission rate",
        "Commission GEL",
        "Driver share GEL",
        "Customer payment",
        "Driver settlement",
      ],
      ...ids.map(({ id }) => {
        const r = byId.get(id)!,
          v =
            r.financeSnapshot ??
            (r.priceSnapshot !== null ? commission(r.priceSnapshot) : null);
        return [
          r.reference,
          r.completionDate,
          r.customerName,
          r.assignedDriver?.user
            ? `${r.assignedDriver.user.firstName} ${r.assignedDriver.user.lastName}`
            : (r.assignedDriver?.legacyName ?? ""),
          r.service?.nameEn ?? "",
          v?.grossAmount.toFixed(2) ?? "",
          "15%",
          v?.companyCommission.toFixed(2) ?? "",
          v?.driverPayout.toFixed(2) ?? "",
          "PAID",
          r.transactions.length &&
          r.transactions.every((t) => t.paymentStatus === "PAID")
            ? "PAID"
            : "UNPAID",
        ];
      }),
    ];
  } else if (data.dataset === "customers") {
    const { where } = customerWhere(input);
    ensure(
      (await db.customer.count({ where })) <= 50000,
      413,
      "EXPORT_TOO_LARGE",
    );
    const records = await db.customer.findMany({
      where,
      select: {
        id: true,
        firstName: true,
        lastName: true,
        phone: true,
        email: true,
        personalIdLast4: true,
        ...(sensitive ? { personalIdCipher: true } : {}),
        createdAt: true,
      },
      orderBy: { id: "asc" },
    });
    rows = [
      [
        "Customer ID",
        "First name",
        "Last name",
        "Phone",
        "Email",
        "Personal ID",
        "Created at",
      ],
      ...records.map((r) => [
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
        r.createdAt,
      ]),
    ];
  } else if (data.dataset === "drivers") {
    const where = {
      createdAt:
        filters.from || filters.to
          ? {
              gte: filters.from
                ? new Date(z.iso.date().parse(filters.from))
                : undefined,
              lt: filters.to
                ? new Date(
                    new Date(z.iso.date().parse(filters.to)).getTime() +
                      86400000,
                  )
                : undefined,
            }
          : undefined,
      ...(filters.status
        ? {
            approvalStatus: z
              .enum(["PENDING", "APPROVED", "REJECTED", "SUSPENDED"])
              .parse(filters.status),
          }
        : {}),
      ...(filters.q
        ? {
            OR: [
              {
                legacyName: {
                  contains: z.string().max(160).parse(filters.q),
                  mode: "insensitive" as const,
                },
              },
              {
                user: {
                  firstName: {
                    contains: filters.q,
                    mode: "insensitive" as const,
                  },
                },
              },
              {
                user: {
                  lastName: {
                    contains: filters.q,
                    mode: "insensitive" as const,
                  },
                },
              },
              {
                user: {
                  email: { contains: filters.q, mode: "insensitive" as const },
                },
              },
            ],
          }
        : {}),
    };
    ensure(
      (await db.driverProfile.count({ where })) <= 50000,
      413,
      "EXPORT_TOO_LARGE",
    );
    const records = await db.driverProfile.findMany({
      where,
      select: {
        id: true,
        vehicleDescription: true,
        licensePlate: true,
        approvalStatus: true,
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
      orderBy: { id: "asc" },
    });
    rows = [
      [
        "Driver ID",
        "First name",
        "Last name",
        "Phone",
        "Email",
        "Active",
        "Vehicle",
        "Plate",
        "Approval",
        "Created at",
      ],
      ...records.map((r) => [
        r.id,
        r.user?.firstName,
        r.user?.lastName,
        r.user?.phone,
        r.user?.email,
        r.user?.isActive,
        r.vehicleDescription,
        r.licensePlate,
        r.approvalStatus,
        r.createdAt,
      ]),
    ];
  } else {
    const where = financialWhere(input);
    ensure(
      (await db.financialTransaction.count({ where })) <= 50000,
      413,
      "EXPORT_TOO_LARGE",
    );
    const records = await db.financialTransaction.findMany({
      where,
      select: {
        id: true,
        type: true,
        amount: true,
        currency: true,
        paymentStatus: true,
        occurredAt: true,
        booking: { select: { reference: true } },
      },
      orderBy: { occurredAt: "desc" },
    });
    rows = [
      [
        "Transaction ID",
        "Type",
        "Amount",
        "Currency",
        "Payment status",
        "Date",
        "Booking",
      ],
      ...records.map((r) => [
        r.id,
        r.type,
        r.amount.toFixed(2),
        r.currency,
        r.paymentStatus,
        r.occurredAt,
        r.booking?.reference,
      ]),
    ];
  }
  let bytes: Uint8Array;
  if (data.format === "csv") bytes = new TextEncoder().encode(csv(rows));
  else {
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet(data.dataset);
    for (const row of rows) sheet.addRow(row.map(spreadsheetText));
    sheet.getRow(1).font = { bold: true };
    sheet.views = [{ state: "frozen", ySplit: 1 }];
    sheet.columns.forEach((c) => {
      c.width = 24;
    });
    bytes = new Uint8Array(await workbook.xlsx.writeBuffer());
  }
  await db.auditLog.create({
    data: {
      actorId: actor.id,
      action: sensitive
        ? "SENSITIVE_CUSTOMER_EXPORT"
        : "BUSINESS_DATA_EXPORTED",
      resourceType: data.dataset,
      resourceId: "batch",
      metadata: { count: rows.length - 1, format: data.format, sensitive },
    },
  });
  return new Response(new Uint8Array(bytes), {
    headers: {
      "Content-Type":
        data.format === "csv"
          ? "text/csv; charset=utf-8"
          : "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${data.dataset}.${data.format}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
