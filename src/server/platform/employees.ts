import { z } from "zod";
import { db } from "@/lib/db";
import { requireOwner } from "./access";
import * as schema from "@/schemas/platform";
import { ensure } from "./errors";
const employeeSelect = {
  id: true,
  firstName: true,
  lastName: true,
  email: true,
  phone: true,
  permissions: true,
  isActive: true,
  dispatcherProfile: { select: { id: true, personalIdLast4: true } },
  createdAt: true,
  updatedAt: true,
} as const;
export async function listEmployees() {
  await requireOwner();
  return db.user.findMany({
    where: { role: "DISPATCHER" },
    select: employeeSelect,
    orderBy: { createdAt: "desc" },
  });
}
export async function editEmployee(id: string, input: unknown) {
  const actor = await requireOwner(),
    data = schema.employeeEdit.parse(input);
  return db.$transaction(async (tx) => {
    const target = await tx.user.findFirst({
      where: { id, role: "DISPATCHER" },
      select: { id: true },
    });
    ensure(target, 404, "NOT_FOUND");
    const { confirmed, ...values } = data;
    void confirmed;
    await tx.user.update({ where: { id }, data: values });
    if (!data.isActive)
      await tx.session.updateMany({
        where: { userId: id, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    await tx.auditLog.create({
      data: {
        actorId: actor.id,
        action: "DISPATCHER_UPDATED",
        resourceType: "User",
        resourceId: id,
        metadata: { isActive: data.isActive, permissions: data.permissions },
      },
    });
    return { ok: true };
  });
}
export async function auditTrail() {
  await requireOwner();
  return db.auditLog.findMany({
    select: {
      id: true,
      action: true,
      resourceType: true,
      resourceId: true,
      metadata: true,
      createdAt: true,
      actor: { select: { firstName: true, lastName: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 100,
  });
}

export async function employeeTable(input: unknown) {
  await requireOwner();
  const f = z
    .object({
      q: z.string().max(160).default(""),
      isActive: z.enum(["true", "false"]).optional(),
      sort: z
        .enum(["newest", "oldest", "name", "priceAsc", "priceDesc"])
        .default("name"),
      page: z.coerce.number().int().min(1).default(1),
    })
    .parse(input);
  const where = {
    role: "DISPATCHER" as const,
    isActive: f.isActive === undefined ? undefined : f.isActive === "true",
    OR: f.q
      ? [
          { firstName: { contains: f.q, mode: "insensitive" as const } },
          { lastName: { contains: f.q, mode: "insensitive" as const } },
          { email: { contains: f.q, mode: "insensitive" as const } },
          { phone: { contains: f.q } },
        ]
      : undefined,
  };
  const [items, total] = await db.$transaction([
    db.user.findMany({
      where,
      select: employeeSelect,
      orderBy: [
        f.sort === "name"
          ? { lastName: "asc" }
          : f.sort === "oldest"
            ? { createdAt: "asc" }
            : { createdAt: "desc" },
        { id: "asc" },
      ],
      skip: (f.page - 1) * 50,
      take: 50,
    }),
    db.user.count({ where }),
  ]);
  return {
    items,
    total,
    page: f.page,
    pages: Math.max(1, Math.ceil(total / 50)),
  };
}
export async function auditTable(input: unknown = {}) {
  await requireOwner();
  const f = z
    .object({
      q: z.string().max(160).default(""),
      page: z.coerce.number().int().min(1).default(1),
      sort: z.enum(["newest", "oldest", "name"]).default("newest"),
    })
    .parse(input);
  const where = f.q
    ? {
        OR: [
          { action: { contains: f.q, mode: "insensitive" as const } },
          { resourceType: { contains: f.q, mode: "insensitive" as const } },
          { resourceId: { contains: f.q, mode: "insensitive" as const } },
        ],
      }
    : {};
  const [items, total] = await db.$transaction([
    db.auditLog.findMany({
      where,
      select: {
        id: true,
        action: true,
        resourceType: true,
        resourceId: true,
        createdAt: true,
        actor: { select: { firstName: true, lastName: true } },
      },
      orderBy: [
        { createdAt: f.sort === "oldest" ? "asc" : "desc" },
        { id: "asc" },
      ],
      skip: (f.page - 1) * 50,
      take: 50,
    }),
    db.auditLog.count({ where }),
  ]);
  return {
    items,
    total,
    page: f.page,
    pages: Math.max(1, Math.ceil(total / 50)),
  };
}
