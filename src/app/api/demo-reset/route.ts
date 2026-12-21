import { NextRequest, NextResponse } from "next/server";
import { session } from "@/server/auth/session";
import { saveWorkspace } from "@/server/services/workspace";
import loads from "../../../../prisma/seed-data.json";
import drivers from "../../../../prisma/driver-seed.json";
import suite from "../../../../prisma/suite-seed.json";
export async function POST(req: NextRequest) {
  if (
    process.env.DEMO_MODE !== "true" ||
    req.headers.get("origin") !== req.nextUrl.origin ||
    !(await session())
  )
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  try {
    await saveWorkspace({
      "autoload-demo-v1": loads,
      "autoload-drivers-v3": drivers,
      "autoload-suite-v4": suite,
      "autoload-docs-v2": { identities: {}, docs: [], requests: [] },
    });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Reset failed" }, { status: 503 });
  }
}
