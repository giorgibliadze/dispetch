import { api, throttle } from "@/server/platform/routes";
import { submitBusinessBooking } from "@/server/business/booking";
export const POST = api(async (req) => {
  await throttle(req, "business-booking", 10);
  return submitBusinessBooking(req);
});
