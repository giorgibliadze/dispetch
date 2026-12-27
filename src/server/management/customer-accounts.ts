import "server-only";
import { z } from "zod";
import ExcelJS from "exceljs";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { email, phone } from "@/schemas/platform";
import { requirePermission } from "../platform/access";
import { ensure } from "../platform/errors";
import { localInstant } from "../business/time";
import { spreadsheetCell } from "../business/export-format";

/**
 * Registered (self-service) customer accounts: users with role CUSTOMER. This is separate
 * from the verified Customer records and from guest booking contacts. Password hashes,
 * session and reset tokens are never selected.
 */
const PAGE = 25;
const accountSelect = {
  id: true,
  firstName: true,
  lastName: true,
  email: true,
  phone: true,
  isActive: true,
  deletedAt: true,
  createdAt: true,
  updatedAt: true,
  lastLoginAt: true,
  termsAcceptedAt: true,
  _count: { select: { customerBookings: true } },
  customerBookings: {
    select: { createdAt: true },
    orderBy: { createdAt: "desc" },
    take: 1,
  },
} satisfies Prisma.UserSelect;

const filters = z.object({
  q: z.string().trim().max(120).default(""),
  status: z.enum(["active", "inactive", "deleted"]).optional(),
  activity: z.enum(["withBookings", "withoutBookings", "recent"]).optional(),
  registeredFrom: z.iso.date().optional(),
  registeredTo: z.iso.date().optional(),
  sort: z.enum(["newest", "oldest", "name"]).default("newest"),
  page: z.coerce.number().int().min(1).max(100000).default(1),
});
export type AccountFilters = z.infer<typeof filters>;

function accountWhere(f: AccountFilters): Prisma.UserWhereInput {
  ensure(
    !f.registeredFrom || !f.registeredTo || f.registeredFrom <= f.registeredTo,
    400,
    "INVALID_DATE",
  );
  const words = f.q.split(/\s+/).filter(Boolean).slice(0, 4);
  return {
    role: "CUSTOMER",
    ...(f.status === "deleted"
      ? { deletedAt: { not: null } }
      : f.status === "active"
        ? { deletedAt: null, isActive: true }
        : f.status === "inactive"
          ? { deletedAt: null, isActive: false }
          : { deletedAt: null }),
    createdAt:
      f.registeredFrom || f.registeredTo
        ? {
            gte: f.registeredFrom
              ? localInstant(f.registeredFrom, 0)
              : undefined,
            lt: f.registeredTo ? localInstant(f.registeredTo, 1440) : undefined,
          }
        : undefined,
    customerBookings:
      f.activity === "withBookings"
        ? { some: {} }
        : f.activity === "withoutBookings"
          ? { none: {} }
          : f.activity === "recent"
            ? {
                some: {
                  createdAt: { gte: new Date(Date.now() - 30 * 86400000) },
                },
              }
            : undefined,
    // Every word must match the name, phone or email (so "Nino Beridze" finds both names).
    AND: words.map((word) => ({
      OR: [
        { firstName: { contains: word, mode: "insensitive" as const } },
        { lastName: { contains: word, mode: "insensitive" as const } },
        { email: { contains: word, mode: "insensitive" as const } },
        { phone: { contains: word.replace(/[\s()-]/g, "") } },
      ],
    })),
  };
}
const order = (
  sort: AccountFilters["sort"],
): Prisma.UserOrderByWithRelationInput[] =>
  sort === "name"
    ? [{ lastName: "asc" }, { firstName: "asc" }, { id: "asc" }]
    : [{ createdAt: sort === "oldest" ? "asc" : "desc" }, { id: "asc" }];

function shape(row: Prisma.UserGetPayload<{ select: typeof accountSelect }>) {
  const { customerBookings, _count, ...rest } = row;
  return {
    ...rest,
    totalBookings: _count.customerBookings,
    lastBookingAt: customerBookings[0]?.createdAt ?? null,
    status: row.deletedAt
      ? ("deleted" as const)
      : row.isActive
        ? ("active" as const)
        : ("inactive" as const),
  };
}

export async function listCustomerAccounts(input: unknown) {
  await requirePermission("CUSTOMER_ACCOUNT_READ");
  const f = filters.parse(input),
    where = accountWhere(f);
  const total = await db.user.count({ where }),
    pages = Math.max(1, Math.ceil(total / PAGE)),
    page = Math.min(f.page, pages);
  const items = await db.user.findMany({
    where,
    select: accountSelect,
    orderBy: order(f.sort),
    skip: (page - 1) * PAGE,
    take: PAGE,
  });
  return { items: items.map(shape), total, page, pages, filters: f };
}

export async function customerAccountDetails(id: string) {
  await requirePermission("CUSTOMER_ACCOUNT_READ");
  const row = await db.user.findFirst({
    where: { id, role: "CUSTOMER" },
    select: {
      ...accountSelect,
      customerBookings: {
        select: {
          id: true,
          reference: true,
          createdAt: true,
          status: true,
          priceSnapshot: true,
          priceCurrency: true,
          service: { select: { nameKa: true, nameEn: true, nameRu: true } },
        },
        orderBy: { createdAt: "desc" },
        take: 10,
      },
    },
  });
  ensure(row, 404, "NOT_FOUND");
  const history = await db.auditLog.findMany({
    where: { resourceType: "User", resourceId: id },
    select: {
      id: true,
      action: true,
      createdAt: true,
      actor: { select: { firstName: true, lastName: true, role: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 20,
  });
  const { customerBookings, _count, ...rest } = row;
  return {
    ...rest,
    totalBookings: _count.customerBookings,
    lastBookingAt: customerBookings[0]?.createdAt ?? null,
    status: row.deletedAt ? "deleted" : row.isActive ? "active" : "inactive",
    bookings: customerBookings.map((b) => ({
      ...b,
      priceSnapshot: b.priceSnapshot?.toFixed(2) ?? null,
    })),
    history,
  };
}

/** Locks the account row and confirms it is a live customer account (never staff or drivers). */
async function lockCustomer(tx: Prisma.TransactionClient, id: string) {
  await tx.$queryRaw`SELECT "id" FROM "User" WHERE "id"=${id} FOR UPDATE`;
  const row = await tx.user.findUnique({
    where: { id },
    select: { role: true, deletedAt: true, updatedAt: true, isActive: true },
  });
  ensure(row && row.role === "CUSTOMER", 404, "NOT_FOUND");
  ensure(!row.deletedAt, 409, "ACCOUNT_DELETED");
  return row;
}
const stamp = z.iso.datetime();

export async function editCustomerAccount(id: string, input: unknown) {
  const actor = await requirePermission("CUSTOMER_ACCOUNT_WRITE"),
    data = z
      .object({
        firstName: z.string().trim().min(1).max(80),
        lastName: z.string().trim().min(1).max(80),
        phone,
        email,
        updatedAt: stamp,
        confirmed: z.literal(true),
      })
      .strict()
      .parse(input);
  return db.$transaction(async (tx) => {
    const row = await lockCustomer(tx, id);
    ensure(row.updatedAt.toISOString() === data.updatedAt, 409, "CONFLICT");
    // Only profile fields: the role, permissions and password are not editable here.
    await tx.user.update({
      where: { id },
      data: {
        firstName: data.firstName,
        lastName: data.lastName,
        phone: data.phone,
        email: data.email,
      },
    });
    await tx.auditLog.create({
      data: {
        actorId: actor.id,
        action: "CUSTOMER_ACCOUNT_UPDATED",
        resourceType: "User",
        resourceId: id,
      },
    });
    return { ok: true };
  });
}

export async function setCustomerAccountStatus(id: string, input: unknown) {
  const actor = await requirePermission("CUSTOMER_ACCOUNT_WRITE"),
    data = z
      .object({ isActive: z.boolean(), confirmed: z.literal(true) })
      .strict()
      .parse(input);
  return db.$transaction(async (tx) => {
    await lockCustomer(tx, id);
    await tx.user.update({ where: { id }, data: { isActive: data.isActive } });
    if (!data.isActive)
      await tx.session.updateMany({
        where: { userId: id, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    await tx.auditLog.create({
      data: {
        actorId: actor.id,
        action: data.isActive
          ? "CUSTOMER_ACCOUNT_ACTIVATED"
          : "CUSTOMER_ACCOUNT_DEACTIVATED",
        resourceType: "User",
        resourceId: id,
      },
    });
    return { ok: true };
  });
}

/**
 * Safe deletion: the account is anonymized and closed instead of removed, so bookings,
 * invoices, finance snapshots and audit history keep their references. Bookings keep their
 * own contact snapshot as the business record of the order.
 */
export async function deleteCustomerAccount(id: string, input: unknown) {
  const actor = await requirePermission("CUSTOMER_ACCOUNT_WRITE");
  z.object({ confirmed: z.literal(true) })
    .strict()
    .parse(input);
  return db.$transaction(async (tx) => {
    await lockCustomer(tx, id);
    const now = new Date();
    await tx.user.update({
      where: { id },
      data: {
        firstName: "—",
        lastName: "—",
        email: `deleted-${id}@deleted.invalid`,
        phone: `del-${id}`.slice(0, 30),
        passwordHash: "deleted",
        isActive: false,
        deletedAt: now,
      },
    });
    await tx.session.updateMany({
      where: { userId: id, revokedAt: null },
      data: { revokedAt: now },
    });
    await tx.passwordReset.updateMany({
      where: { userId: id, usedAt: null },
      data: { usedAt: now },
    });
    await tx.auditLog.create({
      data: {
        actorId: actor.id,
        action: "CUSTOMER_ACCOUNT_DELETED",
        resourceType: "User",
        resourceId: id,
        metadata: { anonymized: true },
      },
    });
    return { ok: true };
  });
}

/** Excel export of the currently filtered accounts, with real date and number cells. */
export async function exportCustomerAccounts(input: unknown) {
  const actor = await requirePermission("CUSTOMER_ACCOUNT_READ"),
    f = filters.parse(input),
    where = accountWhere(f);
  const total = await db.user.count({ where });
  ensure(total <= 50000, 413, "EXPORT_TOO_LARGE");
  const rows = await db.user.findMany({
    where,
    select: accountSelect,
    orderBy: order(f.sort),
  });
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("registered-customers", {
    views: [{ state: "frozen", ySplit: 1 }],
  });
  sheet.columns = [
    { header: "First name", key: "firstName", width: 18 },
    { header: "Last name", key: "lastName", width: 20 },
    { header: "Phone", key: "phone", width: 18 },
    { header: "Email", key: "email", width: 30 },
    {
      header: "Registered",
      key: "createdAt",
      width: 20,
      style: { numFmt: "yyyy-mm-dd hh:mm" },
    },
    { header: "Status", key: "status", width: 12 },
    {
      header: "Total bookings",
      key: "totalBookings",
      width: 15,
      style: { numFmt: "0" },
    },
    {
      header: "Last booking",
      key: "lastBookingAt",
      width: 20,
      style: { numFmt: "yyyy-mm-dd hh:mm" },
    },
  ];
  sheet.getRow(1).font = { bold: true };
  sheet.autoFilter = { from: "A1", to: "H1" };
  for (const row of rows.map(shape))
    sheet.addRow({
      firstName: spreadsheetCell(row.firstName),
      lastName: spreadsheetCell(row.lastName),
      phone: spreadsheetCell(row.phone),
      email: spreadsheetCell(row.email),
      createdAt: row.createdAt,
      status: row.status,
      totalBookings: row.totalBookings,
      lastBookingAt: row.lastBookingAt,
    });
  const bytes = new Uint8Array(await workbook.xlsx.writeBuffer());
  await db.auditLog.create({
    data: {
      actorId: actor.id,
      action: "BUSINESS_DATA_EXPORTED",
      resourceType: "registered-customers",
      resourceId: "batch",
      metadata: { count: rows.length, format: "xlsx", filtered: true },
    },
  });
  return new Response(bytes, {
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": 'attachment; filename="registered-customers.xlsx"',
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
