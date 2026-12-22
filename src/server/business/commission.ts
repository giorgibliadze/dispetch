import { Prisma } from "@prisma/client";
export function commission(gross: Prisma.Decimal | string) {
  const grossAmount = new Prisma.Decimal(gross).toDecimalPlaces(
      2,
      Prisma.Decimal.ROUND_HALF_UP,
    ),
    commissionRate = new Prisma.Decimal("0.15"),
    companyCommission = grossAmount
      .mul(commissionRate)
      .toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP);
  return {
    grossAmount,
    commissionRate,
    companyCommission,
    driverPayout: grossAmount.sub(companyCommission),
  };
}
