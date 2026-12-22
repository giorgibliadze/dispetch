import { api, query } from "@/server/platform/routes";
import { managementReport } from "@/server/management/reports";
export const GET = api((req) => managementReport(query(req)));
