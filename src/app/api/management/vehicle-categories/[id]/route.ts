import { jsonBody, parameter } from "@/server/platform/routes";
import { editCategory } from "@/server/public-platform/catalog";
export const PATCH = parameter(async (id, req) =>
  editCategory(id, await jsonBody(req)),
);
