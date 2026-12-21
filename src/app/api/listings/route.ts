import { NextRequest, NextResponse } from "next/server";
import { session } from "@/server/auth/session";
import { db } from "@/lib/db";
import { z } from "zod";
export async function GET(req: NextRequest) {
  if (!(await session()))
    return NextResponse.json({ error: "Session required" }, { status: 401 });
  const parsed = z
    .object({
      q: z.string().max(120).default(""),
      status: z
        .enum(["open", "assigned", "transit", "delivered", "cancelled"])
        .optional(),
      page: z.coerce.number().int().min(1).default(1),
      sort: z.enum(["new", "priceHigh", "priceLow"]).default("new"),
    })
    .safeParse(Object.fromEntries(req.nextUrl.searchParams));
  if (!parsed.success)
    return NextResponse.json({ error: "Invalid query" }, { status: 400 });
  const { q, status, page, sort } = parsed.data;
  const where = {
    status,
    OR: q
      ? [
          { car: { contains: q, mode: "insensitive" as const } },
          { vin: { contains: q, mode: "insensitive" as const } },
        ]
      : undefined,
  };
  try {
    const [items, total] = await db.$transaction([
      db.listing.findMany({
        where,
        orderBy:
          sort === "new"
            ? { id: "desc" }
            : { price: sort === "priceLow" ? "asc" : "desc" },
        take: 25,
        skip: (page - 1) * 25,
      }),
      db.listing.count({ where }),
    ]);
    return NextResponse.json({ items: items.map((l) => l.data), total, page });
  } catch {
    return NextResponse.json(
      { error: "Database unavailable" },
      { status: 503 },
    );
  }
}
