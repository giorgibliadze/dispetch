import { api, throttle } from "@/server/platform/routes";
import { requirePermission } from "@/server/platform/access";
import { submitBusinessBooking } from "@/server/business/booking";
export const POST = api(async (req) => {
  await requirePermission("BOOKING_WRITE");
  await throttle(req, "management-intake", 30);
  return submitBusinessBooking(req);
});
