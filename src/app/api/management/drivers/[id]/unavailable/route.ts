import { parameter, jsonBody } from "@/server/platform/routes";
import { saveUnavailable } from "@/server/business/scheduling";
export const POST = parameter(async (id, req) =>
  saveUnavailable(await jsonBody(req), id),
);
