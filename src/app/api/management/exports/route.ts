import { requireOwner } from "@/server/platform/access";
import { z } from "zod";
import { api, query, jsonBody, throttle } from "@/server/platform/routes";
import { exportData } from "@/server/business/exports";
export const GET = api(async (req) => {
  await requireOwner();
  await throttle(req, "business-export", 30);
  return exportData(query(req));
});
export const POST = api(async (req) => {
  await requireOwner();
  await throttle(req, "sensitive-export", 5);
  z.object({ confirmed: z.literal(true) })
    .strict()
    .parse(await jsonBody(req));
  return exportData(query(req), true);
});
