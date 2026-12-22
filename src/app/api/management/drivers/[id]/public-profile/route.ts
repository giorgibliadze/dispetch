import { jsonBody, parameter } from "@/server/platform/routes";
import {
  managementPublicProfile,
  reviewPublicProfile,
} from "@/server/public-platform/profile";
export const GET = parameter((id) => managementPublicProfile(id));
export const PATCH = parameter(async (id, req) =>
  reviewPublicProfile(id, await jsonBody(req)),
);
