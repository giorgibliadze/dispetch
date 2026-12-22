import { api, query } from "@/server/platform/routes";
import { listDocuments, uploadDocument } from "@/server/business/documents";
export const GET = api((req) => listDocuments(query(req)));
export const POST = api(uploadDocument);
