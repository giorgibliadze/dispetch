import { api, query, throttle } from "@/server/platform/routes";
import { publicCalendar } from "@/server/business/scheduling";
export const GET = api(async (req) => {
  await throttle(req, "public-calendar", 180);
  return publicCalendar(query(req));
});
