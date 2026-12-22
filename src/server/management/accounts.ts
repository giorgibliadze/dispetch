import "server-only";
import { z } from "zod";
import { db } from "@/lib/db";
import { email, phone, password } from "@/schemas/platform";
import { requireOwner } from "../platform/access";
import { ensure } from "../platform/errors";
import { hashPassword } from "../platform/passwords";
export async function accountAvailability(input: unknown) {
  await requireOwner();
  const f = z
    .object({
      email: email.optional(),
      phone: phone.optional(),
      excludeId: z.string().max(100).optional(),
    })
    .parse(input);
  const users = await db.user.findMany({
    where: {
      id: f.excludeId ? { not: f.excludeId } : undefined,
      OR: [
        ...(f.email ? [{ email: f.email }] : []),
        ...(f.phone ? [{ phone: f.phone }] : []),
      ],
    },
    select: { email: true, phone: true },
  });
  return {
    emailAvailable: !users.some((r) => r.email === f.email),
    phoneAvailable: !users.some((r) => r.phone === f.phone),
  };
}
export async function driverAccount(driverId: string, input: unknown) {
  const actor = await requireOwner();
  const data = z
    .object({ email, phone, isActive: z.boolean(), confirmed: z.literal(true) })
    .strict()
    .parse(input);
  return db.$transaction(async (tx) => {
    const profile = await tx.driverProfile.findUnique({
      where: { id: driverId },
      select: { userId: true, deletedAt: true },
    });
    ensure(profile?.userId && !profile.deletedAt, 409, "CONFLICT");
    await tx.user.update({
      where: { id: profile.userId },
      data: { email: data.email, phone: data.phone, isActive: data.isActive },
    });
    await tx.session.updateMany({
      where: { userId: profile.userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    if (!data.isActive)
      await tx.driverProfile.update({
        where: { id: driverId },
        data: {
          availability: "UNAVAILABLE",
          publicListingAuthorized: false,
          version: { increment: 1 },
        },
      });
    await tx.auditLog.create({
      data: {
        actorId: actor.id,
        action: "DRIVER_ACCOUNT_UPDATED",
        resourceType: "User",
        resourceId: profile.userId,
        metadata: { isActive: data.isActive },
      },
    });
    return { ok: true };
  });
}
export async function driverPassword(driverId: string, input: unknown) {
  const actor = await requireOwner();
  const data = z
    .object({
      password,
      passwordConfirmation: z.string(),
      confirmed: z.literal(true),
    })
    .strict()
    .refine((v) => v.password === v.passwordConfirmation)
    .parse(input);
  const passwordHash = await hashPassword(data.password);
  return db.$transaction(async (tx) => {
    const profile = await tx.driverProfile.findUnique({
      where: { id: driverId },
      select: { userId: true },
    });
    ensure(profile?.userId, 404, "NOT_FOUND");
    await tx.user.update({
      where: { id: profile.userId },
      data: { passwordHash },
    });
    await tx.session.updateMany({
      where: { userId: profile.userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    await tx.passwordReset.updateMany({
      where: { userId: profile.userId, usedAt: null },
      data: { usedAt: new Date() },
    });
    await tx.auditLog.create({
      data: {
        actorId: actor.id,
        action: "DRIVER_CREDENTIALS_CHANGED",
        resourceType: "User",
        resourceId: profile.userId,
      },
    });
    return { ok: true };
  });
}
