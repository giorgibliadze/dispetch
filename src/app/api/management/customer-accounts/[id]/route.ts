import { parameter, jsonBody } from "@/server/platform/routes";
import {
  customerAccountDetails,
  deleteCustomerAccount,
  editCustomerAccount,
} from "@/server/management/customer-accounts";
export const GET = parameter((id) => customerAccountDetails(id));
export const PATCH = parameter(async (id, req) =>
  editCustomerAccount(id, await jsonBody(req)),
);
export const DELETE = parameter(async (id, req) =>
  deleteCustomerAccount(id, await jsonBody(req)),
);
