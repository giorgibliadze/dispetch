import { Prisma } from "@prisma/client";
export function financeTotals(
  rows: {
    amount: Prisma.Decimal | string;
    type: string;
    paymentStatus: string;
  }[],
) {
  let revenue = new Prisma.Decimal(0),
    expenses = new Prisma.Decimal(0),
    outstandingRevenue = new Prisma.Decimal(0),
    outstandingExpenses = new Prisma.Decimal(0);
  for (const row of rows) {
    const amount = new Prisma.Decimal(row.amount);
    if (row.paymentStatus === "PAID") {
      if (row.type === "REVENUE") revenue = revenue.add(amount);
      else expenses = expenses.add(amount);
    } else if (row.type === "REVENUE")
      outstandingRevenue = outstandingRevenue.add(amount);
    else outstandingExpenses = outstandingExpenses.add(amount);
  }
  return {
    revenue: revenue.toFixed(2),
    expenses: expenses.toFixed(2),
    profit: revenue.sub(expenses).toFixed(2),
    outstandingRevenue: outstandingRevenue.toFixed(2),
    outstandingExpenses: outstandingExpenses.toFixed(2),
  };
}
