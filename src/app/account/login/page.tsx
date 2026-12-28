import { AuthScreen } from "@/components/platform/auth-screen";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;
  return (
    <AuthScreen
      area="customer"
      mode="login"
      next={typeof next === "string" ? next : ""}
    />
  );
}
