import { parameter, jsonBody } from "@/server/platform/routes";
import { archiveDriver } from "@/server/business/accounts";
export const PATCH = parameter(async (id, req) =>
  archiveDriver(id, await jsonBody(req)),
);
