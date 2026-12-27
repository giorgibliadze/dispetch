import { AuthScreen } from "@/components/platform/auth-screen";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  return (
    <AuthScreen
      area="customer"
      mode="reset"
      token={(await searchParams).token}
    />
  );
}
