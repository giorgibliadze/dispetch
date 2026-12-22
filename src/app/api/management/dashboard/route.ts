import { api } from "@/server/platform/routes";
import { operationalDashboard } from "@/server/platform/dashboard";
export const GET = api(() => operationalDashboard());
