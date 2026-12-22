import { z } from "zod";
import { db } from "../../src/lib/db";
import {
  email,
  phone,
  password,
  permissions,
} from "../../src/schemas/platform";
import {
  hashPassword,
  verifyPassword,
} from "../../src/server/platform/passwords";

export class ManagementSetupError extends Error {}
export const managementAccount = z
  .object({
    email,
    phone,
    password,
    firstName: z.string().trim().min(1).max(80),
    lastName: z.string().trim().min(1).max(80),
  })
  .strict();
export type ManagementAccountInput = z.infer<typeof managementAccount>;
export type ManagementCredentials = { email: string; password: string };
export type ManagementPair<T = ManagementAccountInput> = {
  owner: T;
  dispatcher: T;
};

export async function bootstrapManagement(input: ManagementPair) {
  const parsed = z
    .object({ owner: managementAccount, dispatcher: managementAccount })
    .safeParse(input);
  if (!parsed.success)
    throw new ManagementSetupError(
      "Invalid account fields. Supply valid emails, unique phone numbers, names up to 80 characters, and passwords of 12–128 characters.",
    );
  const { owner, dispatcher } = parsed.data;
  if (owner.email === dispatcher.email || owner.phone === dispatcher.phone)
    throw new ManagementSetupError(
      "OWNER and DISPATCHER must have distinct emails and phone numbers.",
    );
  const hashes = await Promise.all([
    hashPassword(owner.password),
    hashPassword(dispatcher.password),
  ]);
  return db.$transaction(
    async (tx) => {
      // Shares the lock with the existing owner:bootstrap command.
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(7721964)`;
      const result: {
        owner?: { id: string; created: boolean };
        dispatcher?: { id: string; created: boolean };
      } = {};
      for (const [index, key] of (["owner", "dispatcher"] as const).entries()) {
        const data = parsed.data[key],
          role = key === "owner" ? "OWNER" : "DISPATCHER";
        const existing = await tx.user.findMany({
          where: { role },
          select: {
            id: true,
            email: true,
            phone: true,
            passwordHash: true,
            isActive: true,
            permissions: true,
          },
        });
        if (existing.length) {
          const account = existing.find((row) => row.email === data.email);
          if (
            !account ||
            account.phone !== data.phone ||
            !account.isActive ||
            !(await verifyPassword(data.password, account.passwordHash))
          )
            throw new ManagementSetupError(
              `${role} already exists. Supply its current credentials and phone; bootstrap never replaces accounts or passwords.`,
            );
          if (
            role === "DISPATCHER" &&
            !permissions.every((permission) =>
              account.permissions.includes(permission),
            )
          )
            throw new ManagementSetupError(
              "The existing dispatcher has limited permissions. Review its permissions through the OWNER dashboard; bootstrap never grants additional permissions to existing users.",
            );
          result[key] = { id: account.id, created: false };
          continue;
        }
        const conflict = await tx.user.count({
          where: { OR: [{ email: data.email }, { phone: data.phone }] },
        });
        if (conflict)
          throw new ManagementSetupError(
            `${role} email or phone belongs to an existing account. Choose unused details; bootstrap never promotes or overwrites users.`,
          );
        const account = await tx.user.create({
          data: {
            email: data.email,
            phone: data.phone,
            firstName: data.firstName,
            lastName: data.lastName,
            passwordHash: hashes[index],
            role,
            isActive: true,
            permissions: role === "DISPATCHER" ? [...permissions] : [],
          },
          select: { id: true },
        });
        await tx.auditLog.create({
          data: {
            actorId: key === "owner" ? account.id : result.owner!.id,
            action:
              key === "owner" ? "OWNER_BOOTSTRAPPED" : "DISPATCHER_CREATED",
            resourceType: "User",
            resourceId: account.id,
            metadata: {
              source: "management:bootstrap",
              ...(key === "dispatcher"
                ? { permissions: [...permissions] }
                : {}),
            },
          },
        });
        result[key] = { id: account.id, created: true };
      }
      return { owner: result.owner!, dispatcher: result.dispatcher! };
    },
    { timeout: 15000 },
  );
}

export function managementOrigin(
  value = process.env.APP_URL || "http://localhost:3100",
) {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new ManagementSetupError("APP_URL must be a valid application URL.");
  }
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  if (
    url.username ||
    url.password ||
    (url.protocol !== "https:" && !(url.protocol === "http:" && local))
  )
    throw new ManagementSetupError(
      "Management verification requires HTTPS, except on loopback localhost.",
    );
  return url.origin;
}

export async function verifyManagement(
  input: ManagementPair<ManagementCredentials>,
  origin: string,
  log: (message: string) => void = console.log,
) {
  origin = managementOrigin(origin);
  for (const key of ["owner", "dispatcher"] as const) {
    const parsed = z.object({ email, password }).safeParse(input[key]);
    if (!parsed.success)
      throw new ManagementSetupError(
        "Provide the existing management email and password (12–128 characters).",
      );
    const role = key === "owner" ? "OWNER" : "DISPATCHER";
    const account = await db.user.findUnique({
      where: { email: parsed.data.email },
      select: { id: true, role: true, isActive: true },
    });
    if (!account || account.role !== role || !account.isActive)
      throw new ManagementSetupError(
        `${role} is missing or inactive in the configured database. Run management:bootstrap with the intended credentials.`,
      );
    let cookie = "";
    const get = async (path: string, expected = 200) => {
      const response = await fetch(origin + path, {
        headers: { Cookie: cookie },
        redirect: "manual",
        signal: AbortSignal.timeout(15000),
      });
      if (response.status !== expected)
        throw new ManagementSetupError(
          `${role}: ${path} returned HTTP ${response.status}; expected ${expected}. Check permissions and APP_URL/DATABASE_URL.`,
        );
      return response;
    };
    try {
      const response = await fetch(origin + "/api/auth/login", {
        method: "POST",
        headers: { Origin: origin, "Content-Type": "application/json" },
        body: JSON.stringify({ ...parsed.data, area: "management" }),
        redirect: "manual",
        signal: AbortSignal.timeout(15000),
      });
      const session = response.headers
        .getSetCookie()
        .find((value) => /^(?:__Host-gat-session|gat-session)=/.test(value));
      cookie = session?.split(";")[0] || "";
      if (
        response.status !== 200 ||
        !cookie ||
        !session?.toLowerCase().includes("httponly")
      )
        throw new ManagementSetupError(
          `${role} login failed (HTTP ${response.status}). Check the supplied credentials, server availability and rate limits.`,
        );
      if ((await response.json()).redirect !== "/management/dashboard")
        throw new ManagementSetupError(
          `${role}: unexpected login destination.`,
        );
      const current = await (await get("/api/auth/me")).json();
      if (current.id !== account.id || current.role !== role)
        throw new ManagementSetupError(
          "The application and command do not identify the same account. Check APP_URL and DATABASE_URL.",
        );
      for (const path of [
        "/api/management/dashboard",
        "/api/management/bookings",
        "/api/management/drivers",
        "/management/bookings",
        "/management/drivers",
      ])
        await get(path);
      const dashboard = await (await get("/management/dashboard")).text();
      if (role === "OWNER") {
        for (const section of [
          "finance",
          "analytics",
          "users",
          "audit",
          "vehicle-categories",
          "workspace",
        ])
          await get("/management/" + section);
        for (const endpoint of [
          "finance",
          "analytics",
          "employees",
          "audit",
          "vehicle-categories",
        ])
          await get("/api/management/" + endpoint);
        if (!dashboard.includes("platform-charts"))
          throw new ManagementSetupError("OWNER dashboard charts are missing.");
        log(
          "OWNER: login, operational routes, finances, analytics, charts and owner-only management verified.",
        );
      } else {
        for (const section of [
          "finance",
          "analytics",
          "users",
          "audit",
          "vehicle-categories",
          "workspace",
        ])
          await get("/management/" + section, 403);
        for (const endpoint of [
          "finance",
          "analytics",
          "employees",
          "audit",
          "vehicle-categories",
        ])
          await get("/api/management/" + endpoint, 403);
        if (
          dashboard.includes("platform-charts") ||
          /href="\/management\/(?:finance|analytics|users|vehicle-categories)"/.test(
            dashboard,
          )
        )
          throw new ManagementSetupError(
            "DISPATCHER dashboard exposes owner-only navigation or charts.",
          );
        const counters = await (await get("/api/management/dashboard")).json();
        if (
          !counters.bookings ||
          !counters.drivers ||
          Object.keys(counters).some(
            (key) => !["bookings", "drivers"].includes(key),
          )
        )
          throw new ManagementSetupError(
            "DISPATCHER dashboard operational permissions/data are incorrect.",
          );
        log(
          "DISPATCHER: login and operational access verified; finances, analytics, charts and owner-only routes blocked.",
        );
      }
    } finally {
      if (cookie) {
        const result = await fetch(origin + "/api/auth/logout", {
          method: "POST",
          headers: { Origin: origin, Cookie: cookie },
          redirect: "manual",
          signal: AbortSignal.timeout(15000),
        });
        if (result.status !== 200)
          throw new ManagementSetupError(
            "Verification session could not be closed. Use account settings to revoke it.",
          );
      }
    }
  }
  const home = await fetch(origin, {
    redirect: "manual",
    signal: AbortSignal.timeout(15000),
  });
  if (
    home.status !== 200 ||
    /href="\/management(?:\/|\")/.test(await home.text())
  )
    throw new ManagementSetupError(
      "Public navigation unexpectedly exposes management access.",
    );
  log(
    "Public navigation: management login remains hidden. Temporary verification sessions closed.",
  );
}
