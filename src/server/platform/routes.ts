import type { NextRequest } from "next/server";
import { api, jsonBody, limit, clientKey } from "./http";
export { api, jsonBody };
export function query(req: NextRequest) {
  return Object.fromEntries(
    [...req.nextUrl.searchParams].filter(([, v]) => v !== ""),
  );
}
export function parameter(
  handler: (id: string, req: NextRequest) => Promise<unknown>,
) {
  return async (
    req: NextRequest,
    context: { params: Promise<{ id: string }> },
  ) => api(async (request) => handler((await context.params).id, request))(req);
}
export async function throttle(req: NextRequest, kind: string, max = 12) {
  await limit(kind + ":" + clientKey(req), max, 15 * 60000);
}
