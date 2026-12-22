import { revalidatePath } from "next/cache";

export function revalidateMutation(path: string) {
  const bookings =
    /^\/api\/(?:public\/(?:bookings|booking-requests|business-bookings)|management\/bookings)(?:\/|$)/.test(
      path,
    );
  const drivers =
    /^\/api\/(?:auth\/register|driver\/(?:profile|public-profile|availability|schedule|unavailable|photos)|management\/drivers)(?:\/|$)/.test(
      path,
    );
  const categories = path.startsWith("/api/management/vehicle-categories");
  const management = path.startsWith("/api/management/");
  const documents = path.startsWith("/api/private-documents");
  if (
    bookings ||
    drivers ||
    categories ||
    management ||
    documents ||
    path === "/api/public/contact"
  )
    revalidatePath("/management/[...path]", "page");
  if (bookings || drivers || categories || documents)
    revalidatePath("/driver/[...path]", "page");
  if (drivers || categories || management) {
    revalidatePath("/drivers");
    revalidatePath("/drivers/[id]", "page");
    revalidatePath("/booking");
  }
}
