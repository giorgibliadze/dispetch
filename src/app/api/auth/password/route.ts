import { api, jsonBody, throttle } from "@/server/platform/routes";
import { updatePassword } from "@/server/platform/auth";
export const POST = api(async (req) => {
  await throttle(req, "password");
  return updatePassword(await jsonBody(req));
});
