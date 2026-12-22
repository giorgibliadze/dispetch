import { api, jsonBody, throttle } from "@/server/platform/routes";
import { submitPublicBooking } from "@/server/platform/bookings";
export const POST = api(async (req) => {
  await throttle(req, "booking", 10);
  return submitPublicBooking(await jsonBody(req));
});
