import { z } from "zod";
export const listingSchema = z.object({
  id: z.number().int().positive(),
  vin: z.string().regex(/^[A-HJ-NPR-Z0-9]{17}$/),
  car: z.string().min(1).max(80),
  origin: z.string().min(1).max(120),
  destination: z.string().min(1).max(120),
  price: z.number().int().min(1).max(100000),
  status: z.enum(["open", "assigned", "transit", "delivered", "cancelled"]),
  condition: z.enum(["დადის", "არ დადის"]),
  date: z.iso.date(),
  owner: z.string().min(1),
  driver: z.string().optional(),
  note: z.string().max(500),
  mine: z.boolean(),
  offers: z.array(
    z.object({
      driver: z.string(),
      price: z.number().int().min(1).max(100000),
    }),
  ),
});
export const driverSchema = z.object({
  id: z.string().min(1),
  key: z.string().min(1),
  name: z.string().max(100),
  truck: z.string().min(1).max(70),
  plate: z.string().min(1).max(20),
  capacity: z.number().int().min(1).max(20),
  unavailable: z.number().int().min(0).max(20),
  price: z.number().int().min(1).max(100000),
  score: z.number().min(0).max(5),
  ratingCount: z.number().int().min(0),
  completed: z.number().int().min(0),
  photo: z
    .string()
    .max(3000000)
    .regex(/^(driver-[12]\.webp|data:image\/jpeg;base64,[a-zA-Z0-9+/=]+)$/),
  reviews: z.array(
    z.object({
      order: z.number().int(),
      score: z.number().int().min(1).max(5),
      comment: z.string().max(250),
    }),
  ),
});
export const authorizationSchema = z.object({
  code: z.string().min(1).max(100),
  loadId: z.number().int(),
  vin: z.string().length(17),
  car: z.string().max(80),
  origin: z.string().max(120),
  destination: z.string().max(120),
  owner: z.string(),
  driver: z.string(),
  expires: z.number().positive(),
  revoked: z.boolean().optional(),
  used: z.boolean().optional(),
});
export const workspaceSchema = z
  .object({
    "autoload-demo-v1": z.array(listingSchema).max(1000).optional(),
    "autoload-drivers-v3": z.array(driverSchema).max(100).optional(),
    "autoload-docs-v2": z
      .object({
        identities: z.record(z.string(), z.boolean()),
        docs: z.array(authorizationSchema).max(1000),
        requests: z.array(z.json()).max(1000),
      })
      .optional(),
    "autoload-suite-v4": z
      .object({
        payments: z.record(z.string(), z.json()),
        insurance: z.record(z.string(), z.json()),
        photos: z.record(z.string(), z.json()),
        progress: z.record(z.string(), z.json()),
        bookings: z.array(z.json()),
        sos: z.array(z.json()),
        referrals: z.array(z.json()),
        port: z.record(z.string(), z.json()),
        notices: z
          .array(z.object({ text: z.string().max(500), at: z.iso.datetime() }))
          .max(60),
        prefs: z.object({
          sms: z.boolean(),
          whatsapp: z.boolean(),
          viber: z.boolean(),
        }),
        commission: z.number().min(0).max(30),
        blocked: z.array(z.string()),
        complaints: z.array(z.json()),
        comparisons: z.record(z.string(), z.json()),
      })
      .optional(),
  })
  .strict();
