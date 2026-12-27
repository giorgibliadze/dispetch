import { api, jsonBody, throttle } from "@/server/platform/routes";
import { registerCustomer } from "@/server/platform/auth";
export const POST = api(async (req) => {
  await throttle(req, "customer-register", 8);
  return registerCustomer(await jsonBody(req));
});
