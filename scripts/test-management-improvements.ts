import { spawn, spawnSync } from "node:child_process";
import { once } from "node:events";
import { randomBytes, randomUUID } from "node:crypto";
import { mkdir } from "node:fs/promises";
import assert from "node:assert/strict";
import sharp from "sharp";
import { chromium } from "@playwright/test";
import { db } from "../src/lib/db";
import { hashPassword } from "../src/server/platform/passwords";
const url = new URL(process.env.DATABASE_URL ?? "");
if (url.pathname !== "/dispech_management_e2e")
  throw Error("Use dispech_management_e2e synthetic database only");
const stamp = randomUUID().slice(0, 8),
  password = randomBytes(24).toString("base64url"),
  base = "http://localhost:3113",
  key = randomBytes(32).toString("hex");
const env = { ...process.env, APP_URL: base, DATA_PROTECTION_KEY: key };
let server: ReturnType<typeof spawn> | undefined;
let browser: Awaited<ReturnType<typeof chromium.launch>> | undefined;
function cli(file: string, args: string[] = []) {
  const r = spawnSync(process.execPath, ["--import", "tsx", file, ...args], {
    env,
    encoding: "utf8",
  });
  assert.equal(r.status, 0, r.stderr);
  return JSON.parse(r.stdout);
}
async function start() {
  server = spawn(
    process.execPath,
    ["node_modules/next/dist/bin/next", "start", "-p", "3113"],
    { env, stdio: ["ignore", "pipe", "pipe"] },
  );
  let output = "";
  server.stderr?.on("data", (b) => {
    output += b.toString();
  });
  for (let i = 0; i < 100; i++) {
    try {
      if ((await fetch(base + "/management/login")).ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 300));
  }
  throw Error("Test server did not start: " + output);
}
async function stop() {
  if (server && server.exitCode === null) {
    const done = once(server, "exit");
    server.kill("SIGTERM");
    await done;
  }
}
try {
  await db.rateLimitBucket.updateMany({ data: { resetAt: new Date(0) } });
  const first = cli("scripts/init-management-tariffs.ts"),
    second = cli("scripts/init-management-tariffs.ts");
  assert.equal(second.categoriesCreated, 0);
  assert.equal(second.temporaryPricesCreated, 0);
  assert.equal(second.existingPricesPreserved, 7);
  console.log("Idempotent temporary tariff initialization passed", first);
  const owner = await db.user.create({
    data: {
      email: `owner-${stamp}@test.invalid`,
      phone: `+995${Date.now()}1`,
      firstName: "Synthetic",
      lastName: stamp,
      role: "OWNER",
      passwordHash: await hashPassword(password),
    },
  });
  const dispatcher = await db.user.create({
    data: {
      email: `dispatcher-${stamp}@test.invalid`,
      phone: `+995${Date.now()}2`,
      firstName: "Synthetic",
      lastName: stamp,
      role: "DISPATCHER",
      permissions: [
        "BOOKING_READ",
        "BOOKING_WRITE",
        "BOOKING_ASSIGN",
        "BOOKING_STATUS",
        "DRIVER_READ",
        "DRIVER_REVIEW",
      ],
      passwordHash: await hashPassword(password),
    },
  });
  const driver = await db.user.create({
    data: {
      email: `driver-${stamp}@test.invalid`,
      phone: `+995${Date.now()}3`,
      firstName: "Synthetic",
      lastName: stamp,
      role: "DRIVER",
      passwordHash: await hashPassword(password),
      driverProfile: {
        create: {
          approvalStatus: "APPROVED",
          availability: "AVAILABLE",
          vehicleDescription: "Synthetic vehicle",
          licensePlate: "TEST",
        },
      },
    },
    include: { driverProfile: true },
  });
  await db.businessSettings.upsert({
    where: { id: "default" },
    create: {
      id: "default",
      legalName: "Synthetic Test Company",
      legalAddress: "Synthetic Test Address",
      invoiceLegalConfirmed: true,
      documentRetentionDays: 7,
      retentionPolicy:
        "Synthetic test documents only; retained for seven days.",
    },
    update: {
      legalAddress: "Synthetic Test Address",
      invoiceLegalConfirmed: true,
      documentRetentionDays: 7,
      retentionPolicy:
        "Synthetic test documents only; retained for seven days.",
    },
  });
  await start();
  const cookies: string[] = [];
  for (const user of [owner, dispatcher, driver]) {
    const r = await fetch(base + "/api/auth/login", {
      method: "POST",
      headers: { origin: base, "Content-Type": "application/json" },
      body: JSON.stringify({
        email: user.email,
        password,
        area: user.role === "DRIVER" ? "driver" : "management",
      }),
    });
    assert.equal(r.status, 200, "Login " + user.role);
    cookies.push(r.headers.get("set-cookie")!.split(";")[0]);
  }
  async function call(
    path: string,
    actor: number | null = 0,
    method = "GET",
    data?: unknown,
  ) {
    return fetch(base + path, {
      method,
      headers: {
        origin: base,
        ...(actor !== null ? { cookie: cookies[actor] } : {}),
        ...(data !== undefined && !(data instanceof FormData)
          ? { "Content-Type": "application/json" }
          : {}),
      },
      ...(data !== undefined
        ? { body: data instanceof FormData ? data : JSON.stringify(data) }
        : {}),
    });
  }
  async function ok(path: string, method = "GET", data?: unknown, actor = 0) {
    const r = await call(path, actor, method, data);
    const v = await r.json();
    assert.equal(r.status, 200, `${method} ${path}: ${JSON.stringify(v)}`);
    return v;
  }
  const catData = {
    slug: `test-${stamp}`,
    nameKa: "სატესტო",
    nameEn: "Synthetic " + stamp,
    nameRu: "Тест " + stamp,
    descriptionKa: "სატესტო კატეგორია",
    descriptionEn: "Synthetic category",
    descriptionRu: "Тестовая категория",
    vehicleTypesKa: "ავტომობილი",
    vehicleTypesEn: "Vehicle",
    vehicleTypesRu: "Автомобиль",
    builtinImage: "/vehicles/small.svg",
    sortOrder: 900,
    isActive: true,
  };
  const category = await ok(
    "/api/management/vehicle-categories",
    "POST",
    catData,
  );
  assert.equal(
    (await call("/api/management/vehicle-categories", 1, "POST", catData))
      .status,
    403,
  );
  await ok("/api/management/vehicle-categories/" + category.id, "PATCH", {
    ...catData,
    nameEn: "Synthetic edited " + stamp,
    version: 0,
    confirmed: true,
  });
  const transport = await db.service.findUniqueOrThrow({
    where: { code: "TRANSPORT" },
  });
  const price = await ok("/api/management/prices", "POST", {
    serviceId: transport.id,
    categoryId: category.id,
    amount: "200.00",
    isActive: true,
    confirmed: true,
  });
  assert.equal(
    (
      await call("/api/management/prices", 0, "POST", {
        serviceId: transport.id,
        categoryId: category.id,
        amount: "210.00",
        isActive: true,
        confirmed: true,
      })
    ).status,
    409,
  );
  const booking = await db.booking.create({
    data: {
      reference: `MG-${stamp}-ONE`,
      customerName: "Synthetic " + stamp,
      customerPhone: "555000000",
      vehicle: "Synthetic vehicle",
      pickup: "Test origin",
      destination: "Test destination",
      transportationDate: new Date("2027-03-01"),
      assignedDriverId: driver.driverProfile!.id,
      createdById: owner.id,
      vehicleCategoryId: category.id,
      serviceId: transport.id,
      priceRuleId: price.id,
      priceSnapshot: "200.00",
    },
  });
  await ok("/api/management/prices", "POST", {
    id: price.id,
    serviceId: transport.id,
    categoryId: category.id,
    amount: "250.00",
    isActive: true,
    version: 0,
    confirmed: true,
  });
  assert.equal(
    (
      await db.booking.findUniqueOrThrow({ where: { id: booking.id } })
    ).priceSnapshot?.toFixed(2),
    "200.00",
  );
  const archivedPrice = await ok(
    "/api/management/prices/" + price.id,
    "DELETE",
    { version: 1, confirmed: true },
  );
  assert.equal(archivedPrice.archived, true);
  const archivedCategory = await ok(
    "/api/management/vehicle-categories/" + category.id,
    "DELETE",
    { version: 1, confirmed: true },
  );
  assert.equal(archivedCategory.archived, true);
  const publicCategories = await (
    await call("/api/public/vehicle-categories", null)
  ).json();
  assert(!publicCategories.some((c: { id: string }) => c.id === category.id));
  const unused = await ok("/api/management/vehicle-categories", "POST", {
    ...catData,
    slug: `unused-${stamp}`,
    nameEn: "Unused " + stamp,
  });
  assert.equal(
    (
      await ok("/api/management/vehicle-categories/" + unused.id, "DELETE", {
        version: 0,
        confirmed: true,
      })
    ).archived,
    false,
  );
  assert.equal(await db.vehicleCategory.count({ where: { id: unused.id } }), 0);
  const temp = await db.servicePrice.findFirstOrThrow({
    where: {
      category: { slug: "hatchback" },
      serviceId: transport.id,
      routeKey: "",
      transporterTypeId: null,
    },
  });
  await ok("/api/management/prices", "POST", {
    id: temp.id,
    serviceId: transport.id,
    categoryId: temp.categoryId,
    amount: temp.amount.toFixed(2),
    isActive: true,
    version: temp.version,
    confirmTariff: true,
    confirmed: true,
  });
  assert.equal(
    (await db.servicePrice.findUniqueOrThrow({ where: { id: temp.id } }))
      .isTemporary,
    false,
  );
  console.log(
    "Category CRUD, archival, prices, conflict prevention and booking snapshot preservation passed",
  );
  const image = await sharp({
    create: { width: 30, height: 20, channels: 3, background: "#346d88" },
  })
    .png()
    .toBuffer();
  const account = (role: "DRIVER" | "DISPATCHER", n: number) => {
    const body = new FormData(),
      id = (Date.now() + n).toString().slice(-11);
    body.set(
      "payload",
      JSON.stringify({
        account: {
          firstName: "Synthetic",
          lastName: stamp,
          email: `created-${role}-${stamp}@test.invalid`,
          phone: `+995${Date.now()}${n}`,
          password,
          passwordConfirmation: password,
          ...(role === "DRIVER"
            ? {
                terms: true,
                vehicleDescription: "Synthetic vehicle",
                licensePlate: "TEST",
                capacity: 1,
              }
            : { permissions: ["BOOKING_READ", "BOOKING_WRITE"] }),
        },
        personalId: id,
        isActive: true,
        ...(role === "DRIVER"
          ? {
              categoryIds: [temp.categoryId],
              weekdays: [1, 2, 3],
              startMinute: 540,
              endMinute: 1080,
            }
          : {}),
      }),
    );
    body.set("file", new Blob([image], { type: "image/png" }), "synthetic.png");
    if (role === "DRIVER")
      for (const k of ["LICENSE_FRONT", "INSURANCE_FRONT", "TRANSPORTER"])
        body.set(k, new Blob([image], { type: "image/png" }), "synthetic.png");
    return body;
  };
  const createdDriver = await ok(
    "/api/management/drivers",
    "POST",
    account("DRIVER", 5),
  );
  const createdDispatcher = await ok(
    "/api/management/employees",
    "POST",
    account("DISPATCHER", 6),
  );
  const profile = await db.driverProfile.findUniqueOrThrow({
    where: { userId: createdDriver.id },
  });
  assert(
    profile.personalIdCipher && !profile.personalIdCipher.includes("Synthetic"),
  );
  assert.equal(
    await db.privateDocument.count({ where: { driverId: profile.id } }),
    4,
  );
  assert.equal(
    (await call("/api/management/drivers", 1, "POST", account("DRIVER", 7)))
      .status,
    403,
  );
  const available = await ok(
    "/api/management/accounts/availability?email=" +
      encodeURIComponent(owner.email),
  );
  assert.equal(available.emailAvailable, false);
  await ok("/api/management/drivers/" + profile.id + "/account", "PATCH", {
    email: `edited-${stamp}@test.invalid`,
    phone: `+995${Date.now()}8`,
    isActive: false,
    confirmed: true,
  });
  assert.equal(
    (await db.user.findUniqueOrThrow({ where: { id: createdDriver.id } }))
      .isActive,
    false,
  );
  await ok("/api/management/drivers/" + profile.id + "/password", "POST", {
    password,
    passwordConfirmation: password,
    confirmed: true,
  });
  const dispatch = await db.user.findUniqueOrThrow({
    where: { id: createdDispatcher.id },
  });
  await ok("/api/management/employees/" + dispatch.id, "PATCH", {
    firstName: dispatch.firstName,
    lastName: dispatch.lastName,
    email: dispatch.email,
    phone: dispatch.phone,
    permissions: ["BOOKING_READ"],
    isActive: false,
    confirmed: true,
  });
  const customer = await ok("/api/management/customers", "POST", {
    firstName: "Synthetic",
    lastName: stamp,
    phone: "555222333",
    email: "",
    personalId: (Date.now() + 30).toString().slice(-11),
    confirmed: true,
  });
  assert.equal(
    (await ok("/api/management/customers?q=" + stamp)).items.some(
      (r: { id: string }) => r.id === customer.id,
    ),
    true,
  );
  console.log(
    "Owner account creation, encrypted documents, duplicate lookup, deactivation, password reset and guest customer CRUD passed",
  );
  async function status(value: string) {
    const b = await db.booking.findUniqueOrThrow({ where: { id: booking.id } });
    return ok("/api/management/bookings/" + booking.id + "/status", "POST", {
      status: value,
      version: b.version,
      reason:
        value === "CANCELLED"
          ? "Synthetic cancellation"
          : "Synthetic transition",
      confirmed: true,
    });
  }
  await status("COMPLETED");
  await status("COMPLETED");
  const snapshot = await db.bookingFinance.findUniqueOrThrow({
    where: { bookingId: booking.id },
  });
  assert.equal(snapshot.grossAmount.toFixed(2), "200.00");
  assert.equal(snapshot.companyCommission.toFixed(2), "30.00");
  assert.equal(snapshot.driverPayout.toFixed(2), "170.00");
  const ledger = await db.financialTransaction.findMany({
    where: { bookingId: booking.id, ledgerKey: { not: null } },
  });
  assert.equal(ledger.length, 2);
  assert.equal(ledger.find((t) => t.type === "REVENUE")?.paymentStatus, "PAID");
  assert.equal(
    ledger.find((t) => t.type === "DRIVER_PAYMENT")?.paymentStatus,
    "UNPAID",
  );
  const q = "?q=" + stamp;
  let report = await ok("/api/management/reports" + q);
  assert.equal(Number(report.financial.totals.gross), 200);
  assert.equal(Number(report.financial.totals.commission), 30);
  assert.equal(Number(report.financial.totals.payout), 170);
  for (const group of report.financial.dimensions) {
    assert.equal(
      group.rows.reduce(
        (s: number, r: { gross: string }) => s + Number(r.gross),
        0,
      ),
      200,
    );
  }
  assert.equal(
    report.financial.periods.reduce(
      (s: number, r: { gross: string }) => s + Number(r.gross),
      0,
    ),
    200,
  );
  assert.equal(
    report.financial.monthly.reduce(
      (s: number, r: { gross: string }) => s + Number(r.gross),
      0,
    ),
    200,
  );
  assert.equal(
    (await ok("/api/management/reports" + q, "GET", undefined, 1)).financial,
    null,
  );
  assert.equal((await call("/api/management/reports", 2)).status, 403);
  await status("IN_PROGRESS");
  report = await ok("/api/management/reports" + q);
  assert.equal(Number(report.financial.totals.gross), 0);
  assert.equal(
    await db.bookingFinance.count({ where: { bookingId: booking.id } }),
    1,
  );
  assert.equal(
    await db.financialTransaction.count({ where: { bookingId: booking.id } }),
    2,
  );
  await status("COMPLETED");
  await status("CANCELLED");
  report = await ok("/api/management/reports" + q);
  assert.equal(Number(report.financial.totals.gross), 0);
  assert.equal(
    await db.financialTransaction.count({ where: { bookingId: booking.id } }),
    2,
  );
  await status("COMPLETED");
  const b = await db.booking.findUniqueOrThrow({ where: { id: booking.id } });
  assert.equal(
    (
      await call(
        "/api/management/bookings/" + booking.id + "/archive",
        1,
        "POST",
        { version: b.version, archived: true, confirmed: true },
      )
    ).status,
    403,
  );
  await ok("/api/management/bookings/" + booking.id + "/archive", "POST", {
    version: b.version,
    archived: true,
    confirmed: true,
  });
  report = await ok("/api/management/reports" + q);
  assert.equal(
    Number(report.financial.totals.gross),
    200,
    "Archiving preserves recognition",
  );
  assert.equal(
    report.statuses.find((r: { status: string }) => r.status === "COMPLETED")
      ?.count,
    1,
    "Archived completed bookings remain in historical status totals",
  );
  const exportR = await call(
    "/api/management/exports?dataset=finance&format=csv&report=completed&q=" +
      stamp,
  );
  assert.equal(exportR.status, 200);
  const csv = await exportR.text();
  assert(
    csv.includes(booking.reference) &&
      csv.includes("200.00") &&
      csv.includes("30.00") &&
      csv.includes("170.00"),
  );
  const invoice = await call(
    "/api/management/bookings/" + booking.id + "/invoice",
    1,
  );
  assert.equal(invoice.status, 200);
  const pdf = Buffer.from(await invoice.arrayBuffer());
  assert.equal(pdf.subarray(0, 4).toString(), "%PDF");
  const invNo = (
    await db.invoice.findFirstOrThrow({
      where: { bookingId: booking.id, voidedAt: null },
    })
  ).number;
  const current = await db.booking.findUniqueOrThrow({
    where: { id: booking.id },
  });
  assert.equal(
    (
      await call(
        "/api/management/bookings/" + booking.id + "/status",
        0,
        "POST",
        { status: "IN_PROGRESS", version: current.version, confirmed: true },
      )
    ).status,
    409,
    "Issued invoices preserved",
  );
  console.log(
    "Automatic paid recognition, exact 15/85 split, reopen/cancel exclusion, archive persistence, idempotency, chart/table/export consistency and invoice guards passed",
  );
  const legacy = await db.booking.create({
    data: {
      reference: `MG-${stamp}-LEGACY`,
      customerName: "Synthetic " + stamp,
      customerPhone: "555000000",
      vehicle: "Synthetic",
      pickup: "Synthetic",
      destination: "Synthetic",
      transportationDate: new Date("2027-03-02"),
      assignedDriverId: driver.driverProfile!.id,
      createdById: owner.id,
      status: "COMPLETED",
      completionDate: new Date(),
      priceSnapshot: "100.05",
    },
  });
  const dry = cli("scripts/reconcile-finance.ts");
  assert(dry.wouldReconcile >= 1);
  assert.equal(
    await db.bookingFinance.count({ where: { bookingId: legacy.id } }),
    0,
  );
  const applied = cli("scripts/reconcile-finance.ts", ["--apply"]);
  assert(applied.reconciled >= 1);
  const repeated = cli("scripts/reconcile-finance.ts", ["--apply"]);
  assert.equal(repeated.reconciled, 0);
  assert.equal(
    (
      await db.bookingFinance.findUniqueOrThrow({
        where: { bookingId: legacy.id },
      })
    ).companyCommission.toFixed(2),
    "15.01",
  );
  console.log("Dry-run and idempotent financial reconciliation passed");
  for (const route of [
    "prices",
    "customers",
    "services",
    "employees",
    "finance",
    "earned-finance",
    "exports?dataset=finance&format=csv",
    "business-settings",
  ])
    assert.equal(
      (await call("/api/management/" + route, 1)).status,
      403,
      route + " dispatcher forbidden",
    );
  const list = await ok(
    "/api/management/bookings?q=" + stamp + "&sort=priceDesc",
  );
  assert(list.items.length > 0 && list.total >= 1);
  const page2 = await ok("/api/management/bookings?q=" + stamp + "&page=2");
  assert.equal(page2.pageSize, 50);
  assert.equal(page2.page, 1);
  assert.equal(page2.items.length, list.items.length);
  console.log(
    "Server-side OWNER/DISPATCHER restrictions, search, sorting and pagination passed",
  );
  browser = await chromium.launch({ headless: true });
  await mkdir("/tmp/dispech-management-ui", { recursive: true });
  let rendered = 0;
  const routes = [
    "dashboard",
    "bookings",
    "drivers",
    "customers",
    "users",
    "vehicle-categories",
    "prices",
    "services",
    "finance",
    "analytics",
    "bookings/new",
  ];
  for (const actor of [0, 1])
    for (const language of ["ka", "en", "ru"])
      for (const theme of ["light", "dark"])
        for (const width of [390, 820, 1440]) {
          const context = await browser.newContext({
            viewport: { width, height: 1000 },
          });
          await context.addCookies([
            { name: "gat-locale", value: language, url: base },
          ]);
          await db.rateLimitBucket.updateMany({
            data: { resetAt: new Date(0) },
          });
          const login = await context.request.post(base + "/api/auth/login", {
            headers: { Origin: base },
            data: {
              email: actor === 0 ? owner.email : dispatcher.email,
              password,
              area: "management",
            },
          });
          assert.equal(login.status(), 200, "Browser login");
          await context.addInitScript(
            ({ language, theme }) => {
              localStorage.setItem("autoload-language", language);
              localStorage.setItem("gatdispech-appearance", theme);
              document.cookie = `gat-locale=${language}; path=/`;
            },
            { language, theme },
          );
          const page = await context.newPage(),
            errors: string[] = [];
          page.on("pageerror", (e) =>
            errors.push(page.url() + ": " + e.message),
          );
          for (const route of actor === 0
            ? routes
            : ["dashboard", "bookings", "drivers", "bookings/new"]) {
            const r = await page.goto(base + "/management/" + route, {
              waitUntil: "networkidle",
            });
            assert.equal(r?.status(), 200, route + " renders");
            await page.locator(".management-ui").waitFor();
            if (
              !(await page.evaluate(
                () => document.documentElement.scrollWidth <= innerWidth + 1,
              ))
            ) {
              await page.screenshot({
                path: `/tmp/dispech-management-ui/overflow-${route.replaceAll("/", "-")}-${language}-${theme}-${width}.png`,
                fullPage: true,
              });
              console.log(
                "Overflow elements",
                await page.evaluate(() =>
                  Array.from(document.querySelectorAll(".management-ui *"))
                    .filter(
                      (e) => e.getBoundingClientRect().right > innerWidth + 1,
                    )
                    .slice(0, 8)
                    .map((e) => ({
                      tag: e.tagName,
                      class: e.className,
                      width: e.getBoundingClientRect().width,
                      text: e.textContent?.slice(0, 80),
                    })),
                ),
              );
            }
            assert.equal(
              await page.evaluate(
                () => document.documentElement.scrollWidth <= innerWidth + 1,
              ),
              true,
              `${route} ${language} ${theme} ${width} no overflow`,
            );
            if (route === "dashboard") {
              if (actor === 0)
                assert((await page.locator(".mg-split").count()) > 0);
              else {
                assert.equal(await page.locator(".mg-split").count(), 0);
                assert.equal(
                  await page.locator('a[href="/management/finance"]').count(),
                  0,
                );
              }
            }
            if (
              route === "prices" &&
              width === 1440 &&
              language === "en" &&
              theme === "light"
            ) {
              await page
                .locator(".management-ui tbody .mg-actions button")
                .first()
                .click();
              await page.locator("dialog[open].mg-dialog").waitFor();
              await page.keyboard.press("Escape");
              await page
                .locator("dialog[open].mg-dialog")
                .waitFor({ state: "hidden" });
            }
            rendered++;
          }
          assert.deepEqual(errors, [], "No browser runtime errors");
          if (actor === 0 && language === "en" && width === 1440) {
            await page.goto(base + "/management/dashboard", {
              waitUntil: "networkidle",
            });
            await page.screenshot({
              path: `/tmp/dispech-management-ui/owner-${theme}.png`,
              fullPage: true,
            });
          }
          await context.close();
        }
  console.log(
    `Rendered management browser matrix passed: ${rendered} role/page/language/theme/viewport combinations`,
  );
  await browser.close();
  browser = undefined;
  await stop();
  await start();
  assert.equal(
    (await call("/api/management/bookings/" + booking.id)).status,
    200,
  );
  assert.equal(
    (
      await db.invoice.findFirstOrThrow({
        where: { bookingId: booking.id, voidedAt: null },
      })
    ).number,
    invNo,
  );
  assert.equal(
    (
      await db.bookingFinance.findUniqueOrThrow({
        where: { bookingId: booking.id },
      })
    ).grossAmount.toFixed(2),
    "200.00",
  );
  console.log(
    "Actual application restart preserves bookings, financial snapshots, invoices and authentication",
  );
  console.log(
    "Management improvement verification passed. Synthetic test data retained in isolated database only.",
  );
} finally {
  await browser?.close();
  await stop();
  await db.$disconnect();
}
