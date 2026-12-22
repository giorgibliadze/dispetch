import { parameter, jsonBody } from "@/server/platform/routes";
import { dispatcherIdentity } from "@/server/business/dispatchers";
export const PATCH = parameter(async (id, req) =>
  dispatcherIdentity(id, await jsonBody(req)),
);
