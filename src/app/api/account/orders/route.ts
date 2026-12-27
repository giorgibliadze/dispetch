import { api, query } from "@/server/platform/routes";
import { myOrders } from "@/server/account/orders";
// Read-only by design: no POST/PATCH/PUT/DELETE handlers exist, so writes answer 405.
export const GET = api((req) => myOrders(query(req)));
