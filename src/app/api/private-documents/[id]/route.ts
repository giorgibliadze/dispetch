import { parameter, jsonBody } from "@/server/platform/routes";
import { deliverDocument, reviewDocument } from "@/server/business/documents";
export const GET = parameter((id) => deliverDocument(id));
export const PATCH = parameter(async (id, req) =>
  reviewDocument(id, await jsonBody(req)),
);
