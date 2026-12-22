import { z } from "zod";
import { parameter, jsonBody } from "@/server/platform/routes";
import { removeUnavailable } from "@/server/business/scheduling";
export const DELETE = parameter(async (id, req) => {
  z.object({ confirmed: z.literal(true) })
    .strict()
    .parse(await jsonBody(req));
  return removeUnavailable(id);
});
