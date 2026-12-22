import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect, forbidden } from "next/navigation";
import { createHash, randomBytes } from "node:crypto";
import type { OperationalPermission, UserRole } from "@prisma/client";
import { db } from "@/lib/db";
import { ensure } from "./errors";
export const SESSION_COOKIE =
  process.env.NODE_ENV === "production" ? "__Host-gat-session" : "gat-session";
export const digest = (value: string) =>
  createHash("sha256").update(value).digest("hex");
export const publicUserSelect = {
  id: true,
  firstName: true,
  lastName: true,
  email: true,
  phone: true,
  role: true,
  permissions: true,
  isActive: true,
  driverProfile: { select: { id: true, approvalStatus: true } },
} as const;
export const currentSession = cache(async () => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token || token.length > 128) return null;
  const session = await db.session.findUnique({
    where: { tokenHash: digest(token) },
    select: {
      id: true,
      expiresAt: true,
      revokedAt: true,
      user: { select: publicUserSelect },
    },
  });
  if (
    !session ||
    session.revokedAt ||
    session.expiresAt <= new Date() ||
    !session.user.isActive ||
    session.user.role === "GUEST"
  )
    return null;
  return session;
});
export async function currentUser() {
  return (await currentSession())?.user ?? null;
}
export type Actor = NonNullable<Awaited<ReturnType<typeof currentUser>>>;
export function hasPermission(
  user: Pick<Actor, "role" | "permissions">,
  permission: OperationalPermission,
) {
  return (
    user.role === "OWNER" ||
    (user.role === "DISPATCHER" &&
      permission !== "DRIVER_WRITE" &&
      user.permissions.includes(permission))
  );
}
export async function requireUser() {
  const user = await currentUser();
  ensure(user, 401, "UNAUTHENTICATED");
  return user;
}
export async function requireRoles(...roles: UserRole[]) {
  const user = await requireUser();
  ensure(roles.includes(user.role), 403, "FORBIDDEN");
  return user;
}
export async function requirePermission(permission: OperationalPermission) {
  const user = await requireRoles("OWNER", "DISPATCHER");
  ensure(hasPermission(user, permission), 403, "FORBIDDEN");
  return user;
}
export async function requireOwner() {
  return requireRoles("OWNER");
}
export async function requirePage(
  roles: UserRole[],
  login: string,
  permission?: OperationalPermission,
) {
  const user = await currentUser();
  if (!user) redirect(login);
  if (
    !roles.includes(user.role) ||
    (permission && !hasPermission(user, permission))
  )
    forbidden();
  return user;
}
export async function createSession(userId: string) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + 7 * 86400000);
  const record = await db.session.create({
    data: { tokenHash: digest(token), userId, expiresAt },
  });
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    expires: expiresAt,
  });
  return record.id;
}
export async function logout() {
  const session = await currentSession();
  if (session)
    await db.session.update({
      where: { id: session.id },
      data: { revokedAt: new Date() },
    });
  (await cookies()).delete(SESSION_COOKIE);
}
