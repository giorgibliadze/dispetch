import { api, query } from "@/server/platform/routes";
import { earnedFinance } from "@/server/business/finance";
export const GET = api((req) => earnedFinance(query(req)));
