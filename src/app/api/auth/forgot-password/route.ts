import { api, jsonBody, throttle } from "@/server/platform/routes";
import { requestRecovery } from "@/server/platform/auth";
export const POST = api(async (req) => {
  await throttle(req, "forgot-password");
  return requestRecovery(await jsonBody(req));
});
