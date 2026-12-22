import { parameter, jsonBody } from "@/server/platform/routes";
import { setBookingPrice } from "@/server/business/pricing";
export const PATCH = parameter(async (id, req) =>
  setBookingPrice(id, await jsonBody(req)),
);
