import { parameter } from "@/server/platform/routes";
import { myOrder } from "@/server/account/orders";
// Read-only by design: customers can never edit, cancel, reprice or reassign an order.
export const GET = parameter((id) => myOrder(id));
