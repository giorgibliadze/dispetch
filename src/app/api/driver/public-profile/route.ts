import { api, jsonBody } from "@/server/platform/routes";
import {
  ownPublicProfile,
  savePublicProfile,
} from "@/server/public-platform/profile";
export const GET = api(() => ownPublicProfile());
export const PATCH = api(async (req) => savePublicProfile(await jsonBody(req)));
