import type { Prisma } from "@prisma/client";
import type {
  categorySelect,
  publicDriverSelect,
} from "@/server/public-platform/projections";
import type { Locale } from "./platform-i18n";
export type PublicCategory = Prisma.VehicleCategoryGetPayload<{
  select: typeof categorySelect;
}>;
export type PublicDriver = Prisma.DriverProfileGetPayload<{
  select: typeof publicDriverSelect;
}>;
export function categoryText(
  category: Pick<PublicCategory, "nameKa" | "nameEn" | "nameRu"> &
    Partial<PublicCategory>,
  field: "name" | "description" | "vehicleTypes",
  language: Locale,
) {
  const suffix = language === "ka" ? "Ka" : language === "ru" ? "Ru" : "En";
  return category[`${field}${suffix}`] || "";
}
export function categoryImage(
  category: Pick<PublicCategory, "imageId" | "builtinImage">,
) {
  return category.imageId
    ? `/api/media/${category.imageId}`
    : category.builtinImage || null;
}
