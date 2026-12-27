import { notFound } from "next/navigation";
import { CustomerOrderDetails } from "@/components/account/customer-orders";
import { myOrder } from "@/server/account/orders";
import { requirePage } from "@/server/platform/access";
import { AppError } from "@/server/platform/errors";
import { AccountScreen } from "../../account-screen";
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requirePage(["CUSTOMER"], "/account/login");
  const { id } = await params;
  let row;
  try {
    row = await myOrder(id);
  } catch (error) {
    // Someone else's order and a missing one look the same.
    if (error instanceof AppError && error.status === 404) notFound();
    throw error;
  }
  return (
    <AccountScreen page="order">
      {(language) => <CustomerOrderDetails row={row} language={language} />}
    </AccountScreen>
  );
}
