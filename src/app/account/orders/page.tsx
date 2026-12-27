import { CustomerOrders } from "@/components/account/customer-orders";
import { AccountScreen } from "../account-screen";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const params = Object.fromEntries(
    Object.entries(await searchParams)
      .map(([k, v]) => [k, typeof v === "string" ? v.trim() : undefined])
      .filter(([, v]) => v),
  );
  return (
    <AccountScreen page="orders">
      {(language) => <CustomerOrders language={language} params={params} />}
    </AccountScreen>
  );
}
