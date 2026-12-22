import { jsonBody, parameter } from "@/server/platform/routes";
import { hideDriverPhoto } from "@/server/public-platform/media";
import { z } from "zod";
export const PATCH = parameter(async (id, req) => {
  z.object({ confirmed: z.literal(true) })
    .strict()
    .parse(await jsonBody(req));
  return hideDriverPhoto(id);
});
