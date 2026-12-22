import { jsonBody, parameter } from "@/server/platform/routes";
import { approveDriver } from "@/server/platform/drivers";
export const POST = parameter(async (id, req) =>
  approveDriver(id, await jsonBody(req)),
);
