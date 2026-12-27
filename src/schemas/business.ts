import { z } from "zod";
import { email, phone } from "./platform";
export const vehicleBodies = [
  "SEDAN",
  "SUV",
  "HATCHBACK",
  "PICKUP",
  "MINIBUS",
] as const;
export const locationZones = ["CITY", "OUTSIDE_CITY"] as const;
export const businessBooking = z
  .object({
    serviceDetails: z
      .record(
        z.string(),
        z.union([z.string().max(1000), z.number().int().min(1).max(200)]),
      )
      .default({}),
    idempotencyKey: z.uuid(),
    serviceId: z.string().min(1).max(100),
    vehicleCategoryId: z.string().max(100).default(""),
    transporterTypeId: z.string().max(100).default(""),
    preferredDriverId: z.string().max(100).nullable(),
    transportationDate: z.iso.date(),
    preferredTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
    firstName: z.string().trim().min(1).max(80),
    lastName: z.string().trim().min(1).max(80),
    customerPhone: phone,
    customerEmail: z.union([email, z.literal("")]).default(""),
    personalId: z.string().regex(/^\d{11}$/),
    privacyAccepted: z.literal(true),
    manufacturer: z.string().trim().max(80).default(""),
    model: z.string().trim().max(80).default(""),
    productionYear: z
      .union([
        z.literal(""),
        z.coerce
          .number()
          .int()
          .min(1900)
          .max(new Date().getFullYear() + 1),
      ])
      .default(""),
    vehicleBodyType: z.enum(vehicleBodies).nullable().default(null),
    engineStarts: z.boolean().nullable().default(null),
    vehicleDrives: z.boolean().nullable().default(null),
    containerNumber: z.string().trim().max(40).default(""),
    pickup: z.string().trim().min(2).max(240),
    destination: z.string().trim().max(240).default(""),
    customerNote: z.string().trim().max(2000).default(""),
    internalNotes: z.string().trim().max(4000).default(""),
    routeKey: z.string().trim().max(160).default(""),
    serviceLocationId: z.string().max(100).default(""),
    locationZone: z.enum(locationZones).nullable().default(null),
    expectedPriceRuleId: z.string().max(100).nullable(),
    expectedPrice: z.string().max(40).nullable(),
  })
  .strict()
  .refine((v) => !v.vehicleDrives || v.engineStarts === true, {
    path: ["vehicleDrives"],
  });
export const quoteInput = z.object({
  pickup: z.string().trim().max(240).default(""),
  destination: z.string().trim().max(240).default(""),
  serviceId: z.string().min(1).max(100),
  vehicleCategoryId: z.string().max(100).default(""),
  transporterTypeId: z.string().max(100).default(""),
  routeKey: z.string().trim().max(160).default(""),
  locationId: z.string().max(100).default(""),
  zone: z.union([z.enum(locationZones), z.literal("")]).default(""),
});
