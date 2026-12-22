import { jsonBody, parameter } from "@/server/platform/routes";
import { editEmployee } from "@/server/platform/employees";
export const PATCH = parameter(async (id, req) =>
  editEmployee(id, await jsonBody(req)),
);
