import { api, jsonBody, query } from "@/server/platform/routes";
import {
  listBookings,
  createOperationalBooking,
} from "@/server/platform/bookings";
export const GET = api((req) => listBookings(query(req)));
export const POST = api(async (req) =>
  createOperationalBooking(await jsonBody(req)),
);
