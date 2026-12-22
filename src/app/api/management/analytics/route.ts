import { api, query } from "@/server/platform/routes";
import { analyticsData } from "@/server/platform/finance";
export const GET = api((req) => analyticsData(query(req)));
