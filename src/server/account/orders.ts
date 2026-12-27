import "server-only";
import { z } from "zod";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { requireRoles } from "../platform/access";
import { ensure } from "../platform/errors";
import { localInstant } from "../business/time";

export const ORDERS_PAGE_SIZE = 10;

/**
 * Customer-facing projection. Deliberately excludes internal notes, assignment and driver
 * data, finance/commission snapshots, invoices, documents and staff audit trails.
 */
const orderSelect = {
  id: true,
  reference: true,
  createdAt: true,
  transportationDate: true,
  preferredTime: true,
  status: true,
  pickup: true,
  destination: true,
  vehicle: true,
  manufacturer: true,
  model: true,
  productionYear: true,
  priceSnapshot: true,
  priceCurrency: true,
  completionDate: true,
  locationZone: true,
  service: {
    select: { id: true, code: true, nameKa: true, nameEn: true, nameRu: true },
  },
  vehicleCategory: {
    select: {
      nameKa: true,
      nameEn: true,
      nameRu: true,
      iconImageId: true,
      iconColor: true,
      iconMonochrome: true,
    },
  },
  serviceLocation: { select: { nameKa: true, nameEn: true, nameRu: true } },
} satisfies Prisma.BookingSelect;

const detailSelect = {
  ...orderSelect,
  customerName: true,
  customerPhone: true,
  customerEmail: true,
  customerNote: true,
  serviceDetails: true,
  statusHistory: {
    select: { toStatus: true, createdAt: true },
    orderBy: { createdAt: "asc" },
  },
} satisfies Prisma.BookingSelect;

const filters = z.object({
  q: z.string().trim().max(120).default(""),
  from: z.iso.date().optional(),
  to: z.iso.date().optional(),
  serviceId: z.string().max(100).optional(),
  status: z.enum(["IN_PROGRESS", "COMPLETED", "CANCELLED"]).optional(),
  sort: z.enum(["newest", "oldest"]).default("newest"),
  page: z.coerce.number().int().min(1).max(10000).default(1),
});

/** Only bookings submitted while signed in to this account; never matched by email or phone. */
function own(userId: string): Prisma.BookingWhereInput {
  return { customerUserId: userId };
}

export async function myOrders(input: unknown) {
  const actor = await requireRoles("CUSTOMER"),
    f = filters.parse(input);
  ensure(!f.from || !f.to || f.from <= f.to, 400, "INVALID_DATE");
  const where: Prisma.BookingWhereInput = {
    ...own(actor.id),
    status: f.status,
    serviceId: f.serviceId,
    createdAt:
      f.from || f.to
        ? {
            gte: f.from ? localInstant(f.from, 0) : undefined,
            lt: f.to ? localInstant(f.to, 1440) : undefined,
          }
        : undefined,
    OR: f.q
      ? [
          { reference: { contains: f.q, mode: "insensitive" } },
          { pickup: { contains: f.q, mode: "insensitive" } },
          { destination: { contains: f.q, mode: "insensitive" } },
          { vehicle: { contains: f.q, mode: "insensitive" } },
        ]
      : undefined,
  };
  const [total, services] = await Promise.all([
    db.booking.count({ where }),
    db.service.findMany({
      where: { bookings: { some: own(actor.id) } },
      select: { id: true, nameKa: true, nameEn: true, nameRu: true },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    }),
  ]);
  const pages = Math.max(1, Math.ceil(total / ORDERS_PAGE_SIZE)),
    page = Math.min(f.page, pages);
  const items = await db.booking.findMany({
    where,
    select: orderSelect,
    orderBy: [
      { createdAt: f.sort === "oldest" ? "asc" : "desc" },
      { id: "asc" },
    ],
    skip: (page - 1) * ORDERS_PAGE_SIZE,
    take: ORDERS_PAGE_SIZE,
  });
  return {
    items: items.map(money),
    total,
    page,
    pages,
    services,
    filters: f,
  };
}

export async function myOrder(id: string) {
  const actor = await requireRoles("CUSTOMER");
  // Ownership is part of the lookup: another customer's id is indistinguishable from a missing one.
  const row = await db.booking.findFirst({
    where: { id, ...own(actor.id) },
    select: detailSelect,
  });
  ensure(row, 404, "NOT_FOUND");
  return money(row);
}

function money<T extends { priceSnapshot: Prisma.Decimal | null }>(row: T) {
  return { ...row, priceSnapshot: row.priceSnapshot?.toFixed(2) ?? null };
}
export type CustomerOrder = Awaited<
  ReturnType<typeof myOrders>
>["items"][number];
export type CustomerOrderDetail = Awaited<ReturnType<typeof myOrder>>;
