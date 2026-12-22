import { api, query } from "@/server/platform/routes";
import { listDrivers } from "@/server/platform/drivers";
export const GET = api((req) => listDrivers(query(req)));
