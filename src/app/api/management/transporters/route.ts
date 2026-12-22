import { api, jsonBody } from "@/server/platform/routes";
import { configureTransporter } from "@/server/business/services";
export const POST = api(async (req) =>
  configureTransporter(await jsonBody(req)),
);
