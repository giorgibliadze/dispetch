import { api, jsonBody } from "@/server/platform/routes";
import {
  businessSettings,
  saveBusinessSettings,
} from "@/server/business/settings";
export const GET = api(() => businessSettings());
export const PATCH = api(async (req) =>
  saveBusinessSettings(await jsonBody(req)),
);
