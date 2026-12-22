import { parameter } from "@/server/platform/routes";
import { ownBooking } from "@/server/platform/bookings";
export const GET = parameter((id) => ownBooking(id));
