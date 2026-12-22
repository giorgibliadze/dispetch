import { jsonBody, parameter } from "@/server/platform/routes";
import { driverDetails, editDriver } from "@/server/platform/drivers";
export const GET = parameter((id) => driverDetails(id));
export const PATCH = parameter(async (id, req) =>
  editDriver(id, await jsonBody(req)),
);
