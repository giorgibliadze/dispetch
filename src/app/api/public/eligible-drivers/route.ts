import { api, query, throttle } from "@/server/platform/routes";
import { eligibleDrivers } from "@/server/business/catalog";
export const GET = api(async (req) => {
  await throttle(req, "eligible-drivers", 120);
  return eligibleDrivers(query(req));
});
