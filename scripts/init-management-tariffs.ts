import { db } from "../src/lib/db";
import { Prisma } from "@prisma/client";
const entries = [
  ["hatchback", "ჰეჩბეკი", "Hatchback", "Хэтчбек", "100", "small"],
  ["sedan", "სედანი", "Sedan", "Седан", "120", "small"],
  ["crossover", "კროსოვერი", "Crossover", "Кроссовер", "140", "medium"],
  ["suv", "ჯიპი / SUV", "SUV", "Внедорожник", "160", "large"],
  ["pickup", "პიკაპი", "Pickup", "Пикап", "180", "large"],
  ["minibus", "მიკროავტობუსი", "Minibus", "Микроавтобус", "220", "oversized"],
  [
    "light-truck",
    "მსუბუქი სატვირთო",
    "Light Truck",
    "Лёгкий грузовик",
    "280",
    "oversized",
  ],
];
if (
  process.env.NODE_ENV === "production" &&
  !process.argv.includes("--allow-production")
)
  throw Error("Development initialization is disabled in production.");
try {
  const result = await db.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(7721966)`;
    const service = await tx.service.findUniqueOrThrow({
      where: { code: "TRANSPORT" },
      select: { id: true },
    });
    let categories = 0,
      prices = 0,
      preserved = 0;
    for (const [
      index,
      [slug, nameKa, nameEn, nameRu, amount, image],
    ] of entries.entries()) {
      let category = await tx.vehicleCategory.findFirst({
        where: {
          OR: [{ slug }, { nameEn: { equals: nameEn, mode: "insensitive" } }],
        },
        select: { id: true },
      });
      if (!category) {
        category = await tx.vehicleCategory.create({
          data: {
            slug,
            nameKa,
            nameEn,
            nameRu,
            descriptionKa: nameKa,
            descriptionEn: nameEn,
            descriptionRu: nameRu,
            vehicleTypesKa: nameKa,
            vehicleTypesEn: nameEn,
            vehicleTypesRu: nameRu,
            builtinImage: `/vehicles/${image}.svg`,
            sortOrder: 100 + index,
            isActive: true,
          },
          select: { id: true },
        });
        categories++;
      }
      if (
        await tx.servicePrice.count({
          where: {
            serviceId: service.id,
            categoryId: category.id,
            transporterTypeId: null,
            routeKey: "",
          },
        })
      ) {
        preserved++;
        continue;
      }
      await tx.servicePrice.create({
        data: {
          serviceId: service.id,
          categoryId: category.id,
          amount: new Prisma.Decimal(amount),
          currency: "GEL",
          isActive: true,
          isTemporary: true,
        },
      });
      prices++;
    }
    return {
      categoriesCreated: categories,
      temporaryPricesCreated: prices,
      existingPricesPreserved: preserved,
    };
  });
  console.log(JSON.stringify(result, null, 2));
} finally {
  await db.$disconnect();
}
