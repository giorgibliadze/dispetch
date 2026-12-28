import { AuthScreen } from "@/components/platform/auth-screen";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ token?: string; next?: string }>;
}) {
  const { token, next } = await searchParams;
  return (
    <AuthScreen
      area="driver"
      mode="login"
      token={token}
      next={typeof next === "string" ? next : ""}
    />
  );
}
