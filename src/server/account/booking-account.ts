import "server-only";
import { currentUser } from "../platform/access";
import type { BookingAccount } from "@/components/public/booking-wizard";

/** Contact details to pre-fill the booking form for a signed-in customer; null otherwise. */
export async function bookingAccount(): Promise<BookingAccount | null> {
  const user = await currentUser();
  return user?.role === "CUSTOMER"
    ? {
        firstName: user.firstName,
        lastName: user.lastName,
        phone: user.phone ?? "",
        email: user.email,
      }
    : null;
}
