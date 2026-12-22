import { jsonBody, parameter } from "@/server/platform/routes";
import { editCategory, deleteCategory } from "@/server/public-platform/catalog";
export const PATCH = parameter(async (id, req) =>
  editCategory(id, await jsonBody(req)),
);

export const DELETE = parameter(async (id, req) =>
  deleteCategory(id, await jsonBody(req)),
);
