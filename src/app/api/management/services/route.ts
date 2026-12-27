import { api, jsonBody } from "@/server/platform/routes";
import { createService, serviceConfig } from "@/server/business/services";
export const GET = api(() => serviceConfig());
export const POST = api(async (req) => createService(await jsonBody(req)));
