import { api, jsonBody, throttle } from "@/server/platform/routes";
import { register } from "@/server/platform/auth";
export const POST = api(async (req) => {
  await throttle(req, "register", 8);
  return register(await jsonBody(req));
});
