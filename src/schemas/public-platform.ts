import { z } from "zod";
import { iconColors } from "../lib/icon-palette";
import { phone, email, publicBooking } from "./platform";
const text = (max: number) => z.string().trim().min(1).max(max);
export const availabilityValues = ["AVAILABLE", "BUSY", "UNAVAILABLE"] as const;
export const vehicleConditions = ["RUNNING", "NON_RUNNING", "DAMAGED"] as const;
export const contactInput = z
  .object({
    fullName: text(160),
    phone,
    email,
    subject: text(160),
    message: text(4000),
  })
  .strict();
export const contactQuery = z.object({
  sort: z.enum(["newest", "oldest"]).default("newest"),
  q: z.string().trim().max(160).default(""),
  status: z.enum(["NEW", "READ", "ARCHIVED"]).optional(),
  page: z.coerce.number().int().min(1).default(1),
});
export const contactStatus = z
  .object({
    status: z.enum(["NEW", "READ", "ARCHIVED"]),
    version: z.number().int().min(0),
    confirmed: z.literal(true),
  })
  .strict();
const categoryFields = {
  slug: z.string().regex(/^[a-z][a-z0-9-]{1,39}$/),
  nameKa: text(80),
  nameEn: text(80),
  nameRu: text(80),
  descriptionKa: text(500),
  descriptionEn: text(500),
  descriptionRu: text(500),
  vehicleTypesKa: text(300),
  vehicleTypesEn: text(300),
  vehicleTypesRu: text(300),
  builtinImage: z
    .enum([
      "",
      "/vehicles/small.svg",
      "/vehicles/medium.svg",
      "/vehicles/large.svg",
      "/vehicles/oversized.svg",
    ])
    .default(""),
  sortOrder: z.coerce.number().int().min(0).max(9999),
  isActive: z.boolean(),
  /** Brand colour for monochrome uploaded icons; empty keeps the original colours. */
  iconColor: z.enum(["", ...iconColors]).default(""),
};
export const categoryCreate = z.object(categoryFields).strict();
export const categoryEdit = z
  .object({
    ...categoryFields,
    version: z.number().int().min(0),
    confirmed: z.literal(true),
  })
  .strict();
export const directoryQuery = z.object({
  q: z.string().trim().max(120).default(""),
  categoryId: z.string().max(80).optional(),
  availability: z.enum(availabilityValues).optional(),
  serviceArea: z.string().trim().max(80).optional(),
  page: z.coerce.number().int().min(1).default(1),
});
export const publicProfileInput = z
  .object({
    publicDisplayName: text(120),
    publicDescription: z.string().trim().max(2000),
    vehicleDescription: text(160),
    categoryIds: z.array(z.string().min(1).max(80)).max(40),
    serviceAreas: z.array(text(80)).max(20),
    availability: z.enum(availabilityValues),
    publicConsent: z.boolean(),
    version: z.number().int().min(0),
  })
  .strict()
  .refine((data) => !data.publicConsent || data.categoryIds.length > 0, {
    path: ["categoryIds"],
    message: "Category required",
  });
export const availabilityInput = z
  .object({ availability: z.enum(availabilityValues) })
  .strict();
export const publicReview = z
  .object({
    publish: z.boolean(),
    approveCapabilities: z.boolean().default(false),
    version: z.number().int().min(0),
    reason: z.string().trim().max(1000).default(""),
    confirmed: z.literal(true),
  })
  .strict();
export const flowInput = z
  .object({
    idempotencyKey: z.uuid(),
    vehicleCategoryId: z.string().min(1).max(80),
    preferredDriverId: z.string().min(1).max(80).nullable().default(null),
    customerName: publicBooking.shape.customerName,
    customerPhone: phone,
    customerEmail: z.union([email, z.literal("")]).optional(),
    manufacturer: text(80),
    model: text(80),
    productionYear: z.coerce
      .number()
      .int()
      .min(1900)
      .max(new Date().getFullYear() + 1),
    vehicleCondition: z.enum(vehicleConditions),
    vehicleAdditionalInfo: z.string().trim().max(2000).default(""),
    pickup: publicBooking.shape.pickup,
    destination: publicBooking.shape.destination,
    transportationDate: z.iso.date(),
    preferredTime: z
      .union([z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/), z.literal("")])
      .optional(),
    customerNote: z.string().trim().max(2000).default(""),
  })
  .strict();
export type FlowInput = z.infer<typeof flowInput>;
