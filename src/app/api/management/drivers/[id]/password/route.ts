import { parameter, jsonBody } from "@/server/platform/routes";
import { driverPassword } from "@/server/management/accounts";
export const POST = parameter(async (id, req) =>
  driverPassword(id, await jsonBody(req)),
);
