import { parameter, jsonBody } from "@/server/platform/routes";
import { bookingTime } from "@/server/business/scheduling";
export const PATCH = parameter(async (id, req) =>
  bookingTime(id, await jsonBody(req)),
);
