import { spawn } from "node:child_process";
import { once } from "node:events";
import { randomUUID, randomBytes } from "node:crypto";
import { mkdir } from "node:fs/promises";
import assert from "node:assert/strict";
import { chromium } from "@playwright/test";
import { db } from "../src/lib/db";
import { hashPassword } from "../src/server/platform/passwords";
import { translator } from "../src/lib/platform-i18n";
if (
  new URL(process.env.DATABASE_URL ?? "").pathname !==
  "/dispech_record_drawers_e2e"
)
  throw Error("Use isolated dispech_record_drawers_e2e only");
const prefix = randomUUID().slice(0, 8),
  password = randomBytes(24).toString("base64url"),
  base = "http://localhost:3119";
let server: ReturnType<typeof spawn> | undefined,
  browser: Awaited<ReturnType<typeof chromium.launch>> | undefined;
try {
  await db.rateLimitBucket.updateMany({ data: { resetAt: new Date(0) } });
  const users = await Promise.all(
    (["OWNER", "DISPATCHER", "DRIVER"] as const).map(async (role, i) =>
      db.user.create({
        data: {
          role,
          email: `${role.toLowerCase()}-${prefix}@test.invalid`,
          phone: `+995${Date.now()}${i}`,
          firstName: "Synthetic",
          lastName: prefix,
          passwordHash: await hashPassword(password),
          permissions:
            role === "DISPATCHER"
              ? [
                  "BOOKING_READ",
                  "BOOKING_WRITE",
                  "BOOKING_ASSIGN",
                  "BOOKING_STATUS",
                  "DRIVER_READ",
                  "DRIVER_REVIEW",
                ]
              : [],
          ...(role === "DRIVER"
            ? {
                driverProfile: {
                  create: {
                    approvalStatus: "APPROVED",
                    availability: "AVAILABLE",
                    vehicleDescription: "Synthetic carrier",
                    licensePlate: "TEST",
                  },
                },
              }
            : {}),
        },
        include: { driverProfile: true },
      }),
    ),
  );
  const category = await db.vehicleCategory.create({
    data: {
      slug: `list-${prefix}`,
      nameKa: "სატესტო",
      nameEn: "Synthetic " + prefix,
      nameRu: "Тест",
      descriptionKa: "სატესტო",
      descriptionEn: "Synthetic",
      descriptionRu: "Тест",
      vehicleTypesKa: "სატესტო",
      vehicleTypesEn: "Synthetic",
      vehicleTypesRu: "Тест",
      builtinImage: "/vehicles/small.svg",
      sortOrder: 999,
      isActive: true,
    },
  });
  const service = await db.service.upsert({
    where: { code: "TRANSPORT" },
    update: {},
    create: {
      code: "TRANSPORT",
      nameKa: "გადაზიდვა",
      nameEn: "Transport",
      nameRu: "Перевозка",
      descriptionKa: "სატესტო",
      descriptionEn: "Synthetic",
      descriptionRu: "Тест",
      imagePath: "/services/tow.svg",
    },
  });
  const statuses = ["IN_PROGRESS", "COMPLETED", "CANCELLED"] as const;
  const bookings = Array.from({ length: 137 }, (_, i) => ({
    id: randomUUID(),
    reference: `LIST-${prefix}-${String(i).padStart(3, "0")}`,
    customerName: `Customer ${prefix} ${i}`,
    customerPhone: "555" + String(100000 + i),
    vehicle: `Synthetic vehicle ${i}`,
    model: i === 0 ? `OlderModel-${prefix}` : `Model-${prefix}-${i}`,
    containerNumber: i === 0 ? `OLDER-${prefix}` : `C-${prefix}-${i}`,
    pickup: "Synthetic origin",
    destination: "Synthetic destination",
    transportationDate: new Date("2026-01-15"),
    createdAt: new Date(
      Date.parse("2026-01-10T12:00:00Z") + Math.floor(i / 2) * 1000,
    ),
    completionDate: i % 3 === 1 ? new Date("2026-01-15T12:00:00Z") : null,
    status: statuses[i % 3],
    priceSnapshot: `${i + 100}.25`,
    vehicleCategoryId: category.id,
    serviceId: service.id,
    assignedDriverId: users[2].driverProfile!.id,
    createdById: users[0].id,
    archivedAt: i >= 125 ? new Date("2026-02-01") : null,
  }));
  await db.booking.createMany({ data: bookings });
  await db.businessSettings.upsert({
    where: { id: "default" },
    create: {
      id: "default",
      legalName: "Synthetic invoice company",
      legalAddress: "Synthetic address",
      invoiceLegalConfirmed: true,
    },
    update: { invoiceLegalConfirmed: true, legalAddress: "Synthetic address" },
  });

  const driverUsers = Array.from({ length: 111 }, (_, i) => ({
    id: randomUUID(),
    firstName: "Driver",
    lastName: prefix + " " + String(i).padStart(3, "0"),
    email: `driver-${prefix}-${i}@test.invalid`,
    phone: "+995" + Date.now() + String(i).padStart(3, "0"),
    role: "DRIVER" as const,
    passwordHash: users[0].passwordHash,
    isActive: i !== 1,
  }));
  await db.user.createMany({ data: driverUsers });
  const extraDrivers = driverUsers.map((u, i) => ({
    id: randomUUID(),
    userId: u.id,
    approvalStatus: i === 2 ? ("PENDING" as const) : ("APPROVED" as const),
    availability: i === 3 ? ("BUSY" as const) : ("AVAILABLE" as const),
    vehicleDescription: "Private secondary vehicle " + prefix,
    licensePlate: "TEST-" + i,
  }));
  await db.driverProfile.createMany({ data: extraDrivers });
  const today = new Date(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Tbilisi",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date()) + "T00:00:00Z",
  );
  await db.driverWorkingSchedule.create({
    data: {
      driverId: extraDrivers[4].id,
      weekday: (today.getUTCDay() + 1) % 7,
      startMinute: 480,
      endMinute: 1080,
    },
  });
  server = spawn(
    process.execPath,
    ["node_modules/next/dist/bin/next", "start", "-p", "3119"],
    { env: { ...process.env, APP_URL: base }, stdio: "ignore" },
  );
  for (let i = 0; i < 100; i++) {
    try {
      if ((await fetch(base + "/management/login")).ok) break;
    } catch {}
    await new Promise((r) => setTimeout(r, 300));
  }
  const cookies: string[] = [];
  for (const user of users.slice(0, 2)) {
    const r = await fetch(base + "/api/auth/login", {
      method: "POST",
      headers: { origin: base, "Content-Type": "application/json" },
      body: JSON.stringify({ email: user.email, password, area: "management" }),
    });
    assert.equal(r.status, 200);
    cookies.push(r.headers.get("set-cookie")!.split(";")[0]);
  }
  async function call(path: string, actor = 0, method = "GET", data?: unknown) {
    return fetch(base + path, {
      method,
      headers: {
        origin: base,
        cookie: cookies[actor],
        ...(data !== undefined ? { "Content-Type": "application/json" } : {}),
      },
      ...(data !== undefined ? { body: JSON.stringify(data) } : {}),
    });
  }
  async function json(path: string, actor = 0, method = "GET", data?: unknown) {
    const r = await call(path, actor, method, data),
      v = await r.json();
    assert.equal(r.status, 200, JSON.stringify(v));
    return v;
  }
  const q = `q=${prefix}`;
  const first = await json("/api/management/bookings?" + q);
  assert.equal(first.items.length, 50);
  assert.equal(first.total, 125);
  for (const row of first.items) {
    for (const field of [
      "customerPhone",
      "customerEmail",
      "pickup",
      "containerNumber",
      "requestedStart",
      "photos",
      "internalNotes",
    ])
      assert(!(field in row), "Compact booking list leaked " + field);
  }
  const drivers = await json("/api/management/drivers?" + q);
  assert.equal(drivers.items.length, 50);
  assert.equal(drivers.total, 112);
  const driverIds: string[] = [];
  for (let page = 1; page <= 3; page++) {
    const r = await json(`/api/management/drivers?${q}&page=${page}`);
    driverIds.push(...r.items.map((d: { id: string }) => d.id));
    assert.equal(r.items.length, page < 3 ? 50 : 12);
    for (const row of r.items) {
      assert(!("capabilities" in row));
      assert(!("personalIdLast4" in row));
      assert(!("vehicleDescription" in row));
    }
  }
  assert.equal(new Set(driverIds).size, 112);
  for (const [i, state] of [
    [1, "inactive"],
    [2, "PENDING"],
    [3, "BUSY"],
    [4, "restDay"],
  ] as const) {
    const r = await json(
      "/api/management/drivers?q=" + encodeURIComponent(driverUsers[i].email),
    );
    assert.equal(r.items[0].operationalState, state);
  }
  const detail = await json("/api/management/bookings/" + bookings[0].id);
  assert.equal(detail.containerNumber, "OLDER-" + prefix);
  assert.equal(detail.customerPhone, bookings[0].customerPhone);
  assert.equal(
    (
      await call(
        `/api/management/drivers/${extraDrivers[0].id}/archive`,
        1,
        "PATCH",
        { confirmed: true, archived: true },
      )
    ).status,
    403,
  );
  assert.equal(
    (
      await call(
        `/api/management/bookings/${bookings[0].id}/archive`,
        1,
        "POST",
        { version: 0, confirmed: true, archived: true },
      )
    ).status,
    403,
  );
  for (const actor of [0, 1]) {
    const r = await call(
      "/api/management/bookings/" + bookings[1].id + "/invoice",
      actor,
    );
    assert.equal(r.status, 200);
    assert.equal(r.headers.get("content-type"), "application/pdf");
  }
  const exported = await call(
    "/api/management/exports?dataset=bookings&format=csv&q=NO_MATCH&page=99",
  );
  assert.equal(exported.status, 200);
  const csv = await exported.text();
  assert(csv.includes("OLDER-" + prefix));
  for (const b of bookings) assert(csv.includes(b.reference));
  browser = await chromium.launch();
  await mkdir("/tmp/dispech-record-drawers-ui", { recursive: true });
  let rendered = 0;
  const languages = (
      process.env.RECORD_SMOKE ? ["en"] : ["en", "ka", "ru"]
    ) as ("en" | "ka" | "ru")[],
    widths = process.env.RECORD_SMOKE
      ? [1440, 390]
      : [1440, 1920, 1280, 1024, 768, 390];
  for (const actor of [0, 1])
    for (const language of languages)
      for (const theme of ["light", "dark"])
        for (const width of widths) {
          const context = await browser.newContext({
            viewport: { width, height: 1000 },
          });
          await context.addCookies([
            { name: "gat-locale", value: language, url: base },
          ]);
          await context.addInitScript(
            (mode) => localStorage.setItem("gatdispech-appearance", mode),
            theme,
          );
          await db.rateLimitBucket.updateMany({
            data: { resetAt: new Date(0) },
          });
          const login = await context.request.post(base + "/api/auth/login", {
            headers: { origin: base },
            data: { email: users[actor].email, password, area: "management" },
          });
          assert.equal(login.status(), 200);
          const page = await context.newPage(),
            errors: string[] = [];
          page.on("pageerror", (e) => errors.push(e.message));
          const t = translator(language);
          for (const kind of ["bookings", "drivers"] as const) {
            await page.goto(`${base}/management/${kind}?${q}`);
            await page.waitForSelector(".compact-record-table");
            await page.waitForTimeout(100);
            if (width === 390 && kind === "drivers")
              assert(
                (await page.locator("input[type=search]").boundingBox())!
                  .width > 200,
                "Mobile universal search must remain usable",
              );

            assert.equal(
              await page.locator("html").getAttribute("data-theme"),
              theme,
            );
            assert.equal(
              await page.locator(".compact-record-table thead th").count(),
              kind === "bookings" ? 5 : 4,
            );
            assert.equal(
              await page.locator(".compact-record-table tbody tr").count(),
              50,
            );
            assert(
              await page.evaluate(
                () => document.documentElement.scrollWidth <= window.innerWidth,
              ),
            );
            assert(
              await page
                .locator(".compact-record-wrap")
                .evaluate((e) => e.scrollWidth <= e.clientWidth + 1),
            );
            const action = page
              .locator(".compact-record-table tbody tr")
              .first()
              .locator(".record-action-cell");
            await action
              .getByRole("link", { name: t("view"), exact: true })
              .waitFor();
            assert(
              await action
                .getByRole("link", { name: t("view"), exact: true })
                .isVisible(),
            );
            if (kind === "drivers" && actor === 1) {
              assert.equal(
                await action
                  .getByRole("link", { name: t("edit"), exact: true })
                  .count(),
                0,
              );
              assert.equal(
                await action
                  .getByRole("button", { name: t("archive"), exact: true })
                  .count(),
                0,
              );
            }
            await action
              .getByRole("link", { name: t("view"), exact: true })
              .click();
            const drawer = page.locator("dialog.record-drawer");
            await drawer.waitFor({ state: "visible" });
            assert.equal(
              await drawer.evaluate((e) =>
                Math.round(e.getBoundingClientRect().right),
              ),
              width,
            );
            if (width === 390)
              assert.equal(
                await drawer.evaluate((e) =>
                  Math.round(e.getBoundingClientRect().width),
                ),
                width,
              );
            assert.equal(
              await drawer.getByRole("tab").count(),
              kind === "bookings" ? 4 : actor === 0 ? 6 : 5,
            );
            assert(await drawer.locator(".record-drawer-footer").isVisible());
            assert(
              await drawer.evaluate((e) => e.scrollWidth <= e.clientWidth + 1),
            );
            if (kind === "drivers" && actor === 1)
              assert.equal(
                await drawer
                  .getByRole("tab", { name: t("financialStatistics") })
                  .count(),
                0,
              );
            if (language === "en" && width === 1440) {
              await drawer.getByRole("tab").first().focus();
              await page.keyboard.press("ArrowRight");
              assert.equal(
                await drawer
                  .getByRole("tab")
                  .nth(1)
                  .getAttribute("aria-selected"),
                "true",
              );

              for (const tab of await drawer.getByRole("tab").all()) {
                await tab.click();
                await page.waitForTimeout(80);
                assert(
                  await drawer.evaluate(
                    (e) => e.scrollWidth <= e.clientWidth + 1,
                  ),
                );
                assert.equal(await tab.getAttribute("aria-selected"), "true");
              }
              if (actor === 1 && kind === "drivers")
                assert(
                  !(await drawer.innerText()).includes("Company commission"),
                );
            }
            await page.screenshot({
              path: `/tmp/dispech-record-drawers-ui/${actor}-${language}-${theme}-${width}-${kind}.png`,
              fullPage: true,
            });
            await drawer
              .getByRole("button", { name: t("closeDetails"), exact: true })
              .click();
            await drawer.waitFor({ state: "hidden" });
            assert(new URL(page.url()).searchParams.get("q") === prefix);
            if (language === "en")
              await page.screenshot({
                path: `/tmp/dispech-record-drawers-ui/list-${actor}-${theme}-${width}-${kind}.png`,
                fullPage: true,
              });
            if (
              actor === 0 &&
              language === "en" &&
              theme === "light" &&
              width === 1440
            ) {
              await page
                .locator(".compact-record-table tbody tr")
                .first()
                .locator("td")
                .first()
                .click();
              await drawer.waitFor({ state: "visible" });
              await page.keyboard.press("Escape");
              await drawer.waitFor({ state: "hidden" });
              await action
                .getByRole("link", { name: t("edit"), exact: true })
                .click();
              await drawer.waitFor({ state: "visible" });
              await drawer.locator(".record-editor").waitFor();
              const form = drawer
                .locator(
                  kind === "bookings"
                    ? "form:has([name=customerNote])"
                    : "form:has([name=vehicleDescription])",
                )
                .first();
              if (kind === "bookings") {
                await form
                  .locator("[name=customerNote]")
                  .fill("Updated drawer note " + prefix);
              } else {
                await form
                  .locator("[name=vehicleDescription]")
                  .fill("Updated drawer vehicle " + prefix);
              }
              let warnings = 0;
              page.once("dialog", async (dialog) => {
                warnings++;
                await dialog.dismiss();
              });
              await drawer
                .getByRole("button", { name: t("closeDetails"), exact: true })
                .click();
              assert.equal(
                warnings,
                1,
                "Closing a dirty editor must show a warning",
              );
              assert(await drawer.isVisible());
              page.once("dialog", (dialog) => dialog.dismiss());
              await page.evaluate(() => history.back());
              await page.waitForTimeout(250);
              assert(await drawer.isVisible());
              assert(new URL(page.url()).searchParams.has("detail"));
              assert.equal(
                await form
                  .locator(
                    kind === "bookings"
                      ? "[name=customerNote]"
                      : "[name=vehicleDescription]",
                  )
                  .inputValue(),
                kind === "bookings"
                  ? "Updated drawer note " + prefix
                  : "Updated drawer vehicle " + prefix,
                "Browser Back must preserve unsaved values",
              );
              await form
                .getByRole("button", { name: t("save"), exact: true })
                .click();
              await form
                .getByRole("status")
                .filter({ hasText: t("success") })
                .waitFor();
              await page.waitForTimeout(500);
              await drawer
                .getByRole("button", { name: t("backToDetails"), exact: true })
                .click();
              if (kind === "bookings") {
                await drawer
                  .getByRole("tab", {
                    name: t("generalInformation"),
                    exact: true,
                  })
                  .click();
                await drawer
                  .getByText("Updated drawer note " + prefix, { exact: true })
                  .waitFor();
              } else {
                await drawer
                  .getByRole("tab", {
                    name: t("vehicleCategoriesTab"),
                    exact: true,
                  })
                  .click();
                await drawer
                  .getByText("Updated drawer vehicle " + prefix, {
                    exact: true,
                  })
                  .waitFor();
              }
              await drawer
                .getByRole("button", { name: t("closeDetails"), exact: true })
                .click();
              await drawer.waitFor({ state: "hidden" });
            }
            assert.deepEqual(errors, []);
            rendered++;
          }
          await context.close();
        }
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
  });
  await context.addCookies([{ name: "gat-locale", value: "en", url: base }]);
  await db.rateLimitBucket.updateMany({ data: { resetAt: new Date(0) } });
  assert.equal(
    (
      await context.request.post(base + "/api/auth/login", {
        headers: { origin: base },
        data: { email: users[0].email, password, area: "management" },
      })
    ).status(),
    200,
  );
  const page = await context.newPage();
  for (const kind of ["bookings", "drivers"] as const) {
    const search =
      kind === "bookings" ? bookings[0].reference : driverUsers[0].email;
    await page.goto(
      base + "/management/" + kind + "?q=" + encodeURIComponent(search),
    );
    const archive = page
      .locator(".compact-record-table")
      .getByRole("button", { name: translator("en")("archive"), exact: true });
    await archive.click();
    const dialog = page.locator("dialog.record-confirmation[open]");
    await dialog
      .getByRole("button", { name: translator("en")("cancel"), exact: true })
      .click();
    assert.equal(
      await page.locator(".compact-record-table tbody tr").count(),
      1,
    );
    await archive.click();
    const response = page.waitForResponse(
      (r) =>
        r.url().endsWith("/archive") &&
        r.request().method() === (kind === "bookings" ? "POST" : "PATCH"),
    );
    await dialog
      .getByRole("button", { name: translator("en")("confirm"), exact: true })
      .click();
    assert.equal((await response).status(), 200);
    await page.locator(".compact-record-table").waitFor({ state: "detached" });
  }
  await page.goto(
    base +
      "/management/bookings?q=" +
      encodeURIComponent(bookings[1].reference),
  );
  const download = page.waitForEvent("download");
  await page
    .locator(".compact-record-table")
    .getByRole("button", { name: translator("en")("invoice"), exact: true })
    .click();
  assert((await download).suggestedFilename().endsWith(".pdf"));
  await context.close();
  console.log(
    `Compact lists and drawers: ${rendered} role/language/theme/viewport/page combinations passed; exact columns, no horizontal overflow, accessible actions/tabs, editing, unsaved protection, status separation, pagination, full exports and PDF permissions verified.`,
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
