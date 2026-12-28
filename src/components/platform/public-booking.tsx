import type { BookingAccount } from "@/components/public/booking-wizard";
import type { Field } from "./api-form";
import { translator, type Locale } from "@/lib/platform-i18n";
import { referenceCopy } from "@/lib/reference-copy";
import { PublicBookingClient } from "./public-booking-client";

/** Server wrapper: translates the dialog chrome so the dictionaries stay off the client. */
export function PublicBooking({
  language,
  account = null,
}: {
  language: Locale;
  account?: BookingAccount | null;
  /** Kept for callers that still pass it; the booking wizard defines its own fields. */
  fields?: Field[];
}) {
  const t = translator(language),
    r = referenceCopy(language);
  return (
    <PublicBookingClient
      language={language}
      account={account}
      text={{
        open: r("ახალი განცხადება"),
        title: t("booking"),
        close: t("cancel"),
      }}
    />
  );
}
