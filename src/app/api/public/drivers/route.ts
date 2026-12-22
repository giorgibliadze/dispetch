import { api, query } from "@/server/platform/routes";
import { publicDrivers } from "@/server/public-platform/catalog";
export const GET = api((req) => publicDrivers(query(req)));
