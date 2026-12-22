import { api, jsonBody } from "@/server/platform/routes";
import { updateAvailability } from "@/server/public-platform/profile";
export const PATCH = api(async (req) =>
  updateAvailability(await jsonBody(req)),
);
