import type { NextRequest } from "next/server";
import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { digest } from "@/server/platform/access";
import { ensure } from "@/server/platform/errors";
import { reference } from "@/server/platform/bookings";
import { jsonBody } from "@/server/platform/http";
import { day } from "@/schemas/platform";
import { flowInput } from "@/schemas/public-platform";
import { publicDriverWhere } from "./projections";
import { boundedForm, files } from "./multipart";
import { normalizeImage, MAX_IMAGE_BYTES } from "./image-processing";
import { stageImage, discardStaged } from "./storage";
export async function submitFlowRequest(req: NextRequest) {
  let input: unknown,
    uploads: File[] = [];
  if (req.headers.get("content-type")?.startsWith("multipart/form-data;")) {
    const form = await boundedForm(req, 4 * MAX_IMAGE_BYTES + 65536);
    ensure(
      [...form.keys()].every((key) => ["payload", "photos"].includes(key)),
      400,
      "INVALID_UPLOAD",
    );
    const payload = form.get("payload");
    ensure(
      typeof payload === "string" && payload.length <= 32768,
      400,
      "VALIDATION_FAILED",
    );
    try {
      input = JSON.parse(payload);
    } catch {
      ensure(false, 400, "VALIDATION_FAILED");
    }
    uploads = files(form, "photos", 4);
  } else input = await jsonBody(req);
  return createFlowBooking(input, uploads);
}
export async function createFlowBooking(input: unknown, files: File[] = []) {
  const data = flowInput.parse(input);
  ensure(files.length <= 4, 400, "PHOTO_LIMIT");
  const images = [];
  for (const file of files) images.push(await normalizeImage(file));
  const payloadHash = digest(
    JSON.stringify({ ...data, photos: images.map((image) => image.sha256) }),
  );
  const existing = await db.booking.findUnique({
    where: { submissionKey: data.idempotencyKey },
    select: { reference: true, status: true, submissionPayloadHash: true },
  });
  if (existing) {
    ensure(
      existing.submissionPayloadHash === payloadHash,
      409,
      "IDEMPOTENCY_CONFLICT",
    );
    return { ok: true, reference: existing.reference, status: existing.status };
  }
  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Tbilisi",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
  ensure(data.transportationDate >= today, 400, "INVALID_DATE");
  const staged: Awaited<ReturnType<typeof stageImage>>[] = [];
  try {
    for (const image of images) staged.push(await stageImage(image));
    return await db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "VehicleCategory" WHERE id=${data.vehicleCategoryId} FOR SHARE`;
      ensure(
        await tx.vehicleCategory.count({
          where: { id: data.vehicleCategoryId, isActive: true },
        }),
        400,
        "INVALID_CATEGORY",
      );
      if (data.preferredDriverId) {
        await tx.$queryRaw`SELECT id FROM "Driver" WHERE id=${data.preferredDriverId} FOR UPDATE`;
        ensure(
          await tx.driverProfile.count({
            where: {
              id: data.preferredDriverId,
              ...publicDriverWhere(data.vehicleCategoryId),
              availability: "AVAILABLE",
            },
          }),
          409,
          "PREFERRED_DRIVER_UNAVAILABLE",
        );
      }
      const booking = await tx.booking.create({
        data: {
          reference: reference(),
          submissionKey: data.idempotencyKey,
          submissionPayloadHash: payloadHash,
          vehicleCategoryId: data.vehicleCategoryId,
          preferredDriverId: data.preferredDriverId,
          assignedDriverId: null,
          status: "IN_PROGRESS",
          customerName: data.customerName,
          customerPhone: data.customerPhone,
          customerEmail: data.customerEmail || null,
          manufacturer: data.manufacturer,
          model: data.model,
          productionYear: data.productionYear,
          vehicle:
            `${data.productionYear} ${data.manufacturer} ${data.model}`.slice(
              0,
              160,
            ),
          vehicleCondition: data.vehicleCondition,
          vehicleAdditionalInfo: data.vehicleAdditionalInfo,
          pickup: data.pickup,
          destination: data.destination,
          transportationDate: day(data.transportationDate),
          preferredTime: data.preferredTime || null,
          customerNote: data.customerNote,
          statusHistory: {
            create: {
              toStatus: "IN_PROGRESS",
              reason: "Public transportation request",
            },
          },
        },
        select: { id: true, reference: true, status: true },
      });
      for (const image of staged) {
        const saved = await tx.storedImage.create({
          data: image,
          select: { id: true },
        });
        await tx.bookingPhoto.create({
          data: { bookingId: booking.id, imageId: saved.id },
        });
      }
      await tx.auditLog.create({
        data: {
          action: "PUBLIC_BOOKING_CREATED",
          resourceType: "Booking",
          resourceId: booking.id,
        },
      });
      return { ok: true, reference: booking.reference, status: booking.status };
    });
  } catch (error) {
    await discardStaged(staged);
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      const other = await db.booking.findUnique({
        where: { submissionKey: data.idempotencyKey },
        select: { reference: true, status: true, submissionPayloadHash: true },
      });
      if (other) {
        ensure(
          other.submissionPayloadHash === payloadHash,
          409,
          "IDEMPOTENCY_CONFLICT",
        );
        return { ok: true, reference: other.reference, status: other.status };
      }
    }
    throw error;
  }
}
