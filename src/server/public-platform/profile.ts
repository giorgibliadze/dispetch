import { db } from "@/lib/db";
import { requirePermission, requireRoles } from "@/server/platform/access";
import { ensure } from "@/server/platform/errors";
import * as schema from "@/schemas/public-platform";
import type { Prisma } from "@prisma/client";
export const editablePublicProfileSelect = {
  id: true,
  publicDisplayName: true,
  publicDescription: true,
  vehicleDescription: true,
  capacity: true,
  serviceAreas: true,
  availability: true,
  publicConsent: true,
  publicListingAuthorized: true,
  publicReviewStatus: true,
  publicReviewedAt: true,
  version: true,
  photos: {
    where: { hiddenAt: null },
    select: { id: true, imageId: true, kind: true },
  },
  categories: {
    where: { enabled: true },
    select: {
      categoryId: true,
      category: {
        select: {
          id: true,
          nameKa: true,
          nameEn: true,
          nameRu: true,
          isActive: true,
        },
      },
    },
  },
} satisfies Prisma.DriverProfileSelect;
export async function ownPublicProfile() {
  const actor = await requireRoles("DRIVER");
  ensure(actor.driverProfile, 403, "FORBIDDEN");
  const result = await db.driverProfile.findUnique({
    where: { id: actor.driverProfile.id, userId: actor.id },
    select: editablePublicProfileSelect,
  });
  ensure(result, 404, "NOT_FOUND");
  return result;
}
export async function managementPublicProfile(id: string) {
  await requirePermission("DRIVER_READ");
  const result = await db.driverProfile.findUnique({
    where: { id },
    select: editablePublicProfileSelect,
  });
  ensure(result, 404, "NOT_FOUND");
  return result;
}
export async function savePublicProfile(input: unknown) {
  const actor = await requireRoles("DRIVER"),
    data = schema.publicProfileInput.parse(input);
  ensure(actor.driverProfile, 403, "FORBIDDEN");
  return db.$transaction(async (tx) => {
    const id = actor.driverProfile!.id;
    await tx.$queryRaw`SELECT id FROM "Driver" WHERE id=${id} FOR UPDATE`;
    const profile = await tx.driverProfile.findUnique({
      where: { id, userId: actor.id },
      select: { version: true },
    });
    ensure(profile, 404, "NOT_FOUND");
    ensure(profile.version === data.version, 409, "CONFLICT");
    const categoryIds = [...new Set(data.categoryIds)];
    ensure(
      (await tx.vehicleCategory.count({
        where: { id: { in: categoryIds }, isActive: true },
      })) === categoryIds.length,
      400,
      "INVALID_CATEGORY",
    );
    const { categoryIds: unused, version, ...values } = data;
    void unused;
    void version;
    await tx.driverProfile.update({
      where: { id },
      data: {
        ...values,
        publicListingAuthorized: false,
        publicReviewStatus: data.publicConsent ? "PENDING_REVIEW" : "DRAFT",
        publicReviewedAt: null,
        version: { increment: 1 },
      },
    });
    await tx.driverVehicleCategory.updateMany({
      where: { driverId: id },
      data: { enabled: false },
    });
    for (const categoryId of categoryIds)
      await tx.driverVehicleCategory.upsert({
        where: { driverId_categoryId: { driverId: id, categoryId } },
        create: { driverId: id, categoryId },
        update: { enabled: true },
      });
    await tx.auditLog.create({
      data: {
        actorId: actor.id,
        action: "PUBLIC_PROFILE_SUBMITTED",
        resourceType: "DriverProfile",
        resourceId: id,
      },
    });
    return { ok: true };
  });
}
export async function updateAvailability(input: unknown) {
  const actor = await requireRoles("DRIVER"),
    data = schema.availabilityInput.parse(input);
  ensure(actor.driverProfile, 403, "FORBIDDEN");
  await db.driverProfile.update({
    where: { id: actor.driverProfile.id, userId: actor.id },
    data,
  });
  return { ok: true };
}
export async function reviewPublicProfile(id: string, input: unknown) {
  const actor = await requirePermission("DRIVER_REVIEW"),
    data = schema.publicReview.parse(input);
  return db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "Driver" WHERE id=${id} FOR UPDATE`;
    const profile = await tx.driverProfile.findUnique({
      where: { id },
      select: {
        version: true,
        approvalStatus: true,
        publicConsent: true,
        publicDisplayName: true,
        user: { select: { isActive: true, role: true } },
        categories: {
          where: { enabled: true, category: { isActive: true } },
          select: { categoryId: true },
        },
      },
    });
    ensure(profile?.user, 404, "NOT_FOUND");
    ensure(profile.version === data.version, 409, "CONFLICT");
    if (data.publish || data.approveCapabilities)
      ensure(
        profile.approvalStatus === "APPROVED" &&
          profile.user.isActive &&
          profile.user.role === "DRIVER" &&
          profile.categories.length > 0,
        409,
        "PUBLIC_PROFILE_INELIGIBLE",
      );
    if (data.publish)
      ensure(
        profile.publicConsent && profile.publicDisplayName.length >= 1,
        409,
        "PUBLIC_PROFILE_INELIGIBLE",
      );
    await tx.driverProfile.update({
      where: { id },
      data: {
        publicListingAuthorized: data.publish,
        publicReviewStatus: data.publish
          ? "PUBLISHED"
          : data.approveCapabilities
            ? "DRAFT"
            : "REJECTED",
        publicReviewedAt: new Date(),
        version: { increment: 1 },
      },
    });
    await tx.auditLog.create({
      data: {
        actorId: actor.id,
        action: "PUBLIC_PROFILE_REVIEWED",
        resourceType: "DriverProfile",
        resourceId: id,
        metadata: { published: data.publish, reason: data.reason },
      },
    });
    return { ok: true };
  });
}
