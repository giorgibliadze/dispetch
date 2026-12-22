import { api, query } from "@/server/platform/routes";
import { contactMessages } from "@/server/public-platform/contact";
export const GET = api((req) => contactMessages(query(req)));
