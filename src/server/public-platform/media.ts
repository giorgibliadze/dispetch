import { db } from "@/lib/db";
import type { NextRequest } from "next/server";
import {
  requireRoles,
  requirePermission,
  requireOwner,
  currentUser,
  hasPermission,
} from "@/server/platform/access";
import { ensure } from "@/server/platform/errors";
import { boundedForm, files } from "./multipart";
import { normalizeImage, MAX_IMAGE_BYTES } from "./image-processing";
import { normalizeIcon, MAX_ICON_BYTES } from "./icon-processing";
import { stageImage, discardStaged, imageBytes } from "./storage";
import { publicDriverWhere } from "./projections";
import sharp from "sharp";

import { MEDIA_WIDTHS } from "../../lib/media-url";
const resized = new Map<string, Uint8Array<ArrayBuffer>>();
let resizedBytes = 0;
const RESIZED_LIMIT = 48 * 1024 * 1024;
/** Downscaled WebP for a stored image. Image ids are immutable, so copies are kept in a bounded memory cache. */
async function downscaled(
  id: string,
  data: Uint8Array<ArrayBuffer>,
  width: number,
) {
  const key = `${id}:${width}`,
    hit = resized.get(key);
  if (hit) {
    resized.delete(key);
    resized.set(key, hit);
    return hit;
  }
  const out = new Uint8Array(
    await sharp(data, { limitInputPixels: 16000000, animated: false })
      .resize({ width, withoutEnlargement: true })
      .webp({ quality: 78 })
      .toBuffer(),
  );
  // Keep the original when it is already smaller.
  const result = out.byteLength < data.byteLength ? out : data;
  resized.set(key, result);
  resizedBytes += result.byteLength;
  for (const [old, bytes] of resized) {
    if (resizedBytes <= RESIZED_LIMIT) break;
    resized.delete(old);
    resizedBytes -= bytes.byteLength;
  }
  return result;
}
export async function uploadDriverPhoto(req: NextRequest, driverId?: string) {
  const actor = driverId
    ? await requirePermission("DRIVER_WRITE")
    : await requireRoles("DRIVER");
  const id = driverId || actor.driverProfile?.id;
  ensure(id, 403, "FORBIDDEN");
  ensure(
    await db.driverProfile.count({
      where: { id, ...(!driverId ? { userId: actor.id } : {}) },
    }),
    404,
    "NOT_FOUND",
  );
  const form = await boundedForm(req, MAX_IMAGE_BYTES + 32768);
  ensure(
    [...form.keys()].every((key) => ["image", "kind"].includes(key)),
    400,
    "INVALID_UPLOAD",
  );
  const kind = form.get("kind");
  ensure(kind === "PROFILE" || kind === "TRANSPORTER", 400, "INVALID_UPLOAD");
  const upload = files(form, "image", 1);
  ensure(upload.length === 1, 400, "INVALID_UPLOAD");
  const staged = await stageImage(await normalizeImage(upload[0]));
  try {
    return await db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "Driver" WHERE id=${id} FOR UPDATE`;
      ensure(
        kind === "PROFILE" ||
          (await tx.driverPhoto.count({
            where: { driverId: id, hiddenAt: null, kind: "TRANSPORTER" },
          })) < 6,
        400,
        "PHOTO_LIMIT",
      );
      if (kind === "PROFILE")
        await tx.driverPhoto.updateMany({
          where: { driverId: id, kind: "PROFILE", hiddenAt: null },
          data: { hiddenAt: new Date() },
        });
      const image = await tx.storedImage.create({
        data: staged,
        select: { id: true },
      });
      const photo = await tx.driverPhoto.create({
        data: { driverId: id, imageId: image.id, kind },
        select: { id: true, imageId: true, kind: true },
      });
      await tx.driverProfile.update({
        where: { id },
        data: {
          publicListingAuthorized: false,
          publicReviewStatus: "PENDING_REVIEW",
          publicReviewedAt: null,
          version: { increment: 1 },
        },
      });
      await tx.auditLog.create({
        data: {
          actorId: actor.id,
          action: "DRIVER_PHOTO_UPLOADED",
          resourceType: "DriverProfile",
          resourceId: id,
        },
      });
      return { ok: true, photo };
    });
  } catch (error) {
    await discardStaged([staged]);
    throw error;
  }
}
export async function hideDriverPhoto(id: string) {
  const actor = await requireRoles("OWNER", "DISPATCHER", "DRIVER");
  const photo = await db.driverPhoto.findUnique({
    where: { id },
    select: { driverId: true, driver: { select: { userId: true } } },
  });
  ensure(photo, 404, "NOT_FOUND");
  ensure(
    actor.role === "DRIVER"
      ? photo.driver.userId === actor.id
      : hasPermission(actor, "DRIVER_WRITE"),
    403,
    "FORBIDDEN",
  );
  return db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "Driver" WHERE id=${photo.driverId} FOR UPDATE`;
    await tx.driverPhoto.update({
      where: { id },
      data: { hiddenAt: new Date() },
    });
    await tx.driverProfile.update({
      where: { id: photo.driverId },
      data: {
        publicListingAuthorized: false,
        publicReviewStatus: "PENDING_REVIEW",
        publicReviewedAt: null,
        version: { increment: 1 },
      },
    });
    await tx.auditLog.create({
      data: {
        actorId: actor.id,
        action: "DRIVER_PHOTO_HIDDEN",
        resourceType: "DriverPhoto",
        resourceId: id,
      },
    });
    return { ok: true };
  });
}
export async function uploadCategoryImage(id: string, req: NextRequest) {
  const actor = await requireOwner();
  ensure(await db.vehicleCategory.count({ where: { id } }), 404, "NOT_FOUND");
  const form = await boundedForm(req, MAX_IMAGE_BYTES + 32768);
  ensure(
    [...form.keys()].every((key) => key === "image"),
    400,
    "INVALID_UPLOAD",
  );
  const upload = files(form, "image", 1);
  ensure(upload.length === 1, 400, "INVALID_UPLOAD");
  const staged = await stageImage(await normalizeImage(upload[0]));
  try {
    return await db.$transaction(async (tx) => {
      const image = await tx.storedImage.create({
        data: staged,
        select: { id: true },
      });
      await tx.vehicleCategory.update({
        where: { id },
        data: { imageId: image.id, version: { increment: 1 } },
      });
      await tx.auditLog.create({
        data: {
          actorId: actor.id,
          action: "CATEGORY_IMAGE_UPDATED",
          resourceType: "VehicleCategory",
          resourceId: id,
        },
      });
      return { ok: true };
    });
  } catch (error) {
    await discardStaged([staged]);
    throw error;
  }
}
export async function uploadCategoryIcon(id: string, req: NextRequest) {
  const actor = await requireOwner();
  ensure(await db.vehicleCategory.count({ where: { id } }), 404, "NOT_FOUND");
  const form = await boundedForm(req, MAX_ICON_BYTES + 32768);
  ensure(
    [...form.keys()].every((key) => key === "icon"),
    400,
    "INVALID_UPLOAD",
  );
  const upload = files(form, "icon", 1);
  ensure(upload.length === 1, 400, "INVALID_UPLOAD");
  const { monochrome, ...icon } = await normalizeIcon(upload[0]);
  const staged = await stageImage(icon);
  try {
    return await db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "VehicleCategory" WHERE id=${id} FOR UPDATE`;
      const image = await tx.storedImage.create({
        data: staged,
        select: { id: true },
      });
      // Replacing detaches the previous icon; the stored file stays referenced by audit history only.
      await tx.vehicleCategory.update({
        where: { id },
        data: {
          iconImageId: image.id,
          iconMonochrome: monochrome,
          version: { increment: 1 },
        },
      });
      await tx.auditLog.create({
        data: {
          actorId: actor.id,
          action: "CATEGORY_ICON_UPDATED",
          resourceType: "VehicleCategory",
          resourceId: id,
          metadata: { mimeType: icon.mimeType, monochrome },
        },
      });
      return { ok: true, monochrome };
    });
  } catch (error) {
    await discardStaged([staged]);
    throw error;
  }
}
export async function removeCategoryIcon(id: string) {
  const actor = await requireOwner();
  return db.$transaction(async (tx) => {
    const changed = await tx.vehicleCategory.updateMany({
      where: { id, iconImageId: { not: null } },
      data: {
        iconImageId: null,
        iconMonochrome: false,
        version: { increment: 1 },
      },
    });
    ensure(changed.count, 404, "NOT_FOUND");
    await tx.auditLog.create({
      data: {
        actorId: actor.id,
        action: "CATEGORY_ICON_REMOVED",
        resourceType: "VehicleCategory",
        resourceId: id,
      },
    });
    return { ok: true };
  });
}
export async function serveImage(id: string, requestedWidth?: number) {
  const image = await db.storedImage.findUnique({
    where: { id },
    select: { provider: true, objectKey: true, mimeType: true },
  });
  ensure(image, 404, "NOT_FOUND");
  const actor = await currentUser();
  const publicPhoto = await db.driverPhoto.count({
      where: { imageId: id, hiddenAt: null, driver: publicDriverWhere() },
    }),
    publicCategory = await db.vehicleCategory.count({
      where: { OR: [{ imageId: id }, { iconImageId: id }], isActive: true },
    });
  let allowed = publicPhoto > 0 || publicCategory > 0;
  if (!allowed && actor) {
    if (actor.role === "OWNER") allowed = true;
    else if (
      ["DISPATCHER", "DRIVER"].includes(actor.role) &&
      (await db.vehicleCategory.count({ where: { iconImageId: id } }))
    )
      allowed = true;
    else if (actor.role === "DISPATCHER") {
      allowed =
        (hasPermission(actor, "DRIVER_READ") &&
          (await db.driverPhoto.count({ where: { imageId: id } })) > 0) ||
        (hasPermission(actor, "BOOKING_READ") &&
          (await db.bookingPhoto.count({ where: { imageId: id } })) > 0);
    } else if (actor.role === "DRIVER")
      allowed =
        (await db.driverPhoto.count({
          where: { imageId: id, driver: { userId: actor.id } },
        })) > 0 ||
        (await db.bookingPhoto.count({
          where: {
            imageId: id,
            booking: { assignedDriver: { userId: actor.id } },
          },
        })) > 0;
  }
  ensure(allowed, actor ? 403 : 401, actor ? "FORBIDDEN" : "UNAUTHENTICATED");
  const stored = await db.storedImage.findUniqueOrThrow({
    where: { id },
    select: { data: true },
  });
  const original = await imageBytes({ ...image, data: stored.data });
  // Only the two formats ever stored; SVG is served under a sandboxing CSP and nosniff.
  const type =
    image.mimeType === "image/svg+xml" ? "image/svg+xml" : "image/webp";
  // Resizing happens only after the access check above has passed.
  const width =
    requestedWidth && type === "image/webp"
      ? (MEDIA_WIDTHS.find((w) => w >= requestedWidth) ?? null)
      : null;
  const data = width ? await downscaled(id, original, width) : original;
  return new Response(data, {
    headers: {
      "Content-Type": type,
      "Content-Length": String(data.byteLength),
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      "Content-Disposition": `inline; filename="image.${type === "image/svg+xml" ? "svg" : "webp"}"`,
      "Content-Security-Policy":
        "default-src 'none'; style-src 'unsafe-inline'; sandbox",
    },
  });
}
