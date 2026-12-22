import { parameter, jsonBody } from "@/server/platform/routes";
import { driverAccount } from "@/server/management/accounts";
export const PATCH = parameter(async (id, req) =>
  driverAccount(id, await jsonBody(req)),
);
