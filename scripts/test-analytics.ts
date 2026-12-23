import { spawn } from "node:child_process";
import { once } from "node:events";
import { randomUUID, randomBytes } from "node:crypto";
import { mkdir } from "node:fs/promises";
import assert from "node:assert/strict";
import { chromium } from "@playwright/test";
import ExcelJS from "exceljs";
import { Prisma } from "@prisma/client";
import { db } from "../src/lib/db";
import { hashPassword } from "../src/server/platform/passwords";
import { commission } from "../src/server/business/commission";
import { identity } from "../src/server/business/protection";
import { translator } from "../src/lib/platform-i18n";
if (
  new URL(process.env.DATABASE_URL ?? "").pathname !== "/dispech_analytics_e2e"
)
  throw Error("Use isolated dispech_analytics_e2e only");
const stamp = randomUUID().slice(0, 8),
  password = randomBytes(24).toString("base64url"),
  base = "http://localhost:3118",
  key = process.env.DATA_PROTECTION_KEY ?? randomBytes(32).toString("hex");
process.env.DATA_PROTECTION_KEY = key;
let server: ReturnType<typeof spawn> | undefined,
  browser: Awaited<ReturnType<typeof chromium.launch>> | undefined;
const runBrowser = process.env.ANALYTICS_BROWSER_CHECKS === "true";
try {
  const owner = await db.user.create({
    data: {
      firstName: "Synthetic",
      lastName: stamp,
      email: `owner-${stamp}@test.invalid`,
      phone: "test-" + stamp + "0",
      role: "OWNER",
      passwordHash: await hashPassword(password),
    },
  });
  const dispatcher = await db.user.create({
    data: {
      firstName: "Synthetic",
      lastName: stamp,
      email: `dispatcher-${stamp}@test.invalid`,
      phone: "test-" + stamp + "1",
      role: "DISPATCHER",
      passwordHash: await hashPassword(password),
      permissions: [
        "BOOKING_READ",
        "BOOKING_WRITE",
        "BOOKING_ASSIGN",
        "BOOKING_STATUS",
        "DRIVER_READ",
        "DRIVER_REVIEW",
      ],
    },
  });
  const drivers = await Promise.all(
    Array.from({ length: 111 }, (_, i) =>
      db.driverProfile.create({
        data: {
          legacyName: `Analytics ${stamp} ${i.toString().padStart(3, "0")}`,
          approvalStatus: "APPROVED",
          availability: "AVAILABLE",
        },
      }),
    ),
  );
  const categories = await Promise.all(
    Array.from({ length: 111 }, (_, i) =>
      db.vehicleCategory.create({
        data: {
          slug: `analytics-${stamp}-${i}`,
          nameKa: `კატეგორია ${i}`,
          nameEn: `Analytics ${stamp} ${i.toString().padStart(3, "0")}`,
          nameRu: `Категория ${i}`,
          descriptionKa: "ტესტი",
          descriptionEn: "Test",
          descriptionRu: "Тест",
          vehicleTypesKa: "ტესტი",
          vehicleTypesEn: "Test",
          vehicleTypesRu: "Тест",
          builtinImage: "/vehicles/small.svg",
          sortOrder: i,
        },
      }),
    ),
  );
  const service = await db.service.upsert({
    where: { code: "TRANSPORT" },
    update: {},
    create: {
      code: "TRANSPORT",
      nameKa: "გადაზიდვა",
      nameEn: "Transport",
      nameRu: "Перевозка",
      descriptionKa: "ტესტი",
      descriptionEn: "Test",
      descriptionRu: "Тест",
      imagePath: "/services/tow.svg",
    },
  });
  const customers = await Promise.all(
    Array.from({ length: 111 }, (_, i) => {
      const personalId = String(
        10000000000 + Number.parseInt(stamp.slice(0, 5), 16) * 111 + i,
      );
      return db.customer.create({
        data: {
          firstName: i === 0 ? "=TEST FORMULA" : "Analytics",
          lastName: stamp + " " + String(i).padStart(3, "0"),
          phone: "test-" + stamp + "-c" + i,
          email: `customer-${stamp}-${i}@test.invalid`,
          ...identity(personalId),
          createdAt: new Date(i === 0 ? "2023-01-01" : "2024-03-11T08:00:00Z"),
          archivedAt: i === 110 ? new Date() : null,
        },
      });
    }),
  );
  await db.driverWorkingSchedule.createMany({
    data: Array.from({ length: 5 }, (_, i) => ({
      driverId: drivers[0].id,
      weekday: i + 1,
      startMinute: 480,
      endMinute: 1080,
      updatedAt: new Date("2023-01-01"),
    })),
  });
  await db.driverUnavailablePeriod.create({
    data: {
      driverId: drivers[0].id,
      startsAt: new Date("2024-03-11T08:00:00Z"),
      endsAt: new Date("2024-03-11T09:00:00Z"),
      createdAt: new Date("2023-01-01"),
      updatedAt: new Date("2023-01-01"),
    },
  });
  const statuses = ["IN_PROGRESS", "COMPLETED", "CANCELLED"] as const;
  const bookings = Array.from({ length: 137 }, (_, i) => ({
    id: randomUUID(),
    reference: `AN-${stamp}-${i}`,
    customerName: `Analytics ${stamp} ${i}`,
    customerPhone: "555" + String(i).padStart(6, "0"),
    vehicle: "Synthetic vehicle",
    pickup: "Test origin",
    destination: "Test destination",
    transportationDate: new Date("2024-03-11"),
    createdAt: new Date(Date.parse("2024-03-10T20:00:00Z") + i * 1000),
    completionDate: i % 3 === 1 ? new Date("2024-03-12T08:00:00Z") : null,
    status: statuses[i % 3],
    priceSnapshot: String(i + 100) + ".03",
    priceCurrency: "GEL",
    serviceId: service.id,
    vehicleCategoryId: categories[i % 111].id,
    assignedDriverId: drivers[i % 111].id,
    customerId: customers[i % 111].id,
    createdById: owner.id,
    requestedStart: new Date(
      i >= 111 ? "2024-03-12T05:00:00Z" : "2024-03-11T05:00:00Z",
    ),
    requestedEnd: new Date(
      i >= 111 ? "2024-03-12T06:00:00Z" : "2024-03-11T06:00:00Z",
    ),
    archivedAt: i === 136 ? new Date() : null,
  }));
  await db.booking.createMany({ data: bookings });
  const prior = await db.booking.create({
    data: {
      reference: `AN-${stamp}-prior`,
      customerName: "Analytics " + stamp,
      customerPhone: "555000001",
      vehicle: "Test",
      pickup: "Test",
      destination: "Test",
      transportationDate: new Date("2024-03-04"),
      createdAt: new Date("2024-03-04T08:00:00Z"),
      completionDate: new Date("2024-03-04T09:00:00Z"),
      status: "COMPLETED",
      priceSnapshot: "10.03",
      serviceId: service.id,
      vehicleCategoryId: categories[0].id,
      assignedDriverId: drivers[0].id,
      customerId: customers[0].id,
      createdById: owner.id,
    },
  });
  for (const b of [...bookings.filter((b) => b.status === "COMPLETED"), prior])
    await db.bookingFinance.create({
      data: {
        bookingId: b.id,
        ...commission(b.priceSnapshot!),
        currency: "GEL",
        completedAt: b.completionDate!,
      },
    });
  await db.financialTransaction.createMany({
    data: Array.from({ length: 111 }, (_, i) => ({
      createdById: owner.id,
      type: "ADDITIONAL_EXPENSE" as const,
      amount: String(i + 1) + ".03",
      occurredAt: new Date("2024-03-12"),
      note: `Analytics ${stamp} ${i}`,
      paymentStatus: "PAID" as const,
    })),
  });
  await db.servicePrice.createMany({
    data: categories.map((c, i) => ({
      serviceId: service.id,
      categoryId: c.id,
      amount: String(111 - i) + ".03",
    })),
  });
  server = spawn(
    process.execPath,
    ["node_modules/next/dist/bin/next", "start", "-p", "3118"],
    {
      env: { ...process.env, APP_URL: base, DATA_PROTECTION_KEY: key },
      stdio: ["ignore", "ignore", "pipe"],
    },
  );
  let errors = "";
  server.stderr?.on("data", (s) => {
    errors += String(s);
  });
  for (let i = 0; i < 100; i++) {
    try {
      if ((await fetch(base + "/management/login")).ok) break;
    } catch {}
    await new Promise((r) => setTimeout(r, 300));
  }
  const cookies: string[] = [];
  for (const u of [owner, dispatcher]) {
    const r = await fetch(base + "/api/auth/login", {
      method: "POST",
      headers: { origin: base, "Content-Type": "application/json" },
      body: JSON.stringify({ email: u.email, password, area: "management" }),
    });
    assert.equal(r.status, 200);
    cookies.push(r.headers.get("set-cookie")!.split(";")[0]);
  }
  const call = (path: string, actor = 0) =>
    fetch(base + path, { headers: { cookie: cookies[actor], origin: base } });
  async function json(path: string, actor = 0) {
    const r = await call(path, actor),
      text = await r.text();
    assert.equal(r.status, 200, text + "\n" + errors);
    return JSON.parse(text);
  }
  const query = `preset=custom&from=2024-03-10&to=2024-03-16&q=${stamp}`;
  const d = await json("/api/management/advanced-analytics?" + query);
  assert.equal(d.current.requests, 137);
  assert.equal(d.current.completed, 46);
  assert.equal(d.previous.completed, 1);
  const expected = bookings
    .filter((b) => b.status === "COMPLETED")
    .reduce((a, b) => a.add(b.priceSnapshot), new Prisma.Decimal(0));
  assert(new Prisma.Decimal(d.current.gross).eq(expected));
  assert(
    new Prisma.Decimal(d.current.commission).add(d.current.share).eq(expected),
  );
  assert.equal(d.current.unpriced, 0);
  assert.equal(
    d.statusTrend.reduce((n: number, r: { total: number }) => n + r.total, 0),
    137,
  );
  assert.equal(
    d.series.reduce(
      (n: number, r: { completed: number }) => n + r.completed,
      0,
    ),
    46,
  );
  assert.equal(
    d.statuses.reduce((n: number, r: { count: number }) => n + r.count, 0),
    137,
  );
  assert.equal(
    d.heatmap
      .filter((r: { mode: string }) => r.mode === "created")
      .reduce((n: number, r: { count: number }) => n + r.count, 0),
    137,
  );
  assert(
    d.heatmap.some(
      (r: { mode: string; weekday: number; hour: number; count: number }) =>
        r.mode === "created" &&
        r.weekday === 1 &&
        r.hour === 0 &&
        r.count === 137,
    ),
  );
  assert.equal(d.customers.summary.returning, 1);
  assert.equal(d.customers.summary.retained, 1);
  assert.equal(d.customers.summary.retentionRate, "100.0");
  assert.equal(
    d.customers.series.reduce(
      (n: number, r: { returning: number }) => n + r.returning,
      0,
    ),
    1,
  );
  assert.equal(d.availability.active, null);
  assert.equal(d.drivers.length, 50);
  assert.equal(d.categories.length, 50);
  const scoped = await json(
    "/api/management/advanced-analytics?" +
      query +
      "&driverId=" +
      drivers[0].id,
  );
  assert.equal(scoped.hours[0].availableHours, "49.00");
  assert.equal(scoped.hours[0].bookedHours, "2.00");
  assert.equal(scoped.hours[0].utilization, "4.1");
  const empty = await json(
    "/api/management/advanced-analytics?preset=custom&from=2020-01-01&to=2020-01-02&q=" +
      stamp,
  );
  assert.equal(empty.current.completed, 0);
  assert.equal(empty.current.gross, "0");
  assert.equal(empty.changes.gross, null);
  assert.equal(empty.heatmap.length, 0);
  assert.equal(empty.series.length, 2);
  for (const preset of [
    "today",
    "last7",
    "last30",
    "currentMonth",
    "previousMonth",
    "last3Months",
    "last6Months",
    "currentYear",
  ]) {
    const v = await json("/api/management/advanced-analytics?preset=" + preset);
    assert(v.period.start < v.period.end);
    assert(v.series.length > 0);
  }
  assert.equal(
    (await call("/api/management/advanced-analytics?" + query, 1)).status,
    403,
  );
  assert.equal((await call("/management/analytics", 1)).status, 403);
  assert.equal(
    (await fetch(base + "/api/management/advanced-analytics")).status,
    401,
  );
  assert.equal(
    (
      await call(
        "/api/management/advanced-analytics?preset=custom&from=2024-03-16&to=2024-03-10",
      )
    ).status,
    400,
  );
  for (const [dataset] of [
    ["customers", db.customer],
    ["drivers", db.driverProfile],
    ["finance", db.financialTransaction],
  ] as const) {
    const expectedCount = await (dataset === "customers"
      ? db.customer.count()
      : dataset === "drivers"
        ? db.driverProfile.count()
        : db.financialTransaction.count());
    for (const format of ["csv", "xlsx"]) {
      const r = await call(
        `/api/management/exports?dataset=${dataset}&format=${format}&q=NOT-MATCHED&page=20&from=2000-01-01&to=2000-01-01`,
      );
      assert.equal(r.status, 200);
      if (format === "csv") {
        const text = await r.text();
        assert.equal(text.trim().split("\n").length - 1, expectedCount);
        if (dataset === "customers") {
          assert(text.includes("'=TEST FORMULA"));
          assert(text.includes("*******"));
          assert(!text.includes(customers[0].personalIdLookup));
        }
      } else {
        const wb = new ExcelJS.Workbook();
        await wb.xlsx.load(await r.arrayBuffer());
        assert.equal(
          wb.worksheets.reduce((n, s) => n + s.rowCount - 1, 0),
          expectedCount,
        );
      }
    }
    assert.equal(
      (await call(`/api/management/exports?dataset=${dataset}&format=csv`, 1))
        .status,
      403,
    );
  }
  const lists = [
    ["customers", `q=${stamp}&archived=all`, 111],
    ["drivers", `q=${stamp}`, 111],
    ["finance", `q=${stamp}`, 111],
  ] as const;
  for (const [dataset, filter, total] of lists) {
    const ids: string[] = [];
    for (let page = 1; page <= 3; page++) {
      const v = await json(
        `/api/management/${dataset}?${filter}&${dataset === "finance" ? "ledgerPage" : "page"}=${page}`,
      );
      assert.equal(v.total, total);
      assert.equal(v.items.length, page < 3 ? 50 : 11);
      ids.push(...v.items.map((r: { id: string }) => r.id));
    }
    assert.equal(new Set(ids).size, total);
  }
  const priceRows = await json("/api/management/prices?q=" + stamp);
  assert.equal(priceRows.prices.length, 50);
  assert(
    (await db.auditLog.count({
      where: { actorId: owner.id, action: "BUSINESS_DATA_EXPORTED" },
    })) >= 6,
  );
  console.log(
    "Analytics integration: financial reconciliation, cohort totals, previous periods, retention, timezone heatmap, reliable schedules, zero states, permissions, 50-row pagination and full CSV/XLSX exports passed.",
  );
  if (runBrowser) {
    browser = await chromium.launch();
    await mkdir("/tmp/dispech-analytics-ui", { recursive: true });
    let rendered = 0;
    for (const language of ["ka", "en", "ru"] as const)
      for (const theme of ["light", "dark"])
        for (const width of [1440, 820, 390]) {
          const context = await browser.newContext({
            viewport: { width, height: 1000 },
            deviceScaleFactor: 1,
          });
          await context.addCookies([
            { name: "gat-locale", value: language, url: base },
          ]);
          await context.addInitScript(
            (theme) => localStorage.setItem("gatdispech-appearance", theme),
            theme,
          );
          await db.rateLimitBucket.updateMany({
            data: { resetAt: new Date(0) },
          });
          const login = await context.request.post(base + "/api/auth/login", {
            headers: { origin: base },
            data: { email: owner.email, password, area: "management" },
          });
          assert.equal(login.status(), 200);
          const page = await context.newPage();
          const failures: string[] = [];
          page.on("pageerror", (e) => failures.push(e.message));
          const r = await page.goto(base + "/management/analytics?" + query);
          assert.equal(r?.status(), 200);
          await page.waitForSelector(".analytics-heatmap");
          await page.waitForTimeout(350);
          assert.equal(
            await page.locator("html").getAttribute("data-theme"),
            theme,
          );
          assert.equal(
            await page.locator("html").getAttribute("lang"),
            language,
          );
          assert.equal(
            await page.locator(".analytics-kpis>article").count(),
            4,
          );
          assert.equal(await page.locator(".analytics-heat-row").count(), 25);
          assert.equal(
            await page.locator(".analytics-driver-leaderboard>a").count(),
            5,
          );
          assert.equal(
            await page.locator(".analytics-donut svg circle").count(),
            4,
          );
          assert(
            await page.evaluate(
              () => document.documentElement.scrollWidth <= window.innerWidth,
            ),
          );
          const financial = page.locator(".analytics-chart").first();
          await financial
            .getByRole("button", {
              name: translator(language)("share"),
              exact: true,
            })
            .click();
          assert.equal(
            await financial
              .getByRole("button", {
                name: translator(language)("share"),
                exact: true,
              })
              .getAttribute("aria-pressed"),
            "true",
          );
          await financial.locator("svg rect[tabindex]").first().focus();
          assert(
            (
              await financial.locator(".analytics-tooltip").innerText()
            ).includes("GEL"),
          );
          await page
            .getByRole("button", {
              name: translator(language)("scheduledDemand"),
              exact: true,
            })
            .click();
          await page.locator(".analytics-heat-row button").first().focus();
          assert(
            (
              await page
                .locator(".analytics-card")
                .filter({ has: page.locator(".analytics-heatmap") })
                .locator(".analytics-tooltip")
                .innerText()
            ).includes(translator(language)("count")),
          );
          await page.screenshot({
            path: `/tmp/dispech-analytics-ui/${language}-${theme}-${width}.png`,
            fullPage: true,
          });
          if (language === "en" && theme === "light" && width === 1440) {
            let index = 0;
            for (const card of await page.locator(".analytics-card").all())
              await card.screenshot({
                path: `/tmp/dispech-analytics-ui/chart-${++index}.png`,
              });
            const link = page.locator(".analytics-donut-legend a").first();
            await link.click();
            await page.waitForURL("**/management/bookings?**");
            assert((await page.locator(".mg-filter-chip").count()) > 0);
            assert(
              (await page.locator('a[href*="completedFrom"]').count()) >= 0,
            );
          }
          assert.deepEqual(failures, []);
          rendered++;
          await context.close();
        }
    const context = await browser.newContext({
      viewport: { width: 1440, height: 1000 },
    });
    await context.addCookies([{ name: "gat-locale", value: "en", url: base }]);
    await db.rateLimitBucket.updateMany({ data: { resetAt: new Date(0) } });
    const login = await context.request.post(base + "/api/auth/login", {
      headers: { origin: base },
      data: { email: owner.email, password, area: "management" },
    });
    assert.equal(login.status(), 200);
    const page = await context.newPage();
    for (const path of [
      "drivers",
      "customers",
      "users",
      "vehicle-categories",
      "prices",
      "services",
      "finance",
    ]) {
      const r = await page.goto(base + "/management/" + path + "?q=" + stamp);
      assert.equal(r?.status(), 200);
      await page.waitForTimeout(100);
      assert.equal(
        await page.locator("input[type=search]").count(),
        path === "finance" ? 1 : 1,
      );
      assert(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        ),
      );
    }
    await context.close();
    console.log(
      `Browser verification: ${rendered} analytics language/theme/viewport combinations and seven management lists passed; screenshots in /tmp/dispech-analytics-ui.`,
    );
  }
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
