import { jsonBody, parameter } from "@/server/platform/routes";
import { updateContact } from "@/server/public-platform/contact";
export const PATCH = parameter(async (id, req) =>
  updateContact(id, await jsonBody(req)),
);
