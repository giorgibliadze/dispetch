import { parameter, throttle } from "@/server/platform/routes";
import { uploadCategoryImage } from "@/server/public-platform/media";
export const POST = parameter(async (id, req) => {
  await throttle(req, "category-image", 12);
  return uploadCategoryImage(id, req);
});
