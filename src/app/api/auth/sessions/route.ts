import { api } from "@/server/platform/routes";
import { getOwnSessions, revokeOtherSessions } from "@/server/platform/auth";
export const GET = api(() => getOwnSessions());
export const POST = api(() => revokeOtherSessions());
