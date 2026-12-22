import { api, jsonBody, throttle } from "@/server/platform/routes";
import { limit } from "@/server/platform/http";
import { login } from "@/schemas/platform";
import { authenticate } from "@/server/platform/auth";
export const POST = api(async (req) => {
  await throttle(req, "login", 60);
  const data = login.parse(await jsonBody(req));
  await limit("login-account:" + data.email, 10, 15 * 60000);
  return authenticate(data);
});
