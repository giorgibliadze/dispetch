import { NextRequest, NextResponse } from "next/server";
import { session } from "@/server/auth/session";
import {
  mayChangeListing,
  mayChangeAncillary,
} from "@/server/auth/permissions";
import { workspaceSchema, listingSchema } from "@/schemas/workspace";
import { readWorkspace, saveWorkspace } from "@/server/services/workspace";
export const dynamic = "force-dynamic";
function enabled() {
  return process.env.DEMO_MODE === "true";
}
export async function GET() {
  if (!enabled())
    return NextResponse.json(
      { error: "Demo workspace disabled" },
      { status: 403 },
    );
  try {
    await session(true);
    const { __revision, ...data } = await readWorkspace();
    return NextResponse.json(data, {
      headers: { "X-Workspace-Version": String(__revision) },
    });
  } catch {
    return NextResponse.json(
      { error: "Database unavailable" },
      { status: 503 },
    );
  }
}
export async function PUT(req: NextRequest) {
  if (!enabled())
    return NextResponse.json(
      { error: "Demo workspace disabled" },
      { status: 403 },
    );
  if (req.headers.get("origin") !== req.nextUrl.origin)
    return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  const text = await req.text();
  if (text.length > 8_000_000)
    return NextResponse.json({ error: "Payload too large" }, { status: 413 });
  try {
    const s = await session();
    if (!s)
      return NextResponse.json({ error: "Session required" }, { status: 401 });
    const data = workspaceSchema.parse(JSON.parse(text));
    const current = await readWorkspace();
    if (!mayChangeAncillary(s, current, data))
      return NextResponse.json(
        { error: "Forbidden workspace change" },
        { status: 403 },
      );
    const previous = listingSchema.array().parse(current["autoload-demo-v1"]);
    const incoming = data["autoload-demo-v1"] || previous;
    for (const id of new Set([...previous, ...incoming].map((l) => l.id))) {
      const before = previous.find((l) => l.id === id),
        after = incoming.find((l) => l.id === id);
      if (
        JSON.stringify(before) !== JSON.stringify(after) &&
        !mayChangeListing(s, before, after)
      )
        return NextResponse.json(
          { error: "Forbidden listing change" },
          { status: 403 },
        );
    }
    const expected = Number(req.headers.get("x-workspace-version"));
    if (!req.headers.has("x-workspace-version") || !Number.isInteger(expected))
      return NextResponse.json({ error: "Version required" }, { status: 409 });
    const version = await saveWorkspace(data, expected);
    return NextResponse.json(
      { ok: true },
      { headers: { "X-Workspace-Version": String(version) } },
    );
  } catch (error) {
    console.error(
      "Workspace save failed",
      error instanceof Error ? error.message : "unknown",
    );
    return NextResponse.json(
      { error: "Unable to save workspace" },
      {
        status:
          error instanceof Error && error.message.startsWith("Conflict")
            ? 409
            : 400,
      },
    );
  }
}
