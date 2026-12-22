import { api, query, throttle } from "@/server/platform/routes";
import { quote } from "@/server/business/booking";
export const GET = api(async (req) => {
  await throttle(req, "public-quote", 120);
  return quote(query(req));
});
