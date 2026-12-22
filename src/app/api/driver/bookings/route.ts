import { api, query } from "@/server/platform/routes";
import { ownBookings } from "@/server/platform/bookings";
export const GET = api((req) => ownBookings(query(req)));
