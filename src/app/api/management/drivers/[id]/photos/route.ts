import { parameter, throttle } from "@/server/platform/routes";
import { uploadDriverPhoto } from "@/server/public-platform/media";
export const POST = parameter(async (id, req) => {
  await throttle(req, "management-driver-photo", 12);
  return uploadDriverPhoto(req, id);
});
