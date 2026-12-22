import { parameter, jsonBody } from "@/server/platform/routes";
import { configureService } from "@/server/business/services";
export const PATCH = parameter(async (id, req) =>
  configureService(id, await jsonBody(req)),
);
