import { identity } from "./protection";
import { retention } from "./settings";
import "server-only";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireOwner } from "../platform/access";
import { ensure } from "../platform/errors";
import { phone, email } from "@/schemas/platform";
export const customerSelect = {
  id: true,
  firstName: true,
  lastName: true,
  phone: true,
  email: true,
  personalIdLast4: true,
  verifiedAt: true,
  archivedAt: true,
  version: true,
  createdAt: true,
  _count: { select: { bookings: true } },
} as const;
export const customerFilters = z.object({
  sort: z
    .enum(["newest", "oldest", "name", "priceAsc", "priceDesc"])
    .default("newest"),
  archived: z.enum(["active", "archived", "all"]).default("active"),
  q: z.string().trim().max(160).default(""),
  from: z.iso.date().optional(),
  to: z.iso.date().optional(),
  page: z.coerce.number().int().min(1).default(1),
});
export function customerWhere(input: unknown) {
  const data = customerFilters.parse(input);
  ensure(!data.from || !data.to || data.from <= data.to, 400, "INVALID_DATE");
  return {
    data,
    where: {
      archivedAt:
        data.archived === "all"
          ? undefined
          : data.archived === "archived"
            ? { not: null }
            : null,
      createdAt:
        data.from || data.to
          ? {
              gte: data.from ? new Date(data.from) : undefined,
              lt: data.to
                ? new Date(new Date(data.to).getTime() + 86400000)
                : undefined,
            }
          : undefined,
      OR: data.q
        ? [
            { firstName: { contains: data.q, mode: "insensitive" as const } },
            { lastName: { contains: data.q, mode: "insensitive" as const } },
            { phone: { contains: data.q } },
            { email: { contains: data.q, mode: "insensitive" as const } },
            ...(/^\d{11}$/.test(data.q)
              ? [{ personalIdLookup: identity(data.q).personalIdLookup }]
              : []),
          ]
        : undefined,
    },
  };
}
export async function listCustomers(input: unknown) {
  await requireOwner();
  const { where, data } = customerWhere(input);
  const [items, total] = await db.$transaction([
    db.customer.findMany({
      where,
      select: customerSelect,
      orderBy: [
        data.sort === "name"
          ? { lastName: "asc" }
          : data.sort === "oldest"
            ? { createdAt: "asc" }
            : { createdAt: "desc" },
        { id: "asc" },
      ],
      skip: (data.page - 1) * 50,
      take: 50,
    }),
    db.customer.count({ where }),
  ]);
  return {
    items,
    total,
    page: data.page,
    pages: Math.max(1, Math.ceil(total / 50)),
  };
}
export async function customerDetails(id: string, input: unknown = {}) {
  const page = z
    .object({ page: z.coerce.number().int().min(1).default(1) })
    .parse(input).page;
  await requireOwner();
  const customer = await db.customer.findUnique({
    where: { id },
    select: {
      ...customerSelect,
      bookings: {
        select: {
          id: true,
          reference: true,
          version: true,
          priceSnapshot: true,
          priceCurrency: true,
          customerName: true,
          vehicle: true,
          pickup: true,
          destination: true,
          transportationDate: true,
          status: true,
        },
        orderBy: [{ createdAt: "desc" }, { id: "asc" }],
        take: 50,
        skip: (page - 1) * 50,
      },
      vehicles: {
        select: {
          id: true,
          manufacturer: true,
          model: true,
          productionYear: true,
        },
      },
    },
  });
  ensure(customer, 404, "NOT_FOUND");
  return customer;
}
export async function editCustomer(id: string, input: unknown) {
  const actor = await requireOwner(),
    data = z
      .object({
        firstName: z.string().trim().min(1).max(80),
        lastName: z.string().trim().min(1).max(80),
        phone,
        email: z.union([email, z.literal("")]),
        archived: z.boolean(),
        version: z.number().int().min(0),
        confirmed: z.literal(true),
      })
      .strict()
      .parse(input);
  return db.$transaction(async (tx) => {
    const updated = await tx.customer.updateMany({
      where: { id, version: data.version },
      data: {
        firstName: data.firstName,
        lastName: data.lastName,
        phone: data.phone,
        email: data.email || null,
        archivedAt: data.archived ? new Date() : null,
        verifiedAt: new Date(),
        version: { increment: 1 },
      },
    });
    ensure(updated.count, 409, "CONFLICT");
    await tx.auditLog.create({
      data: {
        actorId: actor.id,
        action: "CUSTOMER_VERIFIED_UPDATED",
        resourceType: "Customer",
        resourceId: id,
      },
    });
    return { ok: true };
  });
}
export async function operationalFilterOptions() {
  const { requirePermission } = await import("../platform/access");
  await requirePermission("BOOKING_READ");
  const [services, customers, categories] = await Promise.all([
    db.service.findMany({
      select: { id: true, nameKa: true, nameEn: true, nameRu: true },
    }),
    db.booking.findMany({
      where: { customerId: { not: null } },
      distinct: ["customerId"],
      select: { customerId: true, customerName: true },
      take: 1000,
      orderBy: { customerName: "asc" },
    }),
    db.vehicleCategory.findMany({
      select: { id: true, nameKa: true, nameEn: true, nameRu: true },
    }),
  ]);
  return { services, customers, categories };
}

export async function createCustomer(input: unknown) {
  const actor = await requireOwner();
  const data = z
    .object({
      firstName: z.string().trim().min(1).max(80),
      lastName: z.string().trim().min(1).max(80),
      phone,
      email: z.union([email, z.literal("")]),
      personalId: z.string().regex(/^\d{11}$/),
      confirmed: z.literal(true),
    })
    .strict()
    .parse(input);
  await retention();
  return db.$transaction(async (tx) => {
    const row = await tx.customer.create({
      data: {
        firstName: data.firstName,
        lastName: data.lastName,
        phone: data.phone,
        email: data.email || null,
        ...identity(data.personalId),
        verifiedAt: new Date(),
      },
      select: { id: true },
    });
    await tx.auditLog.create({
      data: {
        actorId: actor.id,
        action: "CUSTOMER_CREATED",
        resourceType: "Customer",
        resourceId: row.id,
      },
    });
    return { ok: true, id: row.id };
  });
}
