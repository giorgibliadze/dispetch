import { notFound } from "next/navigation";
import { AppError } from "@/server/platform/errors";
import { DriverScreen } from "@/components/platform/driver-screen";
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ path: string[] }>;
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  try {
    return await DriverScreen((await params).path, await searchParams);
  } catch (error) {
    if (error instanceof AppError && error.status === 404) notFound();
    throw error;
  }
}
