import { spawn } from "node:child_process";
import { once } from "node:events";
import { randomUUID, randomBytes } from "node:crypto";
import { readFile, mkdir } from "node:fs/promises";
import { Readable } from "node:stream";
import assert from "node:assert/strict";
import { chromium } from "@playwright/test";
import ExcelJS from "exceljs";
import { db } from "../src/lib/db";
import { hashPassword } from "../src/server/platform/passwords";
import { translator } from "../src/lib/platform-i18n";
if (
  new URL(process.env.DATABASE_URL ?? "").pathname !==
  "/dispech_booking_list_e2e"
)
  throw Error("Use isolated dispech_booking_list_e2e only");
const prefix = randomUUID().slice(0, 8),
  password = randomBytes(24).toString("base64url"),
  base = "http://localhost:3116";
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
  const service = await db.service.findUniqueOrThrow({
    where: { code: "TRANSPORT" },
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
  server = spawn(
    process.execPath,
    ["node_modules/next/dist/bin/next", "start", "-p", "3116"],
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
  const query = `q=${prefix}`,
    allIds: string[] = [];
  const expected = await db.booking.findMany({
    where: { customerName: { contains: prefix }, archivedAt: null },
    orderBy: [{ createdAt: "desc" }, { id: "asc" }],
    select: { id: true },
  });
  for (let page = 1; page <= 3; page++) {
    const r = await json(`/api/management/bookings?${query}&page=${page}`);
    assert.equal(r.total, 125);
    assert.equal(r.pageSize, 50);
    assert.equal(r.items.length, page < 3 ? 50 : 25);
    assert.deepEqual(
      r.items.map((b: { id: string }) => b.id),
      expected.slice((page - 1) * 50, page * 50).map((b) => b.id),
    );
    allIds.push(...r.items.map((b: { id: string }) => b.id));
  }
  assert.equal(new Set(allIds).size, 125);
  assert.deepEqual(
    allIds,
    expected.map((b) => b.id),
  );
  const defaultPage = await json("/api/management/bookings"),
    defaultExpected = await db.booking.findMany({
      where: { archivedAt: null },
      orderBy: [{ createdAt: "desc" }, { id: "asc" }],
      take: 50,
      select: { id: true },
    });
  assert.equal(defaultPage.items.length, 50);
  assert.deepEqual(
    defaultPage.items.map((b: { id: string }) => b.id),
    defaultExpected.map((b) => b.id),
  );
  for (const term of [
    bookings[0].reference,
    bookings[0].customerName,
    bookings[0].customerPhone,
    bookings[0].model,
    bookings[0].containerNumber,
  ]) {
    const r = await json(
      "/api/management/bookings?q=" + encodeURIComponent(term),
    );
    assert(
      r.items.some((b: { id: string }) => b.id === bookings[0].id),
      "Search finds older record: " + term,
    );
  }
  for (const status of statuses) {
    const r = await json(`/api/management/bookings?${query}&status=${status}`);
    assert.equal(
      r.total,
      bookings.slice(0, 125).filter((b) => b.status === status).length,
    );
    assert(r.items.every((b: { status: string }) => b.status === status));
  }
  for (const sort of ["oldest", "priceAsc", "priceDesc"] as const) {
    const r = await json(`/api/management/bookings?${query}&sort=${sort}`),
      order =
        sort === "oldest"
          ? { createdAt: "asc" as const }
          : {
              priceSnapshot:
                sort === "priceAsc" ? ("asc" as const) : ("desc" as const),
            };
    const e = await db.booking.findMany({
      where: { customerName: { contains: prefix }, archivedAt: null },
      orderBy: [order, { id: "asc" }],
      take: 50,
      select: { id: true },
    });
    assert.deepEqual(
      r.items.map((b: { id: string }) => b.id),
      e.map((b) => b.id),
    );
  }
  const drilldown = `driverId=${users[2].driverProfile!.id}&vehicleCategoryId=${category.id}&serviceId=${service.id}&createdFrom=2026-01-10&createdTo=2026-01-10`;
  assert.equal(
    (await json("/api/management/bookings?" + drilldown)).total,
    125,
  );
  assert.equal(
    (await json(`/api/management/bookings?${query}&archived=all`)).total,
    137,
  );
  // Exercise more than one export batch without changing the 125-row active pagination cohort.
  await db.booking.createMany({
    data: Array.from({ length: 1001 }, () => ({
      id: randomUUID(),
      reference: "BULK-" + randomUUID(),
      customerName: "Synthetic archived export fixture",
      customerPhone: "555999111",
      vehicle: "Synthetic bulk vehicle",
      pickup: "Synthetic origin",
      destination: "Synthetic destination",
      transportationDate: new Date("2025-01-15"),
      createdAt: new Date("2025-01-10"),
      status: "CANCELLED" as const,
      archivedAt: new Date("2025-02-01"),
    })),
  });
  const refs = await db.booking.findMany({ select: { reference: true } }),
    refSet = new Set(refs.map((r) => r.reference));
  for (const format of ["csv", "xlsx"]) {
    const r = await call(
      `/api/management/exports?dataset=bookings&format=${format}&page=3&q=nonexistent&status=CANCELLED&archived=active&sort=priceDesc`,
    );
    assert.equal(r.status, 200);
    const buffer = Buffer.from(await r.arrayBuffer()),
      book = new ExcelJS.Workbook();
    if (format === "xlsx") await book.xlsx.load(buffer.buffer);
    else await book.csv.read(Readable.from([buffer]));
    const sheet = book.worksheets[0];
    assert.equal(sheet.rowCount - 1, refSet.size);
    const actual = new Set<string>();
    sheet.eachRow((row, n) => {
      if (n > 1) actual.add(String(row.getCell(1).value));
    });
    assert.deepEqual(actual, refSet);
    assert.equal(sheet.getRow(1).getCell(14).text, "Archived");
    const archivedRow = sheet.findRow(
      sheet.getColumn(1).values.findIndex((v) => v === bookings[136].reference),
    );
    assert(archivedRow?.getCell(14).text === "YES");
    const audit = await db.auditLog.findFirstOrThrow({
      where: {
        actorId: users[0].id,
        resourceType: "bookings",
        action: "BUSINESS_DATA_EXPORTED",
      },
      orderBy: { createdAt: "desc" },
    });
    assert.equal((audit.metadata as { count: number }).count, refs.length);
    assert.equal((audit.metadata as { scope: string }).scope, "all");
  }
  assert.equal(
    (await call("/api/management/exports?dataset=bookings&format=csv", 1))
      .status,
    403,
  );
  console.log(
    "137-booking database checks passed: 50/50/25 pages, stable full coverage, old-record search, all-record sorting/status, drill-downs, complete CSV/XLSX including archives and export audit/role denial.",
  );
  // Preserve create, view, edit, invoice and archive paths for both roles without touching financial rules.
  for (const actor of [0, 1]) {
    const input = {
      customerName: `New ${prefix} ${actor}`,
      customerPhone: "555333222",
      vehicle: "Synthetic vehicle",
      pickup: "Synthetic origin",
      destination: "Synthetic destination",
      transportationDate: "2027-01-01",
      internalNotes: "Synthetic note",
      idempotencyKey: randomUUID(),
    };
    const created = await json(
      "/api/management/bookings",
      actor,
      "POST",
      input,
    );
    const row = await json("/api/management/bookings/" + created.id, actor);
    assert.equal(row.customerName, input.customerName);
    const { idempotencyKey, ...edit } = input;
    void idempotencyKey;
    await json("/api/management/bookings/" + created.id, actor, "PATCH", {
      ...edit,
      customerNote: "Updated",
      version: row.version,
    });
  }
  for (const actor of [0, 1]) {
    const r = await call(
      `/api/management/bookings/${bookings[1].id}/invoice`,
      actor,
    );
    assert.equal(r.status, 200);
    assert.equal(
      Buffer.from(await r.arrayBuffer())
        .subarray(0, 4)
        .toString(),
      "%PDF",
    );
  }
  assert.equal(
    (
      await call(
        `/api/management/bookings/${bookings[3].id}/archive`,
        1,
        "POST",
        { version: 0, confirmed: true, archived: true },
      )
    ).status,
    403,
  );
  await json(`/api/management/bookings/${bookings[3].id}/archive`, 0, "POST", {
    version: 0,
    confirmed: true,
    archived: true,
  });
  console.log(
    "Existing booking actions passed for OWNER/DISPATCHER, with OWNER-only archival and PDF access for both roles.",
  );
  browser = await chromium.launch();
  await mkdir("/tmp/dispech-booking-list-ui", { recursive: true });
  let rendered = 0;
  for (const actor of [0, 1])
    for (const language of ["ka", "en", "ru"] as const)
      for (const theme of ["light", "dark"])
        for (const width of [390, 820, 1440]) {
          const context = await browser.newContext({
            viewport: { width, height: 900 },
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
          await page.goto(base + `/management/bookings?${query}&page=2`, {
            waitUntil: "networkidle",
          });
          const root = page.locator(".management-ui");
          assert.equal(await root.locator("tbody tr").count(), 50);
          assert.equal(await root.getByRole("combobox").count(), 1);
          assert.equal(await root.locator('input[type="search"]').count(), 1);
          assert.equal(await root.locator('input[type="date"]').count(), 0);
          assert.equal(
            await page.evaluate(
              () => document.documentElement.scrollWidth <= innerWidth + 1,
            ),
            true,
          );
          assert.equal(
            await root.locator('a[href="/management/bookings/new"]').count(),
            1,
          );
          assert.equal(
            await root
              .getByRole("button", {
                name: translator(language)("exportAllBookings") + " CSV",
                exact: true,
              })
              .count(),
            actor === 0 ? 1 : 0,
          );
          if (
            actor === 0 &&
            language === "en" &&
            theme === "light" &&
            width === 1440
          ) {
            await root
              .getByRole("link", { name: "Page 3", exact: true })
              .click();
            await page.waitForURL(
              (u) =>
                u.searchParams.get("page") === "3" &&
                u.searchParams.get("q") === prefix,
            );
            assert.equal(await root.locator("tbody tr").count(), 26);
            assert.match(
              await root.locator(".booking-pagination p").innerText(),
              /101–126\s+of\s+126/,
            );
            await root
              .locator(".booking-pagination")
              .getByRole("link", {
                name: translator(language)("previous"),
                exact: true,
              })
              .click();
            await page.waitForURL((u) => u.searchParams.get("page") === "2");
            assert.equal(new URL(page.url()).searchParams.get("q"), prefix);
            await root
              .locator(".booking-pagination")
              .getByRole("link", {
                name: translator(language)("next"),
                exact: true,
              })
              .click();
            await page.waitForURL((u) => u.searchParams.get("page") === "3");
            await page.goto(base + `/management/bookings?${drilldown}&page=3`, {
              waitUntil: "networkidle",
            });
            const search = root.locator('input[name="q"]');
            await search.fill(bookings[0].model);
            await search.press("Enter");
            await page.waitForURL(
              (u) =>
                u.searchParams.get("q") === bookings[0].model &&
                !u.searchParams.has("page"),
            );
            assert.equal(
              new URL(page.url()).searchParams.get("driverId"),
              users[2].driverProfile!.id,
            );
            await root.locator("tbody tr").first().waitFor();
            assert.equal(await root.locator("tbody tr").count(), 1);
            await page.goto(base + `/management/bookings?${query}&page=2`, {
              waitUntil: "networkidle",
            });
            await root.locator('.booking-sort [role="combobox"]').click();
            await page
              .getByRole("option", {
                name: translator(language)("priceAsc"),
                exact: true,
              })
              .click();
            await page.waitForURL(
              (u) =>
                u.searchParams.get("sort") === "priceAsc" &&
                !u.searchParams.has("page"),
            );
            await page.goto(base + `/management/bookings?${query}&page=2`, {
              waitUntil: "networkidle",
            });
            await root
              .locator(".mg-tabs a")
              .filter({ hasText: translator(language)("COMPLETED") })
              .click();
            await page.waitForURL(
              (u) =>
                u.searchParams.get("status") === "COMPLETED" &&
                !u.searchParams.has("page"),
            );
          }
          if (language === "en" && theme === "light" && width === 1440) {
            const pendingDownload = page.waitForEvent("download");
            if (actor === 0)
              await root
                .getByRole("button", {
                  name: translator(language)("exportAllBookings") + " CSV",
                  exact: true,
                })
                .click();
            else
              await root
                .getByRole("button", {
                  name: translator(language)("invoice"),
                  exact: true,
                })
                .first()
                .click();
            const download = await pendingDownload,
              path = await download.path();
            assert(path);
            const content = await readFile(path);
            if (actor === 0) {
              const workbook = new ExcelJS.Workbook();
              await workbook.csv.read(Readable.from([content]));
              assert.equal(
                workbook.worksheets[0].rowCount - 1,
                await db.booking.count(),
              );
              assert(content.toString().includes(bookings[136].reference));
            } else assert.equal(content.subarray(0, 4).toString(), "%PDF");
          }
          if (language === "en" && (width === 390 || width === 1440))
            await page.screenshot({
              path: `/tmp/dispech-booking-list-ui/${actor === 0 ? "owner" : "dispatcher"}-${theme}-${width}.png`,
              fullPage: true,
            });
          assert.deepEqual(errors, []);
          await context.close();
          rendered++;
        }
  console.log(
    `Rendered booking toolbar/table checks passed: ${rendered} role/language/theme/viewport combinations.`,
  );
} catch (error) {
  console.error(
    error instanceof Error ? error.message : "Booking list test failed",
  );
  process.exitCode = 1;
} finally {
  await browser?.close();
  if (server && server.exitCode === null) {
    const ended = once(server, "exit");
    server.kill();
    await ended;
  }
  await db.$disconnect();
}
