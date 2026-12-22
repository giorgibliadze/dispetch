import { jsonBody, parameter } from "@/server/platform/routes";
import { archiveBooking } from "@/server/platform/bookings";
import { z } from "zod";
export const POST = parameter(async (id, req) => {
  const data = z
    .object({
      version: z.number().int().min(0),
      archived: z.boolean(),
      confirmed: z.literal(true),
    })
    .strict()
    .parse(await jsonBody(req));
  return archiveBooking(id, data.version, data.archived);
});
