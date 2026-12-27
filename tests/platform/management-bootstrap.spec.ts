import { test, expect } from "@playwright/test";
import { Pool } from "pg";
import { spawn, type ChildProcess } from "node:child_process";
import { once } from "node:events";
import { createServer } from "node:net";
import { randomBytes, randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { parse } from "dotenv";
import { hashPassword } from "../../src/server/platform/passwords";
test.use({ trace: "off", video: "off" }); // Never retain generated passwords in browser traces.

test("secure initial management bootstrap, safe reruns and real OWNER/DISPATCHER dashboard access", async ({
  browser,
}) => {
  test.setTimeout(180000);
  const explicit = process.env.PLATFORM_TEST_DATABASE_URL;
  const source = new URL(
    explicit ||
      process.env.DATABASE_URL ||
      parse(readFileSync(".env")).DATABASE_URL,
  );
  if (!explicit) {
    if (!["localhost", "127.0.0.1", "[::1]"].includes(source.hostname))
      throw new Error(
        "Configure PLATFORM_TEST_DATABASE_URL explicitly for a remote test server",
      );
    source.pathname = "/dispech_multirole_e2e";
  }
  if (source.pathname !== "/dispech_multirole_e2e")
    throw new Error(
      "Management bootstrap testing requires an isolated database",
    );
  const database = `dispech_mgmt_bootstrap_e2e_${Date.now()}`;
  if (!/^dispech_mgmt_bootstrap_e2e_\d+$/.test(database))
    throw new Error("Invalid test database name");
  const admin = new Pool({ connectionString: source.toString() });
  await admin.query(`CREATE DATABASE "${database}"`);
  await admin.end();
  source.pathname = "/" + database;
  const pool = new Pool({ connectionString: source.toString() });
  const ownerSecret = randomBytes(24).toString("base64url"),
    dispatcherSecret = randomBytes(24).toString("base64url");
  const env: NodeJS.ProcessEnv = {
    ...Object.fromEntries(
      Object.entries(process.env).filter(
        ([key]) => !key.includes("_BOOTSTRAP_"),
      ),
    ),
    NODE_ENV: process.env.NODE_ENV,
  };
  Object.assign(env, {
    DATABASE_URL: source.toString(),
    OWNER_BOOTSTRAP_EMAIL: `owner-${Date.now()}@test.invalid`,
    OWNER_BOOTSTRAP_PHONE: "+995555110901",
    OWNER_BOOTSTRAP_PASSWORD: ownerSecret,
    DISPATCHER_BOOTSTRAP_EMAIL: `dispatcher-${Date.now()}@test.invalid`,
    DISPATCHER_BOOTSTRAP_PHONE: "+995555110902",
    DISPATCHER_BOOTSTRAP_PASSWORD: dispatcherSecret,
  });
  let server: ChildProcess | undefined;
  const contexts = [];
  const run = (command: string, args: string[], variables = env) =>
    new Promise<{ code: number | null; output: string }>((resolve, reject) => {
      const child = spawn(command, args, {
        cwd: process.cwd(),
        env: variables,
        stdio: ["ignore", "pipe", "pipe"],
      });
      let output = "";
      child.stdout.on("data", (chunk) => (output += chunk.toString()));
      child.stderr.on("data", (chunk) => (output += chunk.toString()));
      child.on("error", reject);
      child.on("close", (code) => {
        if (output.includes(ownerSecret) || output.includes(dispatcherSecret)) {
          reject(
            new Error(
              "Command output included credential material (redacted).",
            ),
          );
          return;
        }
        resolve({ code, output });
      });
    });
  try {
    const migration = await run("node_modules/.bin/prisma", [
      "migrate",
      "deploy",
    ]);
    expect(migration.code, "Test database migrations failed").toBe(0);
    const socket = createServer();
    socket.listen(0, "127.0.0.1");
    await once(socket, "listening");
    const port = (socket.address() as { port: number }).port;
    await new Promise<void>((resolve) => socket.close(() => resolve()));
    const origin = `http://localhost:${port}`;
    env.APP_URL = origin;
    server = spawn(
      process.execPath,
      ["node_modules/next/dist/bin/next", "start", "-p", String(port)],
      {
        cwd: process.cwd(),
        env: { ...env, NODE_ENV: "production" },
        stdio: "ignore",
      },
    );
    await expect
      .poll(
        async () => {
          try {
            return (await fetch(origin + "/management/login")).status;
          } catch {
            return 0;
          }
        },
        { timeout: 20000 },
      )
      .toBe(200);
    const driverId = randomUUID(),
      driverHash = await hashPassword(randomBytes(24).toString("base64url"));
    await pool.query(
      'INSERT INTO "User" (id,email,phone,"firstName","lastName","passwordHash",role,"updatedAt") VALUES ($1,$2,$3,$4,$5,$6,\'DRIVER\',NOW())',
      [
        driverId,
        "preserved-driver@test.invalid",
        "+995555110903",
        "Preserved",
        "Driver",
        driverHash,
      ],
    );
    const driverBefore = (
      await pool.query('SELECT * FROM "User" WHERE id=$1', [driverId])
    ).rows[0];
    const refused = await run(
      "node_modules/.bin/pnpm",
      ["management:bootstrap"],
      { ...env, DISPATCHER_BOOTSTRAP_EMAIL: "preserved-driver@test.invalid" },
    );
    expect(refused.code).toBe(1);
    expect(refused.output).toContain("never promotes or overwrites");
    expect(
      (
        await pool.query(
          "SELECT count(*)::int AS count FROM \"User\" WHERE role IN ('OWNER','DISPATCHER')",
        )
      ).rows[0].count,
    ).toBe(0);
    expect(
      (await pool.query('SELECT * FROM "User" WHERE id=$1', [driverId]))
        .rows[0],
    ).toEqual(driverBefore);
    const created = await run("node_modules/.bin/pnpm", [
      "management:bootstrap",
    ]);
    expect(created.code, created.output).toBe(0);
    expect(created.output).toContain("OWNER created; DISPATCHER created");
    expect(created.output).toContain(
      "finances, analytics, charts and owner-only management verified",
    );
    expect(created.output).toContain("management login remains hidden");
    const before = (await pool.query('SELECT * FROM "User" ORDER BY id')).rows;
    const audits = (await pool.query('SELECT * FROM "AuditLog" ORDER BY id'))
      .rows;
    expect(before).toHaveLength(3);
    expect(before.find((row) => row.role === "OWNER").passwordHash).toMatch(
      /^scrypt\$/,
    );
    expect(
      (
        await pool.query(
          "SELECT cardinality(permissions) AS count FROM \"User\" WHERE role='DISPATCHER'",
        )
      ).rows[0].count,
      // Six operational permissions plus registered-customer read/write.
    ).toBe(8);
    const retries = await Promise.all([
      run("node_modules/.bin/pnpm", ["management:bootstrap"]),
      run("node_modules/.bin/pnpm", ["management:bootstrap"]),
    ]);
    for (const retry of retries) {
      expect(retry.code, retry.output).toBe(0);
      expect(retry.output).toContain("already exists");
    }
    expect((await pool.query('SELECT * FROM "User" ORDER BY id')).rows).toEqual(
      before,
    );
    expect(
      (await pool.query('SELECT * FROM "AuditLog" ORDER BY id')).rows,
    ).toEqual(audits);
    const verification = await run("node_modules/.bin/pnpm", [
      "management:verify",
    ]);
    expect(verification.code, verification.output).toBe(0);
    expect(
      (
        await pool.query(
          'SELECT count(*)::int AS count FROM "Session" WHERE "revokedAt" IS NULL',
        )
      ).rows[0].count,
    ).toBe(0);
    const invalid = await run("node_modules/.bin/pnpm", ["management:verify"], {
      ...env,
      APP_URL: "http://remote.example.test",
    });
    expect(invalid.code).toBe(1);
    expect(invalid.output).toContain("requires HTTPS");
    for (const role of ["OWNER", "DISPATCHER"] as const) {
      const context = await browser.newContext();
      contexts.push(context);
      await context.addCookies([
        { name: "gat-locale", value: "en", url: origin },
      ]);
      const page = await context.newPage();
      await page.goto(origin + "/management/login");
      await page
        .locator('.platform-auth input[name="email"]')
        .fill(env[`${role}_BOOTSTRAP_EMAIL`]!);
      await page
        .locator('.platform-auth input[name="password"]')
        .fill(role === "OWNER" ? ownerSecret : dispatcherSecret);
      await page.locator('.platform-auth button[type="submit"]').click();
      await expect(page).toHaveURL(origin + "/management/dashboard");
      await expect(page.locator(".platform-main h1")).toBeVisible();
      if (role === "OWNER") {
        await expect(page.locator(".platform-charts")).toBeVisible();
        expect(
          (await page.goto(origin + "/management/finance"))?.status(),
        ).toBe(200);
        expect(
          (await page.goto(origin + "/management/analytics"))?.status(),
        ).toBe(200);
      } else {
        await expect(page.locator(".platform-charts")).toHaveCount(0);
        await expect(
          page.locator(
            'a[href="/management/finance"],a[href="/management/analytics"]',
          ),
        ).toHaveCount(0);
        for (const section of ["bookings", "drivers"])
          expect(
            (await page.goto(origin + "/management/" + section))?.status(),
          ).toBe(200);
        for (const section of ["finance", "analytics"]) {
          expect(
            (
              await page.request.get(origin + "/api/management/" + section)
            ).status(),
          ).toBe(403);
          expect(
            (await page.goto(origin + "/management/" + section))?.status(),
          ).toBe(403);
        }
      }
      expect(
        (
          await page.request.post(origin + "/api/auth/logout", {
            headers: { Origin: origin },
            data: {},
          })
        ).status(),
      ).toBe(200);
      await page.goto(origin + "/");
      await expect(page.locator('a[href^="/management"]')).toHaveCount(0);
    }
    console.log(
      `Verified management bootstrap in isolated database ${database}; existing records retained.`,
    );
  } finally {
    await Promise.all(contexts.map((context) => context.close()));
    await pool.end();
    if (server && server.exitCode === null) {
      const closed = once(server, "exit");
      server.kill("SIGTERM");
      await closed;
    }
    // Deliberately retain the isolated database. No DROP, DELETE or reset.
  }
});
