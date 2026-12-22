import { api, jsonBody } from "@/server/platform/routes";
import {
  manageCategories,
  createCategory,
} from "@/server/public-platform/catalog";
export const GET = api(() => manageCategories());
export const POST = api(async (req) => createCategory(await jsonBody(req)));
