import sharp from "sharp";
import { test, expect, request } from "@playwright/test";
import { Pool } from "pg";
import { randomUUID } from "node:crypto";

const base = process.env.PLATFORM_TEST_URL || "http://localhost:3101";
const connectionString =
  process.env.PLATFORM_TEST_DATABASE_URL ||
  "postgresql://dispech:dispech_local@localhost:35433/dispech_multirole_e2e";
const password = "Test-Only-Passphrase-2026";
const origin = { Origin: base };
const stamp = Date.now().toString();

test.beforeEach(async () => {
  if (new URL(connectionString).pathname !== "/dispech_multirole_e2e")
    throw new Error("An isolated test database is required");
  const pool = new Pool({ connectionString });
  try {
    // Tests exercise the production limiter separately. Expire only isolated test
    // rate windows so repeated suite runs do not depend on a fifteen-minute wait.
    await pool.query(
      'UPDATE "RateLimitBucket" SET "resetAt"=NOW()-INTERVAL \'1 second\'',
    );
  } finally {
    await pool.end();
  }
});

test("open owner and dispatcher lists synchronize a committed registration without a manual reload", async ({
  browser,
}) => {
  if (new URL(connectionString).pathname !== "/dispech_multirole_e2e")
    throw new Error("An isolated test database is required");
  const pool = new Pool({ connectionString });
  const contexts = await Promise.all([
    browser.newContext(),
    browser.newContext(),
  ]);
  const guest = await request.newContext({
    baseURL: base,
    extraHTTPHeaders: origin,
  });
  try {
    const email = `persistence-${stamp}@test.invalid`;
    const pages = [];
    for (const [index, context] of contexts.entries()) {
      const login = await context.request.post(base + "/api/auth/login", {
        headers: origin,
        data: {
          email: index ? "dispatcher@test.invalid" : "owner@test.invalid",
          password,
          area: "management",
        },
      });
      expect(login.status(), await login.text()).toBe(200);
      const page = await context.newPage();
      await page.goto(base + "/management/drivers?q=" + email);
      await expect(page.locator("tbody tr")).toHaveCount(0);
      pages.push(page);
    }
    const response = await guest.post("/api/auth/register", {
      data: {
        firstName: "Persistence",
        lastName: stamp,
        email,
        phone: `+99559${stamp.slice(-7)}`,
        password,
        passwordConfirmation: password,
        vehicleDescription: "Persistence transporter",
        licensePlate: "PERSIST",
        capacity: 4,
        terms: true,
      },
    });
    expect(response.status(), await response.text()).toBe(200);
    const { rows } = await pool.query(
      'SELECT u.id, u.role, u."passwordHash", d.id AS "driverId", d."approvalStatus" FROM "User" u JOIN "Driver" d ON d."userId"=u.id WHERE u.email=$1',
      [email],
    );
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      role: "DRIVER",
      approvalStatus: "PENDING",
    });
    expect(rows[0].passwordHash).toMatch(/^scrypt\$/);
    expect((await guest.get("/api/driver/profile")).status()).toBe(200);
    for (const page of pages) {
      await expect(page.locator("tbody")).toContainText(stamp, {
        timeout: 20000,
      });
    }
    for (const page of pages)
      await page.goto(base + "/management/bookings?q=" + stamp);
    expect((await guest.post("/api/auth/logout", { data: {} })).status()).toBe(
      200,
    );
    const idempotencyKey = randomUUID();
    const payload = {
      idempotencyKey,
      customerName: `Public persistence ${stamp}`,
      customerPhone: "555004131",
      customerEmail: "customer@test.invalid",
      vehicle: "Toyota Yaris",
      pickup: "Tbilisi",
      destination: "Batumi",
      transportationDate: "2027-08-01",
      customerNote: "Persisted public note",
    };
    const receipt = await guest.post("/api/public/bookings", { data: payload });
    expect(receipt.status(), await receipt.text()).toBe(200);
    const retry = await guest.post("/api/public/bookings", { data: payload });
    expect(await retry.json()).toEqual(await receipt.json());
    const saved = await pool.query(
      'SELECT status, "assignedDriverId" FROM "Booking" WHERE "submissionKey"=$1',
      [idempotencyKey],
    );
    expect(saved.rows).toEqual([
      { status: "IN_PROGRESS", assignedDriverId: null },
    ]);
    for (const page of pages)
      await expect(page.locator("tbody")).toContainText(payload.customerName, {
        timeout: 20000,
      });
  } finally {
    await Promise.all(contexts.map((context) => context.close()));
    await guest.dispose();
    await pool.end();
  }
});

test("owner and dispatcher booking retries persist exactly once and reject conflicting key reuse", async () => {
  if (new URL(connectionString).pathname !== "/dispech_multirole_e2e")
    throw new Error("An isolated test database is required");
  const pool = new Pool({ connectionString });
  try {
    for (const email of ["owner@test.invalid", "dispatcher@test.invalid"]) {
      const api = await request.newContext({
        baseURL: base,
        extraHTTPHeaders: origin,
      });
      try {
        expect(
          (
            await api.post("/api/auth/login", {
              data: { email, password, area: "management" },
            })
          ).status(),
        ).toBe(200);
        const data = {
          idempotencyKey: randomUUID(),
          customerName: `Persistent ${stamp}`,
          customerPhone: "555004131",
          customerEmail: "customer@test.invalid",
          vehicle: "Toyota Yaris",
          vin: "",
          pickup: "Tbilisi",
          destination: "Batumi",
          transportationDate: "2027-08-01",
          customerNote: "Persisted note",
          internalNotes: "Operational note",
        };
        const responses = await Promise.all([
          api.post("/api/management/bookings", { data }),
          api.post("/api/management/bookings", { data }),
        ]);
        const results = [];
        for (const response of responses) {
          expect(response.status(), await response.text()).toBe(200);
          results.push(await response.json());
        }
        expect(results[0].id).toBe(results[1].id);
        const { rows } = await pool.query(
          'SELECT id, "createdById", "assignedDriverId", status FROM "Booking" WHERE "submissionKey"=$1',
          [data.idempotencyKey],
        );
        expect(rows).toHaveLength(1);
        expect(rows[0]).toMatchObject({
          id: results[0].id,
          status: "IN_PROGRESS",
          assignedDriverId: null,
        });
        expect(rows[0].createdById).toBeTruthy();
        expect(
          (
            await api.post("/api/management/bookings", {
              data: { ...data, destination: "Kutaisi" },
            })
          ).status(),
        ).toBe(409);
      } finally {
        await api.dispose();
      }
    }
  } finally {
    await pool.end();
  }
});

test("a lost booking response preserves form values and retries the committed record without duplication", async ({
  page,
  context,
}) => {
  await context.addCookies([{ name: "gat-locale", value: "en", url: base }]);
  expect(
    (
      await page.request.post(base + "/api/auth/login", {
        headers: origin,
        data: { email: "owner@test.invalid", password, area: "management" },
      })
    ).status(),
  ).toBe(200);
  const config = await (
    await page.request.get(base + "/api/management/business-settings")
  ).json();
  expect(
    (
      await page.request.patch(base + "/api/management/business-settings", {
        headers: origin,
        data: {
          legalName: "Synthetic test company",
          invoiceLegalConfirmed: false,
          documentRetentionDays: 30,
          retentionPolicy:
            "Synthetic regression documents only, thirty-day retention.",
          version: config.version,
          confirmed: true,
        },
      })
    ).status(),
  ).toBe(200);
  await page.goto(base + "/management/bookings/new");
  const flow = page.locator(".management-ui form.platform-form");
  await flow
    .locator('select[name="vehicleCategoryId"]')
    .selectOption({ index: 1 }, { force: true });
  await flow.locator('input[name="transportationDate"]').fill("2027-08-01");
  await flow.locator('input[name="preferredTime"]').fill("11:00");
  const values = {
    firstName: "Lost",
    lastName: `response ${stamp}`,
    customerPhone: "555004131",
    customerEmail: "customer@test.invalid",
    personalId: `00${stamp.slice(-9)}`,
    manufacturer: "Toyota",
    model: "Yaris",
    productionYear: "2025",
    pickup: "Tbilisi",
    destination: "Batumi",
  };
  for (const [name, value] of Object.entries(values))
    await flow.locator(`[name="${name}"]`).fill(value);
  await flow
    .getByLabel("Internal notes", { exact: true })
    .fill("Keep private values");
  const image = await sharp({
    create: { width: 32, height: 32, channels: 3, background: "#338899" },
  })
    .png()
    .toBuffer();
  await flow.locator('input[type="file"]').first().setInputFiles({
    name: "synthetic.png",
    mimeType: "image/png",
    buffer: image,
  });
  await flow.locator('input[name="privacyAccepted"]').check();
  await flow.getByRole("button", { name: "Save changes", exact: true }).click();
  let attempts = 0,
    submissionKey = "",
    reference = "";
  await page.route("**/api/management/bookings/intake", async (route) => {
    if (route.request().method() !== "POST") return route.continue();
    attempts++;
    const body = route.request().postDataBuffer()!;
    const form = await new Response(new Uint8Array(body), {
      headers: { "content-type": route.request().headers()["content-type"] },
    }).formData();
    const payload = JSON.parse(String(form.get("payload")));
    if (attempts === 1) submissionKey = payload.idempotencyKey;
    else expect(payload.idempotencyKey).toBe(submissionKey);
    const response = await route.fetch();
    expect(response.status(), await response.text()).toBe(200);
    const result = await response.json();
    if (attempts === 1) {
      reference = result.reference;
      await route.fulfill({ status: 503, json: { error: "SERVER_ERROR" } });
    } else {
      expect(result.reference).toBe(reference);
      await route.fulfill({ response });
    }
  });
  await flow
    .locator("dialog[open] .primary")
    .evaluate((button: HTMLButtonElement) => {
      button.click();
      button.click();
    });
  await expect(flow.getByRole("alert")).toBeVisible();
  expect(attempts).toBe(1);
  for (const [name, value] of Object.entries(values))
    await expect(flow.locator(`[name="${name}"]`)).toHaveValue(value);
  await expect(flow.getByLabel("Internal notes", { exact: true })).toHaveValue(
    "Keep private values",
  );
  await flow.getByRole("button", { name: "Save changes", exact: true }).click();
  await flow.locator("dialog[open] .primary").click();
  await expect(page).toHaveURL(/\/management\/bookings\?q=/);
  expect(attempts).toBe(2);
  await expect(page.locator("tbody")).toContainText(`Lost response ${stamp}`);
  const pool = new Pool({ connectionString });
  try {
    const result = await pool.query(
      'SELECT id FROM "Booking" WHERE "submissionKey"=$1',
      [submissionKey],
    );
    expect(result.rowCount).toBe(1);
  } finally {
    await pool.end();
  }
});
