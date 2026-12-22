import { revalidatePath } from "next/cache";

export function revalidateMutation(path: string) {
  const bookings =
    /^\/api\/(?:public\/(?:bookings|booking-requests)|management\/bookings)(?:\/|$)/.test(
      path,
    );
  const drivers =
    /^\/api\/(?:auth\/register|driver\/(?:profile|public-profile|availability|photos)|management\/drivers)(?:\/|$)/.test(
      path,
    );
  const categories = path.startsWith("/api/management/vehicle-categories");
  const management = path.startsWith("/api/management/");
  if (
    bookings ||
    drivers ||
    categories ||
    management ||
    path === "/api/public/contact"
  )
    revalidatePath("/management/[...path]", "page");
  if (bookings || drivers || categories)
    revalidatePath("/driver/[...path]", "page");
  if (drivers || categories) {
    revalidatePath("/drivers");
    revalidatePath("/drivers/[id]", "page");
    revalidatePath("/booking");
  }
}
