import { api, query, throttle } from "@/server/platform/routes";
import { exportCustomerAccounts } from "@/server/management/customer-accounts";
export const GET = api(async (req) => {
  await throttle(req, "customer-account-export", 30);
  return exportCustomerAccounts(query(req));
});
