import { api, jsonBody, throttle } from "@/server/platform/routes";
import { recoverPassword } from "@/server/platform/auth";
export const POST = api(async (req) => {
  await throttle(req, "reset-password");
  return recoverPassword(await jsonBody(req));
});
