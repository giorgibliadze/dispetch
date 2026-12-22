import { jsonBody, parameter } from "@/server/platform/routes";
import { markPayment } from "@/server/platform/finance";
export const PATCH = parameter(async (id, req) =>
  markPayment(id, await jsonBody(req)),
);
