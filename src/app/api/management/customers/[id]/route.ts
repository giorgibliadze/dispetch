import { parameter, jsonBody } from "@/server/platform/routes";
import { customerDetails, editCustomer } from "@/server/business/customers";
export const GET = parameter((id) => customerDetails(id));
export const PATCH = parameter(async (id, req) =>
  editCustomer(id, await jsonBody(req)),
);
