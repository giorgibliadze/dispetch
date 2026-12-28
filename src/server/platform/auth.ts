import { locale } from "./locale";
import { safeNext } from "@/lib/auth-redirect";
import { translator } from "@/lib/platform-i18n";
import { randomBytes } from "node:crypto";
import nodemailer from "nodemailer";
import { db } from "@/lib/db";
import * as schemas from "@/schemas/platform";
import { ensure } from "./errors";
import {
  createSession,
  currentSession,
  digest,
  logout,
  requireUser,
} from "./access";
import { dummyPasswordHash, hashPassword, verifyPassword } from "./passwords";
export async function register(input: unknown) {
  const data = schemas.registration.parse(input);
  const hash = await hashPassword(data.password);
  const user = await db.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        firstName: data.firstName,
        lastName: data.lastName,
        email: data.email,
        phone: data.phone,
        passwordHash: hash,
        role: "DRIVER",
        termsAcceptedAt: new Date(),
        driverProfile: {
          create: {
            vehicleDescription: data.vehicleDescription,
            licensePlate: data.licensePlate,
            capacity: data.capacity,
          },
        },
      },
      select: { id: true },
    });
    await tx.auditLog.create({
      data: {
        actorId: user.id,
        action: "DRIVER_REGISTERED",
        resourceType: "User",
        resourceId: user.id,
      },
    });
    return user;
  });
  await createSession(user.id);
  return { ok: true, redirect: "/driver/dashboard" };
}
/** Where each sign-in area lives; customers use the /account pages. */
const areaHome = {
  driver: { base: "/driver", home: "/driver/dashboard" },
  management: { base: "/management", home: "/management/dashboard" },
  customer: { base: "/account", home: "/account/orders" },
} as const;
function areaAllows(area: keyof typeof areaHome, role: string) {
  return area === "driver"
    ? role === "DRIVER"
    : area === "customer"
      ? role === "CUSTOMER"
      : ["OWNER", "DISPATCHER"].includes(role);
}
export async function registerCustomer(input: unknown) {
  const data = schemas.customerRegistration.parse(input);
  const hash = await hashPassword(data.password);
  const user = await db.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        firstName: data.firstName,
        lastName: data.lastName,
        email: data.email,
        phone: data.phone,
        passwordHash: hash,
        // Fixed here: registration input can never choose a role or permissions.
        role: "CUSTOMER",
        permissions: [],
        termsAcceptedAt: new Date(),
        lastLoginAt: new Date(),
      },
      select: { id: true },
    });
    await tx.auditLog.create({
      data: {
        actorId: user.id,
        action: "CUSTOMER_REGISTERED",
        resourceType: "User",
        resourceId: user.id,
      },
    });
    return user;
  });
  await logout();
  await createSession(user.id);
  return { ok: true, redirect: areaHome.customer.home };
}
export async function authenticate(input: unknown) {
  const data = schemas.login.parse(input);
  const user = await db.user.findUnique({
    where: { email: data.email },
    select: { id: true, passwordHash: true, role: true, isActive: true },
  });
  const correct = await verifyPassword(
    data.password,
    user?.passwordHash || (await dummyPasswordHash()),
  );
  ensure(user && correct && user.isActive, 401, "INVALID_CREDENTIALS");
  ensure(areaAllows(data.area, user.role), 403, "FORBIDDEN");
  await logout();
  await createSession(user.id);
  if (user.role === "CUSTOMER")
    await db.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });
  return {
    ok: true,
    redirect: safeNext(data.area, data.next) ?? areaHome[data.area].home,
  };
}
export async function requestRecovery(input: unknown) {
  const t = translator(await locale());
  const data = schemas.forgot.parse(input);
  const user = await db.user.findUnique({
    where: { email: data.email },
    select: { id: true, isActive: true, role: true },
  });
  if (user?.isActive && areaAllows(data.area, user.role)) {
    const token = randomBytes(32).toString("base64url");
    const url = new URL(
      `${areaHome[data.area].base}/reset-password`,
      process.env.APP_URL || "http://localhost:3100",
    );
    url.searchParams.set("token", token);
    const message = await db.$transaction(async (tx) => {
      await tx.passwordReset.create({
        data: {
          userId: user.id,
          tokenHash: digest(token),
          expiresAt: new Date(Date.now() + 30 * 60000),
        },
      });
      return tx.emailOutbox.create({
        data: {
          recipient: data.email,
          subject: t("mailSubject"),
          text: `${t("mailInstructions")} ${url.toString()}\n${t("mailIgnore")}`,
        },
      });
    });
    if (process.env.SMTP_URL) {
      try {
        await nodemailer.createTransport(process.env.SMTP_URL).sendMail({
          from: process.env.MAIL_FROM || "no-reply@gatdispech.ge",
          to: message.recipient,
          subject: message.subject,
          text: message.text,
        });
        await db.emailOutbox.update({
          where: { id: message.id },
          data: { sentAt: new Date() },
        });
      } catch {
        console.error("Recovery email remains queued");
      }
    }
  }
  return { ok: true, message: "RECOVERY_QUEUED" };
}
export async function recoverPassword(input: unknown) {
  const data = schemas.resetPassword.parse(input);
  const hash = await hashPassword(data.password);
  await db.$transaction(async (tx) => {
    const token = await tx.passwordReset.findUnique({
      where: { tokenHash: digest(data.token) },
      select: {
        id: true,
        userId: true,
        expiresAt: true,
        usedAt: true,
        user: { select: { isActive: true } },
      },
    });
    ensure(
      token &&
        !token.usedAt &&
        token.expiresAt > new Date() &&
        token.user.isActive,
      400,
      "INVALID_TOKEN",
    );
    const consumed = await tx.passwordReset.updateMany({
      where: { id: token.id, usedAt: null, expiresAt: { gt: new Date() } },
      data: { usedAt: new Date() },
    });
    ensure(consumed.count === 1, 400, "INVALID_TOKEN");
    await tx.user.update({
      where: { id: token.userId },
      data: { passwordHash: hash },
    });
    await tx.session.updateMany({
      where: { userId: token.userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    await tx.passwordReset.updateMany({
      where: { userId: token.userId, usedAt: null },
      data: { usedAt: new Date() },
    });
    await tx.auditLog.create({
      data: {
        actorId: token.userId,
        action: "PASSWORD_RECOVERED",
        resourceType: "User",
        resourceId: token.userId,
      },
    });
  });
  return { ok: true, message: "PASSWORD_UPDATED" };
}
export async function updatePassword(input: unknown) {
  const actor = await requireUser(),
    data = schemas.changePassword.parse(input);
  const account = await db.user.findUnique({
    where: { id: actor.id },
    select: { passwordHash: true },
  });
  ensure(
    account &&
      (await verifyPassword(data.currentPassword, account.passwordHash)),
    400,
    "INVALID_CREDENTIALS",
  );
  const hash = await hashPassword(data.password);
  await db.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: actor.id },
      data: { passwordHash: hash },
    });
    await tx.session.updateMany({
      where: { userId: actor.id, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    await tx.auditLog.create({
      data: {
        actorId: actor.id,
        action: "PASSWORD_CHANGED",
        resourceType: "User",
        resourceId: actor.id,
      },
    });
  });
  await createSession(actor.id);
  return { ok: true, message: "PASSWORD_UPDATED" };
}
export async function revokeOtherSessions() {
  const actor = await requireUser(),
    session = await currentSession();
  ensure(session, 401, "UNAUTHENTICATED");
  await db.session.updateMany({
    where: { userId: actor.id, id: { not: session.id }, revokedAt: null },
    data: { revokedAt: new Date() },
  });
  return { ok: true };
}
export async function getOwnSessions() {
  const actor = await requireUser(),
    session = await currentSession();
  const rows = await db.session.findMany({
    where: { userId: actor.id, revokedAt: null, expiresAt: { gt: new Date() } },
    select: { id: true, createdAt: true, expiresAt: true },
    orderBy: { createdAt: "desc" },
  });
  return rows.map((row) => ({ ...row, current: row.id === session?.id }));
}
