import { parameter, jsonBody } from "@/server/platform/routes";
import { deletePrice } from "@/server/business/pricing";
export const DELETE = parameter(async (id, req) =>
  deletePrice(id, await jsonBody(req)),
);
