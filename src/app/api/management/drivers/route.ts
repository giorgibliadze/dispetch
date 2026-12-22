import { createManagedAccount } from "@/server/business/accounts";
import { api, query } from "@/server/platform/routes";
import { listDrivers } from "@/server/platform/drivers";
export const GET = api((req) => listDrivers(query(req)));

export const POST = api((req) => createManagedAccount(req, "DRIVER"));
