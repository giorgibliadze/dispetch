import { api, query } from "@/server/platform/routes";
import { listCustomerAccounts } from "@/server/management/customer-accounts";
export const GET = api((req) => listCustomerAccounts(query(req)));
