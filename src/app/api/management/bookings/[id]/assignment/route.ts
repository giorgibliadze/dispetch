import { jsonBody, parameter } from "@/server/platform/routes";
import { assignDriver } from "@/server/platform/bookings";
export const POST = parameter(async (id, req) =>
  assignDriver(id, await jsonBody(req)),
);
