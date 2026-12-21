import { cookies } from "next/headers";
import { randomUUID } from "node:crypto";
import { db } from "@/lib/db";
// Keep the existing session table and cookies; roles are read from PostgreSQL, never selected in the browser.
export async function session(create = false) {
  const jar = await cookies();
  const id = jar.get("dispech-session")?.value;
  if (id) {
    const existing = await db.demoSession.findUnique({ where: { id } });
    if (existing && existing.expiresAt > new Date()) return existing;
  }
  if (!create) return null;
  const record = await db.demoSession.create({
    data: { id: randomUUID(), expiresAt: new Date(Date.now() + 86400000) },
  });
  jar.set("dispech-session", record.id, {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 86400,
  });
  return record;
}
