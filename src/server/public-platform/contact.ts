import { db } from "@/lib/db";
import { requirePermission } from "@/server/platform/access";
import { ensure } from "@/server/platform/errors";
import * as schema from "@/schemas/public-platform";
export async function submitContact(input: unknown) {
  const data = schema.contactInput.parse(input);
  await db.contactMessage.create({ data });
  return { ok: true, message: "CONTACT_RECEIVED" };
}
export async function contactMessages(input: unknown = {}) {
  await requirePermission("BOOKING_READ");
  const filters = schema.contactQuery.parse(input),
    where = {
      status: filters.status,
      OR: filters.q
        ? [
            { fullName: { contains: filters.q, mode: "insensitive" as const } },
            { email: { contains: filters.q, mode: "insensitive" as const } },
            { subject: { contains: filters.q, mode: "insensitive" as const } },
          ]
        : undefined,
    };
  const [items, total] = await db.$transaction([
    db.contactMessage.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { id: "asc" }],
      take: 50,
      skip: (filters.page - 1) * 50,
    }),
    db.contactMessage.count({ where }),
  ]);
  return {
    items,
    total,
    page: filters.page,
    pages: Math.max(1, Math.ceil(total / 50)),
  };
}
export async function updateContact(id: string, input: unknown) {
  const actor = await requirePermission("BOOKING_WRITE"),
    data = schema.contactStatus.parse(input);
  return db.$transaction(async (tx) => {
    const changed = await tx.contactMessage.updateMany({
      where: { id, version: data.version },
      data: { status: data.status, version: { increment: 1 } },
    });
    ensure(changed.count === 1, 409, "CONFLICT");
    await tx.auditLog.create({
      data: {
        actorId: actor.id,
        action: "CONTACT_STATUS_CHANGED",
        resourceType: "ContactMessage",
        resourceId: id,
        metadata: { status: data.status },
      },
    });
    return { ok: true };
  });
}
