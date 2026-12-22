import { jsonBody, parameter } from "@/server/platform/routes";
import {
  bookingDetails,
  editOperationalBooking,
} from "@/server/platform/bookings";
export const GET = parameter((id) => bookingDetails(id));
export const PATCH = parameter(async (id, req) =>
  editOperationalBooking(id, await jsonBody(req)),
);
