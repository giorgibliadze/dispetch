import { api, jsonBody, query } from "@/server/platform/routes";
import { createLocation, locationTable } from "@/server/business/locations";
export const GET = api((req) => locationTable(query(req)));
export const POST = api(async (req) => createLocation(await jsonBody(req)));
