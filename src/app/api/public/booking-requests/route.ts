import { api, throttle } from "@/server/platform/routes";
import { submitFlowRequest } from "@/server/public-platform/booking-flow";
export const POST = api(async (req) => {
  await throttle(req, "booking-flow", 10);
  return submitFlowRequest(req);
});
