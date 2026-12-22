import { api, jsonBody, throttle } from "@/server/platform/routes";
import { submitContact } from "@/server/public-platform/contact";
export const POST = api(async (req) => {
  await throttle(req, "contact", 6);
  return submitContact(await jsonBody(req));
});
