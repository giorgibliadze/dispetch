import { z } from "zod";
export const phone = z
  .string()
  .trim()
  .min(7)
  .max(30)
  .regex(/^\+?[0-9][0-9 ()-]{6,29}$/)
  .transform((value) => value.replace(/[\s()-]/g, ""))
  .refine((value) => /^\+?\d{7,20}$/.test(value));
export const email = z
  .email()
  .max(254)
  .transform((value) => value.trim().toLowerCase());
export const password = z.string().min(12).max(128);
const name = z.string().trim().min(1).max(80);
export const permissions = [
  "BOOKING_READ",
  "BOOKING_WRITE",
  "BOOKING_ASSIGN",
  "BOOKING_STATUS",
  "DRIVER_READ",
  "DRIVER_REVIEW",
  "CUSTOMER_ACCOUNT_READ",
  "CUSTOMER_ACCOUNT_WRITE",
] as const;
export const registration = z
  .object({
    firstName: name,
    lastName: name,
    phone,
    email,
    password,
    passwordConfirmation: z.string(),
    vehicleDescription: z.string().trim().min(2).max(160),
    licensePlate: z.string().trim().min(2).max(30),
    capacity: z.coerce.number().int().min(1).max(20),
    terms: z.literal(true),
  })
  .strict()
  .refine((data) => data.password === data.passwordConfirmation, {
    path: ["passwordConfirmation"],
    message: "Passwords do not match",
  });
export const authAreas = ["driver", "management", "customer"] as const;
export const login = z
  .object({
    email,
    password: z.string().min(1).max(128),
    area: z.enum(authAreas),
    /** Page to return to after signing in; honoured only inside the account's own area. */
    next: z.string().max(300).optional(),
  })
  .strict();
export const forgot = z
  .object({ email, area: z.enum(authAreas).default("driver") })
  .strict();
/** Self-service customer accounts: the role is fixed server-side and never accepted from input. */
export const customerRegistration = z
  .object({
    firstName: name,
    lastName: name,
    phone,
    email,
    password,
    passwordConfirmation: z.string(),
    privacyAccepted: z.literal(true),
  })
  .strict()
  .refine((data) => data.password === data.passwordConfirmation, {
    path: ["passwordConfirmation"],
    message: "Passwords do not match",
  });
export const resetPassword = z
  .object({
    token: z.string().min(20).max(128),
    password,
    passwordConfirmation: z.string(),
  })
  .strict()
  .refine((data) => data.password === data.passwordConfirmation, {
    path: ["passwordConfirmation"],
    message: "Passwords do not match",
  });
export const changePassword = z
  .object({
    currentPassword: z.string().min(1).max(128),
    password,
    passwordConfirmation: z.string(),
  })
  .strict()
  .refine((data) => data.password === data.passwordConfirmation, {
    path: ["passwordConfirmation"],
    message: "Passwords do not match",
  });
export const publicBooking = z
  .object({
    idempotencyKey: z.uuid().optional(),
    customerName: z.string().trim().min(2).max(160),
    customerPhone: phone,
    customerEmail: z.union([email, z.literal("")]).optional(),
    vehicle: z.string().trim().min(2).max(160),
    vin: z
      .union([
        z
          .string()
          .toUpperCase()
          .regex(/^[A-HJ-NPR-Z0-9]{17}$/),
        z.literal(""),
      ])
      .optional(),
    pickup: z.string().trim().min(2).max(240),
    destination: z.string().trim().min(2).max(240),
    transportationDate: z.iso.date(),
    customerNote: z.string().trim().max(2000).default(""),
  })
  .strict();
export const createBooking = publicBooking
  .extend({ internalNotes: z.string().trim().max(4000).default("") })
  .strict();
export const editBooking = createBooking
  .omit({ idempotencyKey: true })
  .extend({ version: z.number().int().min(0) })
  .strict();
export const assignBooking = z
  .object({
    driverId: z.string().min(1).nullable(),
    version: z.number().int().min(0),
    reason: z.string().trim().max(1000).default(""),
    confirmed: z.literal(true),
  })
  .strict();
export const changeStatus = z
  .object({
    status: z.enum(["IN_PROGRESS", "COMPLETED", "CANCELLED"]),
    version: z.number().int().min(0),
    reason: z.string().trim().max(1000).default(""),
    confirmed: z.literal(true),
  })
  .strict()
  .refine((data) => data.status !== "CANCELLED" || data.reason.length >= 3, {
    path: ["reason"],
    message: "Cancellation reason required",
  });
export const bookingFilters = z.object({
  vehicleCategoryId: z.string().max(100).optional(),
  completedFrom: z.iso.date().optional(),
  completedTo: z.iso.date().optional(),
  customerId: z.string().max(100).optional(),
  serviceId: z.string().max(100).optional(),
  vehicleBodyType: z
    .enum(["SEDAN", "SUV", "HATCHBACK", "PICKUP", "MINIBUS"])
    .optional(),
  condition: z.enum(["drives", "doesNotDrive", "doesNotStart"]).optional(),
  minPrice: z
    .string()
    .regex(/^\d{1,12}(\.\d{1,2})?$/)
    .optional(),
  maxPrice: z
    .string()
    .regex(/^\d{1,12}(\.\d{1,2})?$/)
    .optional(),
  createdFrom: z.iso.date().optional(),
  createdTo: z.iso.date().optional(),
  assignment: z.enum(["assigned", "unassigned"]).optional(),
  sort: z
    .enum([
      "newest",
      "oldest",
      "priceAsc",
      "priceDesc",
      "transportDate",
      "status",
    ])
    .default("newest"),
  q: z.string().trim().max(160).default(""),
  status: z.enum(["IN_PROGRESS", "COMPLETED", "CANCELLED"]).optional(),
  driverId: z.string().optional(),
  from: z.iso.date().optional(),
  to: z.iso.date().optional(),
  page: z.coerce.number().int().min(1).default(1),
  archived: z.enum(["active", "archived", "all"]).default("active"),
});
export const driverEdit = z
  .object({
    firstName: name,
    lastName: name,
    phone,
    vehicleDescription: z.string().trim().min(2).max(160),
    licensePlate: z.string().trim().min(2).max(30),
    capacity: z.coerce.number().int().min(1).max(20),
  })
  .strict();
export const driverApproval = z
  .object({
    status: z.enum(["PENDING", "APPROVED", "REJECTED", "SUSPENDED"]),
    reason: z.string().trim().max(1000).default(""),
    confirmed: z.literal(true),
  })
  .strict();
export const employeeCreate = z
  .object({
    firstName: name,
    lastName: name,
    phone,
    email,
    password,
    passwordConfirmation: z.string(),
    permissions: z.array(z.enum(permissions)).default([...permissions]),
  })
  .strict()
  .refine((data) => data.password === data.passwordConfirmation, {
    path: ["passwordConfirmation"],
    message: "Passwords do not match",
  });
export const employeeEdit = z
  .object({
    firstName: name,
    lastName: name,
    phone,
    email,
    permissions: z.array(z.enum(permissions)),
    isActive: z.boolean(),
    confirmed: z.literal(true),
  })
  .strict();
export const financeInput = z
  .object({
    bookingId: z.string().optional(),
    driverId: z.string().optional(),
    type: z.enum([
      "REVENUE",
      "DRIVER_PAYMENT",
      "TRANSPORT_EXPENSE",
      "ADDITIONAL_EXPENSE",
    ]),
    paymentStatus: z.enum(["PAID", "UNPAID"]),
    amount: z.string().regex(/^\d{1,12}(\.\d{1,2})?$/),
    occurredAt: z.iso.date(),
    note: z.string().trim().max(2000).default(""),
    confirmed: z.literal(true),
  })
  .strict()
  .refine((data) => data.type !== "DRIVER_PAYMENT" || Boolean(data.driverId), {
    path: ["driverId"],
    message: "Driver required",
  });
export const periodFilters = z.object({
  q: z.string().trim().max(160).default(""),
  categoryId: z.string().max(100).optional(),
  preset: z
    .enum([
      "today",
      "last7",
      "last30",
      "last3Months",
      "last6Months",
      "currentMonth",
      "previousMonth",
      "currentYear",
      "custom",
    ])
    .optional(),
  ledgerPage: z.coerce.number().int().min(1).default(1),
  sort: z
    .enum([
      "newest",
      "oldest",
      "priceAsc",
      "priceDesc",
      "name",
      "count",
      "completed",
    ])
    .default("newest"),
  driverId: z.string().max(100).optional(),
  serviceId: z.string().max(100).optional(),
  month: z.coerce.number().int().min(1).max(12).optional(),
  year: z.coerce.number().int().min(2000).max(2200).optional(),
  from: z.iso.date().optional(),
  to: z.iso.date().optional(),
  group: z.enum(["month", "year"]).default("month"),
});
export function day(value: string) {
  return new Date(value + "T00:00:00.000Z");
}
