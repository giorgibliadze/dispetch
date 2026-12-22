import "server-only";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireOwner } from "../platform/access";
import { hashPassword } from "../platform/passwords";
import { password } from "@/schemas/platform";
import { ensure } from "../platform/errors";
import { identity } from "./protection";
import { retention } from "./settings";
export async function dispatcherIdentity(userId: string, input: unknown) {
  const actor = await requireOwner(),
    data = z
      .object({
        personalId: z.string().regex(/^\d{11}$/),
        confirmed: z.literal(true),
      })
      .strict()
      .parse(input);
  await retention();
  const values = identity(data.personalId);
  return db.$transaction(async (tx) => {
    ensure(
      await tx.user.findFirst({
        where: { id: userId, role: "DISPATCHER" },
        select: { id: true },
      }),
      404,
      "NOT_FOUND",
    );
    const profile = await tx.dispatcherProfile.upsert({
      where: { userId },
      create: { userId, ...values },
      update: values,
      select: { id: true },
    });
    await tx.auditLog.create({
      data: {
        actorId: actor.id,
        action: "DISPATCHER_IDENTITY_UPDATED",
        resourceType: "DispatcherProfile",
        resourceId: profile.id,
      },
    });
    return { ok: true, id: profile.id };
  });
}
export async function dispatcherPassword(userId: string, input: unknown) {
  const actor = await requireOwner(),
    data = z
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
    const updated = await tx.user.updateMany({
      where: { id: userId, role: "DISPATCHER" },
      data: { passwordHash },
    });
    ensure(updated.count, 404, "NOT_FOUND");
    await tx.session.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    await tx.passwordReset.updateMany({
      where: { userId, usedAt: null },
      data: { usedAt: new Date() },
    });
    await tx.auditLog.create({
      data: {
        actorId: actor.id,
        action: "DISPATCHER_CREDENTIALS_CHANGED",
        resourceType: "User",
        resourceId: userId,
      },
    });
    return { ok: true };
  });
}
