import { api } from "@/server/platform/routes";
import { auditTrail } from "@/server/platform/employees";
export const GET = api(() => auditTrail());
