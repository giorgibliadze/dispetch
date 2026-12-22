import { cookies } from "next/headers";
import type { Locale } from "@/lib/platform-i18n";
export async function locale(): Promise<Locale> {
  const value = (await cookies()).get("gat-locale")?.value;
  return value === "en" || value === "ru" ? value : "ka";
}
