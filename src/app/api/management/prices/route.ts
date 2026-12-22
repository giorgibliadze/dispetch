import { api, jsonBody, query } from "@/server/platform/routes";
import { pricingConfig, configurePrice } from "@/server/business/pricing";
export const GET = api((req) => pricingConfig(query(req)));
export const POST = api(async (req) => configurePrice(await jsonBody(req)));
