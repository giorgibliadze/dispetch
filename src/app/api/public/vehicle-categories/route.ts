import { api } from "@/server/platform/routes";
import { publicCategories } from "@/server/public-platform/catalog";
export const GET = api(() => publicCategories());
