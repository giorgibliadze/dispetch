import type { Prisma } from "@prisma/client";
// Public queries never select User, legacy JSON, contact details, payments, or bookings.
export const categorySelect = {
  id: true,
  slug: true,
  nameKa: true,
  nameEn: true,
  nameRu: true,
  descriptionKa: true,
  descriptionEn: true,
  descriptionRu: true,
  vehicleTypesKa: true,
  vehicleTypesEn: true,
  vehicleTypesRu: true,
  builtinImage: true,
  imageId: true,
  iconImageId: true,
  iconColor: true,
  iconMonochrome: true,
  sortOrder: true,
} satisfies Prisma.VehicleCategorySelect;
export const publicDriverSelect = {
  id: true,
  publicDisplayName: true,
  publicDescription: true,
  vehicleDescription: true,
  serviceAreas: true,
  availability: true,
  categories: {
    where: { enabled: true, category: { isActive: true } },
    select: { category: { select: categorySelect } },
  },
  photos: {
    where: { hiddenAt: null },
    select: { id: true, imageId: true, kind: true },
    orderBy: { createdAt: "desc" },
  },
} satisfies Prisma.DriverProfileSelect;
export function publicDriverWhere(
  categoryId?: string,
): Prisma.DriverProfileWhereInput {
  return {
    approvalStatus: "APPROVED",
    publicListingAuthorized: true,
    publicConsent: true,
    publicReviewStatus: "PUBLISHED",
    publicReviewedAt: { not: null },
    user: { isActive: true, role: "DRIVER" },
    categories: {
      some: {
        enabled: true,
        category: { isActive: true },
        ...(categoryId ? { categoryId } : {}),
      },
    },
  };
}
