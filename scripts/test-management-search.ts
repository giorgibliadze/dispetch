import { spawn } from "node:child_process";
import { once } from "node:events";
import { randomUUID, randomBytes } from "node:crypto";
import assert from "node:assert/strict";
import { chromium, expect } from "@playwright/test";
import { db } from "../src/lib/db";
import { hashPassword } from "../src/server/platform/passwords";
import { identity } from "../src/server/business/protection";
if (new URL(process.env.DATABASE_URL ?? "").pathname !== "/dispech_search_e2e")
  throw Error("Use isolated dispech_search_e2e only");
process.env.DATA_PROTECTION_KEY ??= randomBytes(32).toString("hex");
const stamp = randomBytes(5).toString("hex"),
  needle = "Needle" + stamp,
  password = randomBytes(24).toString("base64url"),
  base = "http://localhost:3121",
  phonePrefix = "+995" + Date.now();
let server: ReturnType<typeof spawn> | undefined,
  browser: Awaited<ReturnType<typeof chromium.launch>> | undefined;
try {
  const hash = await hashPassword(password),
    owner = await db.user.create({
      data: {
        firstName: "Search",
        lastName: stamp,
        email: `owner-${stamp}@test.invalid`,
        phone: phonePrefix + "000",
        passwordHash: hash,
        role: "OWNER",
      },
    });
  const users = Array.from({ length: 161 }, (_, i) => ({
    id: randomUUID(),
    firstName: i === 0 ? needle : "Driver",
    lastName: stamp + " " + i,
    email: `driver-${stamp}-${i}@test.invalid`,
    phone: phonePrefix + String(i + 1).padStart(3, "0"),
    role: "DRIVER" as const,
    passwordHash: hash,
  }));
  await db.user.createMany({ data: users });
  const drivers = users.map((u, i) => ({
    id: randomUUID(),
    userId: u.id,
    approvalStatus: i < 128 ? ("APPROVED" as const) : ("PENDING" as const),
    availability: "AVAILABLE" as const,
  }));
  await db.driverProfile.createMany({ data: drivers });
  await db.user.createMany({
    data: Array.from({ length: 161 }, (_, i) => ({
      id: randomUUID(),
      firstName: i === 0 ? needle : "Dispatcher",
      lastName: stamp + " " + i,
      email: `employee-${stamp}-${i}@test.invalid`,
      phone: phonePrefix + String(i + 201).padStart(3, "0"),
      role: "DISPATCHER" as const,
      passwordHash: hash,
      isActive: i < 128,
    })),
  });
  const categories = Array.from({ length: 161 }, (_, i) => ({
    id: randomUUID(),
    slug: `search-${stamp}-${i}`,
    nameKa: i === 0 ? needle : "კატეგორია " + i,
    nameEn: i === 0 ? needle : "Category " + stamp + " " + i,
    nameRu: i === 0 ? needle : "Категория " + i,
    descriptionKa: "ტესტი",
    descriptionEn: "Synthetic",
    descriptionRu: "Тест",
    vehicleTypesKa: "ტესტი",
    vehicleTypesEn: "Synthetic",
    vehicleTypesRu: "Тест",
    builtinImage: "/vehicles/small.svg",
    isActive: i < 128,
  }));
  await db.vehicleCategory.createMany({ data: categories });
  for (const code of ["TRANSPORT", "SOS", "FUEL", "TOW", "DRIVER"] as const)
    await db.service.upsert({
      where: { code },
      update:
        code === "SOS"
          ? { nameKa: needle, nameEn: needle, nameRu: needle, isActive: true }
          : {},
      create: {
        code,
        nameKa: code === "SOS" ? needle : code,
        nameEn: code === "SOS" ? needle : code,
        nameRu: code === "SOS" ? needle : code,
        descriptionKa: "ტესტი",
        descriptionEn: "Synthetic",
        descriptionRu: "Тест",
        imagePath: "/services/tow.svg",
        isActive: true,
      },
    });
  const service = await db.service.findUniqueOrThrow({
    where: { code: "TRANSPORT" },
  });
  await db.servicePrice.createMany({
    data: categories.map((c, i) => ({
      serviceId: service.id,
      categoryId: c.id,
      amount: String(i + 1) + ".25",
    })),
  });
  await db.customer.createMany({
    data: Array.from({ length: 111 }, (_, i) => ({
      firstName: i === 0 ? needle : "Customer",
      lastName: stamp + " " + i,
      phone: "555" + String(i + 100000),
      email: `customer-${stamp}-${i}@test.invalid`,
      ...identity(
        String(10000000000 + Number.parseInt(stamp.slice(0, 5), 16) * 1000 + i),
      ),
    })),
  });
  await db.booking.createMany({
    data: Array.from({ length: 161 }, (_, i) => ({
      id: randomUUID(),
      reference: `S-${i === 0 ? needle : stamp + "-" + i}`,
      customerName: i === 0 ? needle : "Customer " + stamp + " " + i,
      customerPhone: "555" + String(i + 100000),
      vehicle: "Synthetic vehicle",
      model: "Search model",
      pickup: "Test origin",
      destination: "Test destination",
      transportationDate: new Date("2026-12-23"),
      createdAt: new Date(Date.parse("2026-12-01T08:00:00Z") + i * 1000),
      status:
        i < 128
          ? ("IN_PROGRESS" as const)
          : i < 145
            ? ("COMPLETED" as const)
            : ("CANCELLED" as const),
      completionDate: i >= 128 && i < 145 ? new Date("2026-12-20") : null,
      priceSnapshot: "100.25",
      serviceId: service.id,
      vehicleCategoryId: categories[i].id,
      assignedDriverId: drivers[0].id,
      createdById: owner.id,
    })),
  });
  await db.financialTransaction.createMany({
    data: Array.from({ length: 111 }, (_, i) => ({
      type: "ADDITIONAL_EXPENSE" as const,
      amount: "10.25",
      occurredAt: new Date("2026-12-20"),
      createdById: owner.id,
      note: i === 0 ? needle : "Expense " + stamp + " " + i,
    })),
  });
  await db.contactMessage.createMany({
    data: Array.from({ length: 161 }, (_, i) => ({
      fullName: i === 0 ? needle : "Contact " + stamp + " " + i,
      email: `contact-${stamp}-${i}@test.invalid`,
      phone: "555100001",
      subject: "Test message",
      message: "Synthetic search verification",
      status: i < 128 ? ("NEW" as const) : ("READ" as const),
    })),
  });
  await db.auditLog.createMany({
    data: Array.from({ length: 161 }, (_, i) => ({
      actorId: owner.id,
      action: "SEARCH_FIXTURE_CREATED",
      resourceType: "SearchFixture",
      resourceId: i === 0 ? needle : stamp + "-" + i,
    })),
  });
  server = spawn(
    process.execPath,
    ["node_modules/next/dist/bin/next", "start", "-p", "3121"],
    {
      env: { ...process.env, APP_URL: base },
      stdio: ["ignore", "ignore", "pipe"],
    },
  );
  let errors = "";
  server.stderr?.on("data", (v) => (errors += String(v)));
  for (let i = 0; i < 100; i++) {
    try {
      if ((await fetch(base + "/management/login")).ok) break;
    } catch {}
    await new Promise((r) => setTimeout(r, 200));
  }
  browser = await chromium.launch();
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
  });
  await context.addCookies([{ name: "gat-locale", value: "en", url: base }]);
  const login = await context.request.post(base + "/api/auth/login", {
    headers: { origin: base },
    data: { email: owner.email, password, area: "management" },
  });
  assert.equal(login.status(), 200);
  const page = await context.newPage(),
    pageErrors: string[] = [];
  page.on("pageerror", (e) => pageErrors.push(e.message));
  const cases = [
    {
      path: "bookings",
      params: "status=IN_PROGRESS&sort=oldest",
      total: () =>
        db.booking.count({
          where: { status: "IN_PROGRESS", archivedAt: null },
        }),
    },
    {
      path: "drivers",
      params: "status=APPROVED&sort=oldest",
      total: () =>
        db.driverProfile.count({
          where: { approvalStatus: "APPROVED", deletedAt: null },
        }),
    },
    {
      path: "customers",
      params: "sort=oldest",
      total: () => db.customer.count({ where: { archivedAt: null } }),
    },
    {
      path: "users",
      params: "isActive=true&sort=name",
      total: () =>
        db.user.count({ where: { role: "DISPATCHER", isActive: true } }),
    },
    {
      path: "vehicle-categories",
      params: "isActive=true&sort=displayOrder",
      total: () => db.vehicleCategory.count({ where: { isActive: true } }),
    },
    {
      path: "prices",
      params: "sort=priceDesc",
      total: () => db.servicePrice.count(),
    },
    {
      path: "services",
      params: "isActive=true&sort=name",
      total: () => db.service.count({ where: { isActive: true } }),
    },
    {
      path: "finance",
      params: "preset=custom&from=2026-01-01&to=2026-12-31&sort=priceDesc",
      total: () =>
        db.financialTransaction.count({
          where: {
            currency: "GEL",
            occurredAt: {
              gte: new Date("2026-01-01"),
              lte: new Date("2026-12-31"),
            },
          },
        }),
    },
    {
      path: "contact-messages",
      params: "status=NEW&sort=oldest",
      total: () => db.contactMessage.count({ where: { status: "NEW" } }),
    },
    { path: "audit", params: "sort=oldest", total: () => db.auditLog.count() },
  ];
  let checks = 0;
  for (const item of cases) {
    const root = `${base}/management/${item.path}?${item.params}`,
      initialTotal = await item.total(),
      size = Math.min(50, initialTotal),
      pageKey = item.path === "finance" ? "ledgerPage" : "page";
    let total = initialTotal;
    const r = await page.goto(root + (total > 50 ? "&" + pageKey + "=2" : ""));
    assert.equal(r?.status(), 200, errors);
    const input = page.locator("input[type=search]");
    await input.waitFor();
    const panel = page
        .locator("section.platform-panel")
        .filter({ has: input })
        .last(),
      rows = panel.locator(
        item.path === "contact-messages"
          ? "article.suite-record"
          : ".platform-table-wrap table tbody>tr",
      );
    async function restored() {
      await page.waitForURL(
        (url) => !url.searchParams.has("q") && !url.searchParams.has(pageKey),
      );
      await expect(rows).toHaveCount(size);
      await expect(input).toHaveValue("");
      const range = await panel.locator(".booking-pagination").innerText();
      assert(range.includes(String(total)), item.path + " total");
      for (const [key, value] of new URLSearchParams(item.params))
        assert.equal(
          new URL(page.url()).searchParams.get(key),
          value,
          item.path + " preserved " + key,
        );
      checks++;
    }
    async function matched() {
      await input.fill(" " + needle + " ");
      await page.waitForURL(
        (url) =>
          url.searchParams.get("q") === needle &&
          !url.searchParams.has(pageKey),
      );
      await expect(rows).toHaveCount(1);
      await expect(input).toHaveValue(" " + needle + " ");
      checks++;
    }
    await matched();
    if (item.path === "bookings") {
      await db.booking.create({
        data: {
          reference: "S-FRESH-" + stamp,
          customerName: "Fresh " + stamp,
          customerPhone: "555100001",
          vehicle: "Fresh synthetic vehicle",
          pickup: "Test origin",
          destination: "Test destination",
          transportationDate: new Date("2026-12-23"),
          status: "IN_PROGRESS",
          createdById: owner.id,
        },
      });
      total++;
    }
    await input.press("ControlOrMeta+A");
    await input.press("Backspace");
    await restored();
    await input.fill("does-not-exist-" + stamp);
    await page.waitForURL(
      (url) => url.searchParams.get("q") === "does-not-exist-" + stamp,
    );
    await expect(rows).toHaveCount(0);
    await input.press("ControlOrMeta+A");
    await input.press("Delete");
    await restored();
    await matched();
    await input.fill(" " + needle + " ");
    await page.waitForTimeout(500);
    await expect(input).toHaveValue(" " + needle + " ");
    await expect(rows).toHaveCount(1);
    checks++;
    await page
      .getByRole("button", { name: "Clear search", exact: true })
      .click();
    await restored();
    await input.fill("   ");
    await restored();
    await page.goto(root + "&q=" + needle + "&" + pageKey + "=2");
    await input.waitFor();
    await page
      .getByRole("button", { name: "Clear search", exact: true })
      .click();
    await restored();
    const race = "race-" + stamp + "-" + item.path;
    let release!: () => void;
    const gate = new Promise<void>((resolve) => (release = resolve));
    let intercepted!: () => void;
    const waiting = new Promise<void>((resolve) => (intercepted = resolve));
    await page.route("**/management/**", async (route) => {
      if (
        new URL(route.request().url()).searchParams.get("q") === race &&
        route.request().headers()["rsc"] === "1"
      ) {
        intercepted();
        await gate;
        try {
          await route.continue();
        } catch {}
      } else await route.continue();
    });
    await input.fill(race);
    await Promise.race([
      waiting,
      new Promise((_, reject) =>
        setTimeout(
          () => reject(Error("Search request did not start: " + item.path)),
          10000,
        ),
      ),
    ]);
    await page
      .getByRole("button", { name: "Clear search", exact: true })
      .click();
    release();
    await restored();
    await page.waitForTimeout(350);
    await expect(rows).toHaveCount(size);
    assert(!new URL(page.url()).searchParams.has("q"));
    await page.unrouteAll({ behavior: "wait" });
    checks++;
    await input.fill("queued-" + stamp);
    await input.fill("");
    await restored();
    await page.waitForTimeout(400);
    assert(!new URL(page.url()).searchParams.has("q"));
    checks++;
    console.log(
      item.path +
        ": search, empty/nonexistent, Backspace/Delete/X, whitespace, page reset, filters and in-flight/queued request clearing passed.",
    );
  }
  assert.deepEqual(pageErrors, []);
  const exported = await context.request.get(
    base +
      "/api/management/exports?dataset=bookings&format=csv&q=NONMATCHED&page=99",
  );
  assert.equal(exported.status(), 200);
  const exportedText = await exported.text();
  assert(exportedText.includes("S-" + needle));
  assert(exportedText.includes("S-FRESH-" + stamp));
  await context.close();
  console.log(
    `Management search verification passed: ${cases.length} pages, ${checks} assertions/scenarios, real PostgreSQL pagination, race protection and full export.`,
  );
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  await browser?.close();
  if (server) {
    server.kill("SIGTERM");
    await once(server, "exit").catch(() => {});
  }
  await db.$disconnect();
}
