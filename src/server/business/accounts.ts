import "server-only";
import type { NextRequest } from "next/server";
import { z } from "zod";
import { randomUUID } from "node:crypto";
import { db } from "@/lib/db";
import { registration, employeeCreate } from "@/schemas/platform";
import { requireOwner } from "../platform/access";
import { boundedForm, files } from "../public-platform/multipart";
import {
  normalizeImage,
  MAX_IMAGE_BYTES,
} from "../public-platform/image-processing";
import { retention } from "./settings";
import { identity, protect } from "./protection";
import { hashPassword } from "../platform/passwords";
import { ensure } from "../platform/errors";
import { throttle } from "../platform/routes";
export async function createManagedAccount(
  req: NextRequest,
  role: "DRIVER" | "DISPATCHER",
) {
  const actor = await requireOwner();
  await throttle(req, "managed-account:" + actor.id, 20);
  const form = await boundedForm(req, MAX_IMAGE_BYTES * 5 + 32768);
  const payload = form.get("payload");
  ensure(typeof payload === "string", 400, "VALIDATION_FAILED");
  let input: unknown;
  try {
    input = JSON.parse(payload);
  } catch {
    ensure(false, 400, "VALIDATION_FAILED");
  }
  const validated = z
    .object({
      personalId: z
        .string()
        .regex(/^\d{11}$/)
        .optional(),
      account: z.unknown(),
      isActive: z.boolean().default(true),
      categoryIds: z.array(z.string().min(1).max(100)).max(40).default([]),
      serviceId: z.string().max(100).optional(),
      transporterTypeId: z.string().max(100).optional(),
      weekdays: z.array(z.number().int().min(0).max(6)).max(7).default([]),
      startMinute: z.number().int().min(0).max(1439).default(540),
      endMinute: z.number().int().min(1).max(1440).default(1080),
    })
    .strict()
    .parse(input);
  const account =
    role === "DISPATCHER"
      ? employeeCreate.parse(validated.account)
      : registration.parse(validated.account);
  const uploads = files(form, "file", 1);
  const extraKinds = [
    "LICENSE_FRONT",
    "INSURANCE_FRONT",
    "TRANSPORTER",
  ] as const;
  const extras =
    role === "DRIVER"
      ? extraKinds.flatMap((kind) =>
          files(form, kind, 1).map((file) => ({ kind, file })),
        )
      : [];
  const collecting = Boolean(
    validated.personalId || uploads.length || extras.length,
  );
  const policy = collecting || role === "DISPATCHER" ? await retention() : null;
  if (role === "DISPATCHER")
    ensure(
      validated.personalId && uploads.length === 1,
      400,
      "IDENTITY_REQUIRED",
    );
  ensure(validated.endMinute > validated.startMinute, 400, "INVALID_TIME");
  const personal = validated.personalId ? identity(validated.personalId) : null;
  const image = uploads[0] ? await normalizeImage(uploads[0]) : null;
  const extraImages = await Promise.all(
    extras.map(async ({ kind, file }) => ({
      kind,
      image: await normalizeImage(file),
    })),
  );
  const passwordHash = await hashPassword(account.password),
    documentId = randomUUID();
  return db.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        firstName: account.firstName,
        lastName: account.lastName,
        email: account.email,
        phone: account.phone,
        passwordHash,
        role,
        isActive: validated.isActive,
        permissions: "permissions" in account ? account.permissions : [],
        ...(role === "DISPATCHER"
          ? { dispatcherProfile: { create: { ...personal } } }
          : {
              driverProfile: {
                create: {
                  ...personal,
                  categories: {
                    create: validated.categoryIds.map((categoryId) => ({
                      categoryId,
                    })),
                  },
                  workingSchedule: {
                    create: validated.weekdays.map((weekday) => ({
                      weekday,
                      startMinute: validated.startMinute,
                      endMinute: validated.endMinute,
                    })),
                  },
                  ...(validated.serviceId
                    ? {
                        capabilities: {
                          create: {
                            capabilityKey: randomUUID(),
                            serviceId: validated.serviceId,
                            transporterTypeId:
                              validated.transporterTypeId || null,
                            reviewedAt: new Date(),
                          },
                        },
                      }
                    : {}),
                  vehicleDescription:
                    "vehicleDescription" in account
                      ? account.vehicleDescription
                      : "",
                  licensePlate:
                    "licensePlate" in account ? account.licensePlate : "",
                  capacity: "capacity" in account ? account.capacity : 1,
                },
              },
            }),
      },
      select: {
        id: true,
        driverProfile: { select: { id: true } },
        dispatcherProfile: { select: { id: true } },
      },
    });
    if (validated.categoryIds.length)
      ensure(
        (await tx.vehicleCategory.count({
          where: { id: { in: validated.categoryIds }, isActive: true },
        })) === new Set(validated.categoryIds).size,
        400,
        "CATEGORY_UNAVAILABLE",
      );
    if (image && policy && (user.dispatcherProfile || user.driverProfile))
      await tx.privateDocument.create({
        data: {
          id: documentId,
          scope: role,
          kind: "IDENTITY_FRONT",
          dispatcherId: user.dispatcherProfile?.id,
          driverId: user.driverProfile?.id,
          ownerUserId: actor.id,
          encryptedData: new Uint8Array(
            protect(image.data, "document:" + documentId),
          ),
          byteSize: image.byteSize,
          expiresAt: policy.expiresAt,
        },
      });
    if (policy && user.driverProfile)
      for (const { kind, image } of extraImages) {
        const id = randomUUID();
        await tx.privateDocument.create({
          data: {
            id,
            scope: "DRIVER",
            kind,
            driverId: user.driverProfile.id,
            ownerUserId: actor.id,
            encryptedData: new Uint8Array(
              protect(image.data, "document:" + id),
            ),
            byteSize: image.byteSize,
            expiresAt: policy.expiresAt,
          },
        });
      }
    await tx.auditLog.create({
      data: {
        actorId: actor.id,
        action: role + "_CREATED",
        resourceType: "User",
        resourceId: user.id,
      },
    });
    return { ok: true, id: user.id };
  });
}
export async function archiveDriver(id: string, input: unknown) {
  const actor = await requireOwner(),
    data = z
      .object({ confirmed: z.literal(true), archived: z.boolean() })
      .strict()
      .parse(input);
  return db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT "id" FROM "Driver" WHERE "id"=${id} FOR UPDATE`;
    const driver = await tx.driverProfile.findUnique({
      where: { id },
      select: { userId: true },
    });
    ensure(driver?.userId, 404, "NOT_FOUND");
    await tx.driverProfile.update({
      where: { id },
      data: {
        deletedAt: data.archived ? new Date() : null,
        approvalStatus: "SUSPENDED",
        availability: "UNAVAILABLE",
        publicListingAuthorized: false,
        publicReviewedAt: null,
        version: { increment: 1 },
      },
    });
    await tx.user.update({
      where: { id: driver.userId },
      data: { isActive: !data.archived },
    });
    if (data.archived)
      await tx.session.updateMany({
        where: { userId: driver.userId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    await tx.auditLog.create({
      data: {
        actorId: actor.id,
        action: data.archived ? "DRIVER_ARCHIVED" : "DRIVER_RESTORED",
        resourceType: "DriverProfile",
        resourceId: id,
      },
    });
    return { ok: true };
  });
}
