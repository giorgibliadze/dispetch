import "server-only";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireOwner } from "../platform/access";
import { ensure } from "../platform/errors";
export const settingsInput = z
  .object({
    legalName: z.string().trim().min(1).max(160),
    registrationNumber: z.string().trim().max(80).default(""),
    legalAddress: z.string().trim().max(240).default(""),
    invoiceLegalConfirmed: z.boolean(),
    taxLabel: z.string().trim().max(80).default(""),
    taxRate: z
      .union([
        z.literal(""),
        z.string().regex(/^(0(\.\d{1,4})?|1(\.0{1,4})?)$/),
      ])
      .default(""),
    documentRetentionDays: z
      .union([z.literal(""), z.coerce.number().int().min(1).max(3650)])
      .default(""),
    retentionPolicy: z.string().trim().max(2000).default(""),
    emergencyAlwaysAvailable: z.boolean().default(false),
    version: z.number().int().min(0),
    confirmed: z.literal(true),
  })
  .strict()
  .refine((v) => !v.documentRetentionDays || v.retentionPolicy.length >= 20)
  .refine((v) => !v.taxRate || !!v.taxLabel)
  .refine((v) => !v.invoiceLegalConfirmed || !!v.legalAddress);
export async function businessSettings() {
  await requireOwner();
  return (
    (await db.businessSettings.findUnique({ where: { id: "default" } })) ?? {
      legalName: "georgiandispetch",
      registrationNumber: null,
      legalAddress: null,
      invoiceLegalConfirmed: false,
      taxLabel: null,
      taxRate: null,
      documentRetentionDays: null,
      retentionPolicy: null,
      emergencyAlwaysAvailable: false,
      version: 0,
    }
  );
}
export async function saveBusinessSettings(input: unknown) {
  const actor = await requireOwner(),
    data = settingsInput.parse(input);
  return db.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(7721965)`;
    const previous = await tx.businessSettings.findUnique({
      where: { id: "default" },
    });
    ensure((previous?.version ?? 0) === data.version, 409, "CONFLICT");
    const values = {
      legalName: data.legalName,
      registrationNumber: data.registrationNumber || null,
      legalAddress: data.legalAddress || null,
      invoiceLegalConfirmed: data.invoiceLegalConfirmed,
      taxLabel: data.taxLabel || null,
      taxRate: data.taxRate || null,
      documentRetentionDays: data.documentRetentionDays || null,
      retentionPolicy: data.retentionPolicy || null,
      emergencyAlwaysAvailable: data.emergencyAlwaysAvailable,
      version: data.version + 1,
    };
    await tx.businessSettings.upsert({
      where: { id: "default" },
      create: { id: "default", ...values },
      update: values,
    });
    await tx.auditLog.create({
      data: {
        actorId: actor.id,
        action: "BUSINESS_SETTINGS_UPDATED",
        resourceType: "BusinessSettings",
        resourceId: "default",
      },
    });
    return { ok: true };
  });
}
export async function retention() {
  const config = await db.businessSettings.findUnique({
    where: { id: "default" },
    select: { documentRetentionDays: true, retentionPolicy: true },
  });
  ensure(
    config?.documentRetentionDays && config.retentionPolicy,
    503,
    "RETENTION_NOT_CONFIGURED",
  );
  return {
    ...config,
    expiresAt: new Date(Date.now() + config.documentRetentionDays * 86400000),
  };
}
