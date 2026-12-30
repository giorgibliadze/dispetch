import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { ZodError } from "zod";
import { AppError, ensure } from "./errors";
import { db } from "@/lib/db";
import { digest } from "./access";
import { revalidateMutation } from "./revalidation";
import { allowedOrigins } from "./app-url";
export async function jsonBody(req: NextRequest) {
  const reader = req.body?.getReader();
  ensure(reader, 400, "VALIDATION_FAILED");
  let size = 0,
    text = "";
  const decoder = new TextDecoder();
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > 32768) {
      await reader.cancel();
      throw new AppError(413, "PAYLOAD_TOO_LARGE");
    }
    text += decoder.decode(value, { stream: true });
  }
  text += decoder.decode();
  try {
    return JSON.parse(text) as unknown;
  } catch {
    throw new AppError(400, "VALIDATION_FAILED");
  }
}
export function assertOrigin(req: NextRequest) {
  const origin = req.headers.get("origin");
  ensure(!!origin && allowedOrigins().has(origin), 403, "INVALID_ORIGIN");
}
export function clientKey(req: NextRequest) {
  return process.env.TRUST_PROXY === "true"
    ? req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown"
    : "untrusted-proxy";
}
export async function limit(key: string, max: number, windowMs: number) {
  const now = new Date(),
    reset = new Date(Date.now() + windowMs),
    hashed = digest(key);
  const rows = await db.$queryRaw<
    { count: number }[]
  >`INSERT INTO "RateLimitBucket" ("key","count","resetAt") VALUES (${hashed},1,${reset}) ON CONFLICT ("key") DO UPDATE SET "count"=CASE WHEN "RateLimitBucket"."resetAt"<=${now} THEN 1 ELSE "RateLimitBucket"."count"+1 END,"resetAt"=CASE WHEN "RateLimitBucket"."resetAt"<=${now} THEN ${reset} ELSE "RateLimitBucket"."resetAt" END RETURNING "count"`;
  ensure(rows[0].count <= max, 429, "RATE_LIMITED");
}
export function api(handler: (req: NextRequest) => Promise<unknown>) {
  return async (req: NextRequest) => {
    try {
      if (!["GET", "HEAD"].includes(req.method)) assertOrigin(req);
      const data = await handler(req);
      if (
        !["GET", "HEAD"].includes(req.method) &&
        !(data instanceof Response && !data.ok)
      ) {
        // The handler has committed before invalidation. A cache failure must never
        // turn a committed write into an apparent database failure and invite retries.
        try {
          revalidateMutation(req.nextUrl.pathname);
        } catch {
          console.error("Platform cache invalidation failed", {
            method: req.method,
            path: req.nextUrl.pathname,
          });
        }
      }
      if (data instanceof Response) return data;
      return NextResponse.json(data, {
        headers: {
          "Cache-Control": "private, no-store",
          "X-Content-Type-Options": "nosniff",
        },
      });
    } catch (error) {
      let status = 500,
        code = "SERVER_ERROR";
      if (error instanceof AppError) {
        status = error.status;
        code = error.code;
      } else if (error instanceof ZodError) {
        status = 400;
        code = "VALIDATION_FAILED";
      } else if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === "P2002") {
          status = 409;
          code = "ACCOUNT_EXISTS";
        } else if (["P2025", "P2003"].includes(error.code)) {
          status = 404;
          code = "NOT_FOUND";
        } else if (error.code === "P2034") {
          status = 409;
          code = "CONFLICT";
        }
      }
      if (status === 500)
        console.error("Platform operation failed", {
          method: req.method,
          path: req.nextUrl.pathname,
          type: error instanceof Error ? error.name : "unknown",
          code:
            error instanceof Prisma.PrismaClientKnownRequestError
              ? error.code
              : undefined,
        });
      return NextResponse.json(
        { error: code },
        {
          status,
          headers: {
            "Cache-Control": "no-store",
            ...(status === 429 ? { "Retry-After": "60" } : {}),
          },
        },
      );
    }
  };
}
