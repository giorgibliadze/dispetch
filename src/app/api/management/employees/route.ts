import { createManagedAccount } from "@/server/business/accounts";
import { api } from "@/server/platform/routes";
import { listEmployees } from "@/server/platform/employees";
export const GET = api(() => listEmployees());
export const POST = api((req) => createManagedAccount(req, "DISPATCHER"));
