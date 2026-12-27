import { activeEquipment } from "./capabilities";
import { routeKey } from "./route-key";
import "server-only";
import { z } from "zod";
import { currentUser, hasPermission } from "../platform/access";
import type { NextRequest } from "next/server";
import type { Prisma } from "@prisma/client";
import { randomUUID } from "node:crypto";
import { db } from "@/lib/db";
import { businessBooking, quoteInput } from "@/schemas/business";
import { ensure } from "../platform/errors";
import { reference } from "../platform/bookings";
import { bookingSubmission } from "../platform/booking-submission";
import { boundedForm, files } from "../public-platform/multipart";
import {
  normalizeImage,
  MAX_IMAGE_BYTES,
} from "../public-platform/image-processing";
import { publicDriverWhere } from "../public-platform/projections";
import { stageImage, discardStaged } from "../public-platform/storage";
import { identity, protect } from "./protection";
import { retention } from "./settings";
import { assertAvailable } from "./scheduling";
import { localInstant } from "./time";
export async function priceRule(tx: Prisma.TransactionClient, input: unknown) {
  const data = quoteInput.parse(input);
  // Location-priced services only use a rule configured for the chosen location
  // (and zone); without one the request shows "price to be confirmed", never a fallback.
  const rules = await tx.servicePrice.findMany({
    where: {
      serviceId: data.serviceId,
      isActive: true,
      locationId: data.locationId || null,
      ...(data.locationId
        ? { OR: [{ zone: null }, { zone: data.zone || undefined }] }
        : { zone: null }),
      AND: [
        {
          OR: [
            { categoryId: null },
            { categoryId: data.vehicleCategoryId || null },
          ],
        },
        {
          OR: [
            { transporterTypeId: null },
            { transporterTypeId: data.transporterTypeId || null },
          ],
        },
        { OR: [{ routeKey: "" }, { routeKey: data.routeKey }] },
      ],
    },
    select: {
      id: true,
      amount: true,
      currency: true,
      categoryId: true,
      transporterTypeId: true,
      routeKey: true,
      zone: true,
    },
  });
  const score = (r: (typeof rules)[number]) =>
    Number(!!r.categoryId) * 8 +
    Number(!!r.transporterTypeId) * 4 +
    Number(!!r.routeKey) * 2 +
    Number(!!r.zone);
  rules.sort((a, b) => score(b) - score(a));
  ensure(
    rules.length < 2 || score(rules[0]) !== score(rules[1]),
    409,
    "AMBIGUOUS_PRICE_CONFIGURATION",
  );
  return rules[0] ?? null;
}
/** Location-priced services need an active location and a zone; other services take neither. */
async function assertLocation(
  tx: Prisma.TransactionClient,
  service: { locationPricing: boolean },
  locationId: string,
  zone: string | null,
) {
  if (!service.locationPricing) {
    ensure(!locationId && !zone, 400, "VALIDATION_FAILED");
    return;
  }
  if (!locationId) {
    // Until any location is confirmed the service stays bookable at a price to be confirmed.
    ensure(
      !zone && !(await tx.serviceLocation.count({ where: { isActive: true } })),
      400,
      "LOCATION_REQUIRED",
    );
    return;
  }
  ensure(zone, 400, "ZONE_REQUIRED");
  ensure(
    await tx.serviceLocation.count({
      where: { id: locationId, isActive: true },
    }),
    400,
    "INVALID_LOCATION",
  );
}
export async function quote(input: unknown) {
  const data = quoteInput.parse(input);
  const service = await db.service.findFirst({
    where: { id: data.serviceId, isActive: true },
    select: { locationPricing: true },
  });
  ensure(service, 404, "NOT_FOUND");
  await assertLocation(db, service, data.locationId, data.zone || null);
  const price = await priceRule(db, {
    ...data,
    routeKey: routeKey(data.pickup, data.destination),
  });
  return price
    ? {
        priceRuleId: price.id,
        amount: price.amount.toFixed(2),
        currency: price.currency,
        assistanceRequired: false,
      }
    : {
        priceRuleId: null,
        amount: null,
        currency: "GEL",
        assistanceRequired: true,
      };
}
export async function submitBusinessBooking(req: NextRequest) {
  const policy = await retention();
  const form = await boundedForm(req, 5 * MAX_IMAGE_BYTES + 65536),
    payload = form.get("payload");
  ensure(
    typeof payload === "string" && payload.length <= 32768,
    400,
    "VALIDATION_FAILED",
  );
  let raw: unknown;
  try {
    raw = JSON.parse(payload);
  } catch {
    ensure(false, 400, "VALIDATION_FAILED");
  }
  const actor = await currentUser();
  const data = businessBooking.parse(raw),
    ids = files(form, "identity", 1),
    photos = files(form, "photos", 4);
  ensure(
    !data.internalNotes || (actor && hasPermission(actor, "BOOKING_WRITE")),
    403,
    "FORBIDDEN",
  );
  ensure(ids.length === 1, 400, "IDENTITY_REQUIRED");
  const idImage = await normalizeImage(ids[0]),
    images = await Promise.all(photos.map(normalizeImage));
  const personal = identity(data.personalId),
    [h, m] = data.preferredTime.split(":").map(Number),
    start = localInstant(data.transportationDate, h * 60 + m);
  ensure(start > new Date(), 400, "INVALID_DATE");
  return bookingSubmission(
    data.idempotencyKey,
    {
      source: "business-public",
      actorId: actor?.id ?? null,
      ...data,
      identityImage: idImage.sha256,
      images: images.map((i) => i.sha256),
    },
    async (identityKey) => {
      const staged: Awaited<ReturnType<typeof stageImage>>[] = [];
      try {
        for (const image of images) staged.push(await stageImage(image));
        return await db.$transaction(async (tx) => {
          await tx.$queryRaw`SELECT "id" FROM "Service" WHERE "id"=${data.serviceId} FOR SHARE`;
          const service = await tx.service.findFirst({
            where: { id: data.serviceId, isActive: true },
          });
          ensure(service, 400, "INVALID_SERVICE");
          ensure(
            !service.requiresVehicle ||
              (data.manufacturer &&
                data.model &&
                data.vehicleBodyType &&
                data.engineStarts !== null &&
                data.vehicleDrives !== null),
            400,
            "VEHICLE_REQUIRED",
          );
          ensure(
            !service.requiresCategory || data.vehicleCategoryId,
            400,
            "INVALID_CATEGORY",
          );
          ensure(
            !service.requiresContainer || data.containerNumber,
            400,
            "CONTAINER_REQUIRED",
          );
          await assertLocation(
            tx,
            service,
            data.serviceLocationId,
            data.locationZone,
          );
          ensure(
            !["TRANSPORT", "TOW", "DRIVER"].includes(service.code ?? "") ||
              data.destination.length >= 2,
            400,
            "DESTINATION_REQUIRED",
          );
          if (data.vehicleCategoryId)
            ensure(
              await tx.vehicleCategory.count({
                where: { id: data.vehicleCategoryId, isActive: true },
              }),
              400,
              "INVALID_CATEGORY",
            );
          if (data.transporterTypeId)
            ensure(
              await tx.transporterType.count({
                where: { id: data.transporterTypeId, isActive: true },
              }),
              400,
              "INVALID_TRANSPORTER",
            );
          const details =
            service.code === "FUEL"
              ? z
                  .object({
                    fuelType: z.enum(["PETROL", "DIESEL"]),
                    fuelLitres: z.number().int().min(1).max(200),
                  })
                  .strict()
                  .parse(data.serviceDetails)
              : service.code === "SOS"
                ? z
                    .object({
                      assistanceType: z.enum(["BATTERY", "FLAT_TIRE", "OTHER"]),
                      incidentDescription: z.string().trim().min(5).max(1000),
                    })
                    .strict()
                    .parse(data.serviceDetails)
                : service.code === "DRIVER"
                  ? z
                      .object({
                        driverInstructions: z
                          .string()
                          .trim()
                          .max(1000)
                          .default(""),
                      })
                      .strict()
                      .parse(data.serviceDetails)
                  : service.code === "TOW"
                    ? z
                        .object({
                          recoveryNote: z.string().trim().max(1000).default(""),
                        })
                        .strict()
                        .parse(data.serviceDetails)
                    : z.object({}).strict().parse(data.serviceDetails);
          const end = new Date(
            start.getTime() + service.durationMinutes * 60000,
          );
          if (data.preferredDriverId) {
            await tx.$queryRaw`SELECT "id" FROM "Driver" WHERE "id"=${data.preferredDriverId} FOR UPDATE`;
            ensure(
              await tx.driverProfile.count({
                where: {
                  ...publicDriverWhere(data.vehicleCategoryId || undefined),
                  id: data.preferredDriverId,
                  deletedAt: null,
                  availability: "AVAILABLE",
                  capabilities: {
                    some: {
                      serviceId: service.id,
                      enabled: true,
                      reviewedAt: { not: null },
                      ...activeEquipment,
                      ...(data.transporterTypeId
                        ? { transporterTypeId: data.transporterTypeId }
                        : {}),
                      ...(data.vehicleBodyType
                        ? { vehicleTypes: { has: data.vehicleBodyType } }
                        : {}),
                      ...(data.engineStarts === false
                        ? { supportsNonStarting: true }
                        : {}),
                      ...(data.vehicleDrives === false
                        ? { supportsNonDriving: true }
                        : {}),
                    },
                  },
                },
              }),
              409,
              "PREFERRED_DRIVER_UNAVAILABLE",
            );
            await assertAvailable(tx, data.preferredDriverId, start, end);
          }
          // Serializes same-person concurrent requests without exposing the identity.
          await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${personal.personalIdLookup}, 0))`;
          let customer = await tx.customer.findUnique({
            where: { personalIdLookup: personal.personalIdLookup },
            select: { id: true },
          });
          if (!customer)
            customer = await tx.customer.create({
              data: {
                firstName: data.firstName,
                lastName: data.lastName,
                phone: data.customerPhone,
                email: data.customerEmail || null,
                ...personal,
              },
              select: { id: true },
            });
          // Unauthenticated requests never overwrite an existing customer's verified information.
          const vehicle = service.requiresVehicle
            ? await tx.vehicle.create({
                data: {
                  customerId: customer.id,
                  manufacturer: data.manufacturer,
                  model: data.model,
                  productionYear: data.productionYear || null,
                  bodyType: data.vehicleBodyType,
                },
                select: { id: true },
              })
            : null;
          const rule = await priceRule(tx, {
            ...data,
            routeKey: routeKey(data.pickup, data.destination),
            locationId: data.serviceLocationId,
            zone: data.locationZone ?? "",
          });
          ensure(
            (rule?.id ?? null) === data.expectedPriceRuleId &&
              (rule?.amount.toFixed(2) ?? null) === data.expectedPrice,
            409,
            "PRICE_CHANGED",
          );
          const booking = await tx.booking.create({
            data: {
              ...identityKey,
              // A signed-in customer owns the booking; staff remain its creator.
              createdById:
                actor && actor.role !== "CUSTOMER" ? actor.id : undefined,
              customerUserId: actor?.role === "CUSTOMER" ? actor.id : null,
              serviceLocationId: data.serviceLocationId || null,
              locationZone: data.locationZone,
              internalNotes: data.internalNotes,
              serviceDetails: details,
              reference: reference(),
              customerId: customer.id,
              vehicleRecordId: vehicle?.id,
              customerFirstName: data.firstName,
              customerLastName: data.lastName,
              customerName: `${data.firstName} ${data.lastName}`,
              customerPhone: data.customerPhone,
              customerEmail: data.customerEmail || null,
              serviceId: service.id,
              transporterTypeId: data.transporterTypeId || null,
              vehicleCategoryId: data.vehicleCategoryId || null,
              preferredDriverId: data.preferredDriverId,
              assignedDriverId: null,
              status: "IN_PROGRESS",
              manufacturer: data.manufacturer,
              model: data.model,
              productionYear: data.productionYear || null,
              vehicle:
                `${data.manufacturer} ${data.model}`.trim() || service.nameEn,
              vehicleBodyType: data.vehicleBodyType,
              engineStarts: data.engineStarts,
              vehicleDrives: data.vehicleDrives,
              vehicleCondition: service.requiresVehicle
                ? data.vehicleDrives
                  ? "RUNNING"
                  : "NON_RUNNING"
                : null,
              containerNumber: service.requiresContainer
                ? data.containerNumber
                : null,
              pickup: data.pickup,
              destination: data.destination,
              transportationDate: new Date(data.transportationDate),
              preferredTime: data.preferredTime,
              requestedStart: start,
              requestedEnd: end,
              durationMinutes: service.durationMinutes,
              customerNote: data.customerNote,
              priceSnapshot: rule?.amount ?? null,
              priceCurrency: rule?.currency ?? "GEL",
              priceRuleId: rule?.id ?? null,
              statusHistory: {
                create: {
                  toStatus: "IN_PROGRESS",
                  reason:
                    "Public preferred-time request; assignment not confirmed",
                },
              },
            },
            select: { id: true, reference: true, status: true },
          });
          const documentId = randomUUID();
          await tx.privateDocument.create({
            data: {
              id: documentId,
              scope: "CUSTOMER",
              kind: "IDENTITY_FRONT",
              customerId: customer.id,
              bookingId: booking.id,
              encryptedData: new Uint8Array(
                protect(idImage.data, "document:" + documentId),
              ),
              byteSize: idImage.byteSize,
              expiresAt: policy.expiresAt,
            },
          });
          for (const image of staged) {
            const stored = await tx.storedImage.create({
              data: image,
              select: { id: true },
            });
            await tx.bookingPhoto.create({
              data: { bookingId: booking.id, imageId: stored.id },
            });
          }
          await tx.auditLog.create({
            data: {
              actorId: actor?.id,
              action: "PUBLIC_BOOKING_CREATED",
              resourceType: "Booking",
              resourceId: booking.id,
            },
          });
          return {
            ok: true,
            reference: booking.reference,
            status: booking.status,
          };
        });
      } catch (error) {
        await discardStaged(staged);
        throw error;
      }
    },
    (existing) => ({
      ok: true,
      reference: existing.reference,
      status: existing.status,
    }),
  );
}
