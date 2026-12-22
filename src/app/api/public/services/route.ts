import { api } from "@/server/platform/routes";
import { publicServices } from "@/server/business/catalog";
export const GET = api(() => publicServices());
