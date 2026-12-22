import "server-only";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import type { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireUser, hasPermission, type Actor } from "../platform/access";
import { ensure } from "../platform/errors";
import { boundedForm, files } from "../public-platform/multipart";
import {
  normalizeImage,
  MAX_IMAGE_BYTES,
} from "../public-platform/image-processing";
import { protect, reveal } from "./protection";
import { retention } from "./settings";
import { throttle } from "../platform/routes";
const targetInput = z.object({
  scope: z.enum(["DRIVER", "DISPATCHER", "CUSTOMER"]),
  targetId: z.string().min(1).max(100),
});
const kind = z.enum([
  "IDENTITY_FRONT",
  "IDENTITY_BACK",
  "LICENSE_FRONT",
  "LICENSE_BACK",
  "INSURANCE_FRONT",
  "INSURANCE_BACK",
  "TRANSPORTER",
]);
export const documentSelect = {
  id: true,
  kind: true,
  status: true,
  reviewNote: true,
  createdAt: true,
  expiresAt: true,
  reviewedAt: true,
} as const;
async function authorize(
  actor: Actor,
  scope: string,
  id: string,
  write = false,
) {
  if (scope === "DRIVER") {
    const driver = await db.driverProfile.findUnique({
      where: { id },
      select: { userId: true, deletedAt: true },
    });
    ensure(driver, 404, "NOT_FOUND");
    ensure(
      actor.role === "OWNER" ||
        (actor.role === "DRIVER" && driver.userId === actor.id) ||
        (!write && hasPermission(actor, "DRIVER_REVIEW")),
      403,
      "FORBIDDEN",
    );
  } else if (scope === "DISPATCHER") {
    ensure(actor.role === "OWNER", 403, "FORBIDDEN");
    ensure(
      await db.dispatcherProfile.findUnique({
        where: { id },
        select: { id: true },
      }),
      404,
      "NOT_FOUND",
    );
  } else {
    ensure(
      actor.role === "OWNER" ||
        (!write && hasPermission(actor, "BOOKING_READ")),
      403,
      "FORBIDDEN",
    );
    ensure(
      await db.customer.findUnique({ where: { id }, select: { id: true } }),
      404,
      "NOT_FOUND",
    );
  }
}
function parent(scope: string, id: string) {
  return scope === "DRIVER"
    ? { driverId: id }
    : scope === "DISPATCHER"
      ? { dispatcherId: id }
      : { customerId: id };
}
export async function listDocuments(input: unknown) {
  const actor = await requireUser(),
    target = targetInput.parse(input);
  await authorize(actor, target.scope, target.targetId);
  return db.privateDocument.findMany({
    where: {
      ...parent(target.scope, target.targetId),
      scope: target.scope,
      replacedAt: null,
      purgedAt: null,
      expiresAt: { gt: new Date() },
    },
    select: documentSelect,
    orderBy: { createdAt: "desc" },
  });
}
export async function uploadDocument(req: NextRequest) {
  const actor = await requireUser();
  await throttle(req, "private-document:" + actor.id, 30);
  const policy = await retention();
  const form = await boundedForm(req, MAX_IMAGE_BYTES + 16384);
  const target = targetInput.parse({
    scope: form.get("scope"),
    targetId: form.get("targetId"),
  });
  const documentKind = kind.parse(form.get("kind"));
  if (target.scope !== "DRIVER")
    ensure(
      ["IDENTITY_FRONT", "IDENTITY_BACK"].includes(documentKind),
      400,
      "VALIDATION_FAILED",
    );
  await authorize(actor, target.scope, target.targetId, true);
  const uploads = files(form, "file", 1);
  ensure(uploads.length === 1, 400, "INVALID_UPLOAD");
  const image = await normalizeImage(uploads[0]),
    id = randomUUID();
  const encryptedData = new Uint8Array(protect(image.data, "document:" + id));
  return db.$transaction(async (tx) => {
    // Serialize replacements of the same slot; only one current document survives.
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${target.scope + ":" + target.targetId + ":" + documentKind}, 0))`;
    await tx.privateDocument.updateMany({
      where: {
        ...parent(target.scope, target.targetId),
        scope: target.scope,
        kind: documentKind,
        replacedAt: null,
      },
      data: { replacedAt: new Date() },
    });
    const doc = await tx.privateDocument.create({
      data: {
        id,
        scope: target.scope,
        kind: documentKind,
        ...parent(target.scope, target.targetId),
        ownerUserId: actor.id,
        encryptedData,
        mimeType: image.mimeType,
        byteSize: image.byteSize,
        expiresAt: policy.expiresAt,
      },
      select: documentSelect,
    });
    await tx.auditLog.create({
      data: {
        actorId: actor.id,
        action: "PRIVATE_DOCUMENT_SUBMITTED",
        resourceType: "PrivateDocument",
        resourceId: id,
      },
    });
    return { ok: true, document: doc };
  });
}
export async function deliverDocument(id: string) {
  const actor = await requireUser();
  const doc = await db.privateDocument.findUnique({
    where: { id },
    select: {
      scope: true,
      driverId: true,
      dispatcherId: true,
      customerId: true,
      encryptedData: true,
      expiresAt: true,
      replacedAt: true,
      purgedAt: true,
    },
  });
  ensure(doc, 404, "NOT_FOUND");
  await authorize(
    actor,
    doc.scope,
    (doc.driverId || doc.dispatcherId || doc.customerId)!,
  );
  ensure(
    doc.encryptedData &&
      !doc.replacedAt &&
      !doc.purgedAt &&
      doc.expiresAt > new Date(),
    404,
    "NOT_FOUND",
  );
  const data = reveal(doc.encryptedData, "document:" + id);
  await db.auditLog.create({
    data: {
      actorId: actor.id,
      action: "PRIVATE_DOCUMENT_VIEWED",
      resourceType: "PrivateDocument",
      resourceId: id,
    },
  });
  return new Response(new Uint8Array(data), {
    headers: {
      "Content-Type": "image/webp",
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      "Content-Disposition": 'inline; filename="private-document.webp"',
      "Content-Security-Policy": "default-src 'none'; sandbox",
      "Referrer-Policy": "no-referrer",
    },
  });
}
export async function reviewDocument(id: string, input: unknown) {
  const actor = await requireUser(),
    data = z
      .object({
        status: z.enum(["APPROVED", "REJECTED"]),
        reviewNote: z.string().trim().max(1000),
        confirmed: z.literal(true),
      })
      .strict()
      .parse(input);
  const doc = await db.privateDocument.findUnique({
    where: { id },
    select: {
      scope: true,
      driverId: true,
      dispatcherId: true,
      customerId: true,
    },
  });
  ensure(doc, 404, "NOT_FOUND");
  ensure(
    actor.role === "OWNER" ||
      (doc.scope === "DRIVER" && hasPermission(actor, "DRIVER_REVIEW")),
    403,
    "FORBIDDEN",
  );
  await authorize(
    actor,
    doc.scope,
    (doc.driverId || doc.dispatcherId || doc.customerId)!,
  );
  return db.$transaction(async (tx) => {
    const result = await tx.privateDocument.updateMany({
      where: {
        id,
        replacedAt: null,
        purgedAt: null,
        expiresAt: { gt: new Date() },
      },
      data: {
        status: data.status,
        reviewNote: data.reviewNote,
        reviewedAt: new Date(),
      },
    });
    ensure(result.count, 409, "CONFLICT");
    await tx.auditLog.create({
      data: {
        actorId: actor.id,
        action: "PRIVATE_DOCUMENT_REVIEWED",
        resourceType: "PrivateDocument",
        resourceId: id,
        metadata: { status: data.status },
      },
    });
    return { ok: true };
  });
}
