import { parameter, jsonBody } from "@/server/platform/routes";
import { setCustomerAccountStatus } from "@/server/management/customer-accounts";
export const POST = parameter(async (id, req) =>
  setCustomerAccountStatus(id, await jsonBody(req)),
);
