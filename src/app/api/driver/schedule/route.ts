import { api, jsonBody } from "@/server/platform/routes";
import { getSchedule, saveSchedule } from "@/server/business/scheduling";
export const GET = api(() => getSchedule());
export const PUT = api(async (req) => saveSchedule(await jsonBody(req)));
