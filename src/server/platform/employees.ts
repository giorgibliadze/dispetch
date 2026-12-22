import { db } from "@/lib/db";
import { requireOwner } from "./access";
import * as schema from "@/schemas/platform";
import { hashPassword } from "./passwords";
import { ensure } from "./errors";
const employeeSelect = {
  id: true,
  firstName: true,
  lastName: true,
  email: true,
  phone: true,
  permissions: true,
  isActive: true,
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
export async function createEmployee(input: unknown) {
  const actor = await requireOwner(),
    data = schema.employeeCreate.parse(input),
    hash = await hashPassword(data.password);
  return db.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        firstName: data.firstName,
        lastName: data.lastName,
        email: data.email,
        phone: data.phone,
        passwordHash: hash,
        role: "DISPATCHER",
        permissions: data.permissions,
      },
      select: { id: true },
    });
    await tx.auditLog.create({
      data: {
        actorId: actor.id,
        action: "DISPATCHER_CREATED",
        resourceType: "User",
        resourceId: user.id,
        metadata: { permissions: data.permissions },
      },
    });
    return { ok: true, id: user.id };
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
