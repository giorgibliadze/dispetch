import { api, jsonBody } from "@/server/platform/routes";
import { listEmployees, createEmployee } from "@/server/platform/employees";
export const GET = api(() => listEmployees());
export const POST = api(async (req) => createEmployee(await jsonBody(req)));
