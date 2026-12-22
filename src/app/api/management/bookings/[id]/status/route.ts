import { jsonBody, parameter } from "@/server/platform/routes";
import { updateBookingStatus } from "@/server/platform/bookings";
export const POST = parameter(async (id, req) =>
  updateBookingStatus(id, await jsonBody(req)),
);
