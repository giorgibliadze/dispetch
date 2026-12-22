import { api, query } from "@/server/platform/routes";
import { accountAvailability } from "@/server/management/accounts";
export const GET = api((req) => accountAvailability(query(req)));
