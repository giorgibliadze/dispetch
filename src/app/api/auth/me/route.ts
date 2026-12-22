import { api } from "@/server/platform/routes";
import { requireUser } from "@/server/platform/access";
export const GET = api(() => requireUser());
