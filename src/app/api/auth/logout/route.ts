import { api } from "@/server/platform/routes";
import { logout } from "@/server/platform/access";
export const POST = api(async () => {
  await logout();
  return { ok: true, redirect: "/" };
});
