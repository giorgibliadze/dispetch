import { parameter, jsonBody } from "@/server/platform/routes";
import { dispatcherPassword } from "@/server/business/dispatchers";
export const POST = parameter(async (id, req) =>
  dispatcherPassword(id, await jsonBody(req)),
);
