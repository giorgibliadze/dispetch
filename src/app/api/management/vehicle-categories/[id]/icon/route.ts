import { parameter, throttle } from "@/server/platform/routes";
import {
  removeCategoryIcon,
  uploadCategoryIcon,
} from "@/server/public-platform/media";
export const POST = parameter(async (id, req) => {
  await throttle(req, "category-icon", 20);
  return uploadCategoryIcon(id, req);
});
export const DELETE = parameter(async (id) => removeCategoryIcon(id));
