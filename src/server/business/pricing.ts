import { completeFinance } from "./finance";
import { routeKey, normalizeRoute } from "./route-key";
import "server-only";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireOwner } from "../platform/access";
import { ensure } from "../platform/errors";
import { priceRule } from "./booking";
export async function pricingConfig(input: unknown = {}) {
  const f = z
    .object({
      q: z.string().max(160).default(""),
      serviceId: z.string().optional(),
      categoryId: z.string().optional(),
      isActive: z.enum(["true", "false"]).optional(),
      sort: z
        .enum(["newest", "oldest", "name", "priceAsc", "priceDesc"])
        .default("priceAsc"),
      page: z.coerce.number().int().min(1).default(1),
    })
    .parse(input);
  const where = {
    serviceId: f.serviceId,
    categoryId: f.categoryId,
    isActive: f.isActive === undefined ? undefined : f.isActive === "true",
    OR: f.q
      ? [
          { routeKey: { contains: f.q, mode: "insensitive" as const } },
          {
            service: {
              nameEn: { contains: f.q, mode: "insensitive" as const },
            },
          },
          {
            category: {
              nameEn: { contains: f.q, mode: "insensitive" as const },
            },
          },
          {
            category: {
              nameKa: { contains: f.q, mode: "insensitive" as const },
            },
          },
          {
            category: {
              nameRu: { contains: f.q, mode: "insensitive" as const },
            },
          },
        ]
      : undefined,
  };
  await requireOwner();
  const [services, categories, transporters, prices, total] = await Promise.all(
    [
      db.service.findMany({
        select: { id: true, nameKa: true, nameEn: true, nameRu: true },
      }),
      db.vehicleCategory.findMany({
        select: { id: true, nameKa: true, nameEn: true, nameRu: true },
      }),
      db.transporterType.findMany({
        select: { id: true, nameKa: true, nameEn: true, nameRu: true },
      }),
      db.servicePrice.findMany({
        where,
        orderBy: [
          f.sort === "priceAsc"
            ? { amount: "asc" }
            : f.sort === "priceDesc"
              ? { amount: "desc" }
              : f.sort === "oldest"
                ? { createdAt: "asc" }
                : { createdAt: "desc" },
          { id: "asc" },
        ],
        skip: (f.page - 1) * 50,
        take: 50,
        select: {
          isTemporary: true,
          confirmedAt: true,
          id: true,
          serviceId: true,
          categoryId: true,
          transporterTypeId: true,
          routeKey: true,
          amount: true,
          currency: true,
          isActive: true,
          version: true,
        },
      }),
      db.servicePrice.count({ where }),
    ],
  );
  return {
    total,
    page: f.page,
    pages: Math.max(1, Math.ceil(total / 50)),
    services,
    categories,
    transporters,
    prices: prices.map((r) => ({ ...r, amount: r.amount.toFixed(2) })),
  };
}
export async function configurePrice(input: unknown) {
  const actor = await requireOwner(),
    data = z
      .object({
        id: z.string().optional(),
        serviceId: z.string().min(1),
        categoryId: z.string().default(""),
        transporterTypeId: z.string().default(""),
        routeKey: z.string().trim().max(160).default(""),
        amount: z.string().regex(/^\d{1,12}(\.\d{1,2})?$/),
        currency: z.literal("GEL").default("GEL"),
        isActive: z.boolean(),
        version: z.number().int().min(0).default(0),
        confirmTariff: z.boolean().default(false),
        confirmed: z.literal(true),
      })
      .strict()
      .parse(input);
  ensure(
    !data.routeKey || data.routeKey.includes(" → "),
    400,
    "INVALID_ROUTE_RULE",
  );
  data.routeKey = normalizeRoute(data.routeKey);
  return db.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(7721966)`;
    const values = {
      serviceId: data.serviceId,
      categoryId: data.categoryId || null,
      transporterTypeId: data.transporterTypeId || null,
      routeKey: data.routeKey,
      amount: data.amount,
      currency: data.currency,
      isActive: data.isActive,
      ...(data.confirmTariff
        ? { isTemporary: false, confirmedAt: new Date() }
        : {}),
    };
    if (data.isActive)
      ensure(
        !(await tx.servicePrice.count({
          where: {
            id: data.id ? { not: data.id } : undefined,
            serviceId: values.serviceId,
            categoryId: values.categoryId,
            transporterTypeId: values.transporterTypeId,
            routeKey: values.routeKey,
            isActive: true,
          },
        })),
        409,
        "PRICE_RULE_EXISTS",
      );
    let id = data.id;
    if (id) {
      const changed = await tx.servicePrice.updateMany({
        where: { id, version: data.version },
        data: { ...values, version: { increment: 1 } },
      });
      ensure(changed.count, 409, "CONFLICT");
    } else
      id = (
        await tx.servicePrice.create({ data: values, select: { id: true } })
      ).id;
    await tx.auditLog.create({
      data: {
        actorId: actor.id,
        action: "SERVICE_PRICE_CONFIGURED",
        resourceType: "ServicePrice",
        resourceId: id,
      },
    });
    return { ok: true, id };
  });
}
export async function setBookingPrice(id: string, input: unknown) {
  const actor = await requireOwner(),
    data = z
      .object({
        serviceId: z.string().min(1),
        vehicleCategoryId: z.string().default(""),
        transporterTypeId: z.string().default(""),
        routeKey: z.string().trim().max(160).default(""),
        version: z.number().int().min(0),
        confirmed: z.literal(true),
      })
      .strict()
      .parse(input);
  return db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT "id" FROM "Booking" WHERE "id"=${id} FOR UPDATE`;
    const booking = await tx.booking.findUnique({
      where: { id },
      select: {
        version: true,
        priceSnapshot: true,
        status: true,
        pickup: true,
        destination: true,
      },
    });
    ensure(booking && booking.version === data.version, 409, "CONFLICT");
    ensure(
      booking.priceSnapshot === null &&
        !(await tx.bookingFinance.count({ where: { bookingId: id } })) &&
        !(await tx.invoice.count({ where: { bookingId: id } })),
      409,
      "FINANCIAL_SNAPSHOT_IMMUTABLE",
    );
    const rule = await priceRule(tx, {
      ...data,
      routeKey: routeKey(booking.pickup, booking.destination),
    });
    ensure(rule, 409, "PRICE_NOT_CONFIGURED");
    await tx.booking.update({
      where: { id },
      data: {
        serviceId: data.serviceId,
        vehicleCategoryId: data.vehicleCategoryId || null,
        transporterTypeId: data.transporterTypeId || null,
        priceSnapshot: rule.amount,
        priceRuleId: rule.id,
        priceCurrency: rule.currency,
        version: { increment: 1 },
      },
    });
    if (booking.status === "COMPLETED") await completeFinance(tx, id, actor.id);
    await tx.auditLog.create({
      data: {
        actorId: actor.id,
        action: "BOOKING_PRICE_SNAPSHOT_SET",
        resourceType: "Booking",
        resourceId: id,
      },
    });
    return { ok: true };
  });
}

export async function deletePrice(id: string, input: unknown) {
  const actor = await requireOwner();
  const data = z
    .object({ confirmed: z.literal(true), version: z.number().int().min(0) })
    .strict()
    .parse(input);
  return db.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(7721966)`;
    const row = await tx.servicePrice.findUnique({
      where: { id },
      select: { version: true, _count: { select: { bookings: true } } },
    });
    ensure(row && row.version === data.version, 409, "CONFLICT");
    const archived = row._count.bookings > 0;
    if (archived)
      await tx.servicePrice.update({
        where: { id },
        data: { isActive: false, version: { increment: 1 } },
      });
    else await tx.servicePrice.delete({ where: { id } });
    await tx.auditLog.create({
      data: {
        actorId: actor.id,
        action: archived ? "PRICE_ARCHIVED" : "PRICE_DELETED",
        resourceType: "ServicePrice",
        resourceId: id,
      },
    });
    return { ok: true, archived };
  });
}
