import { api, throttle } from "@/server/platform/routes";
import { uploadDriverPhoto } from "@/server/public-platform/media";
export const POST = api(async (req) => {
  await throttle(req, "driver-photo", 12);
  return uploadDriverPhoto(req);
});
