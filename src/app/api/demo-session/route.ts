import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { session } from "@/server/auth/session";
import { db } from "@/lib/db";
export async function POST(req: NextRequest) {
  if (process.env.DEMO_MODE !== "true")
    return NextResponse.json({ error: "Disabled" }, { status: 403 });
  if (req.headers.get("origin") !== req.nextUrl.origin)
    return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  try {
    const input = z
      .object({
        role: z.enum(["customer", "driver", "admin", "terminal"]),
        driver: z.enum(["მძღოლი 01 (დემო)", "მძღოლი 02 (დემო)"]).optional(),
      })
      .parse(await req.json());
    const s = await session(true);
    await db.demoSession.update({ where: { id: s!.id }, data: input });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Invalid session" }, { status: 400 });
  }
}
