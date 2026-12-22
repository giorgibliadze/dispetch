import { api, jsonBody } from "@/server/platform/routes";
import { saveUnavailable } from "@/server/business/scheduling";
export const POST = api(async (req) => saveUnavailable(await jsonBody(req)));
