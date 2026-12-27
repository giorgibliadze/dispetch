import { parameter, jsonBody } from "@/server/platform/routes";
import { editLocation } from "@/server/business/locations";
export const PATCH = parameter(async (id, req) =>
  editLocation(id, await jsonBody(req)),
);
