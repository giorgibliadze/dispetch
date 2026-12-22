import { api, jsonBody } from "@/server/platform/routes";
import { ownProfile, editOwnProfile } from "@/server/platform/drivers";
export const GET = api(() => ownProfile());
export const PATCH = api(async (req) => editOwnProfile(await jsonBody(req)));
