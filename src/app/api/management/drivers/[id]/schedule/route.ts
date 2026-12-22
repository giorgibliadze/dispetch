import { parameter, jsonBody } from "@/server/platform/routes";
import { getSchedule, saveSchedule } from "@/server/business/scheduling";
export const GET = parameter((id) => getSchedule(id));
export const PUT = parameter(async (id, req) =>
  saveSchedule(await jsonBody(req), id),
);
