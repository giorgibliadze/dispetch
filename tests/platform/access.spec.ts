import { Pool } from "pg";
import sharp from "sharp";
import {
  test,
  expect,
  request,
  type APIRequestContext,
} from "@playwright/test";
const base = process.env.PLATFORM_TEST_URL || "http://localhost:3101";
const password = "Test-Only-Passphrase-2026";
const origin = { Origin: base };
async function client() {
  return request.newContext({ baseURL: base, extraHTTPHeaders: origin });
}
async function login(
  api: APIRequestContext,
  email: string,
  area = "management",
) {
  const res = await api.post("/api/auth/login", {
    data: { email, password, area },
  });
  expect(res.status(), await res.text()).toBe(200);
}
const suffix = Date.now().toString();
const driverData = (n: number) => ({
  firstName: "Driver",
  lastName: String(n),
  phone: `+99555${suffix.slice(-6)}${n}`,
  email: `driver-${suffix}-${n}@test.invalid`,
  password,
  passwordConfirmation: password,
  vehicleDescription: "Transporter 2026",
  licensePlate: `TEST-${n}`,
  capacity: 4,
  terms: true,
});
const bookingData = {
  customerName: "Customer Test",
  customerPhone: "+995555123456",
  customerEmail: "customer@test.invalid",
  vehicle: "Toyota Corolla",
  vin: "",
  pickup: "Tbilisi",
  destination: "Batumi",
  transportationDate: "2027-01-22",
  customerNote: "Customer note",
};
test("full role boundaries, persistence, workflow and exact ledger", async () => {
  const guest = await client(),
    owner = await client(),
    dispatcher = await client(),
    a = await client(),
    b = await client();
  expect((await guest.get("/")).status()).toBe(200);
  for (const url of [
    "/api/management/bookings",
    "/api/management/finance",
    "/api/driver/bookings",
    "/api/auth/me",
  ])
    expect((await guest.get(url)).status()).toBe(401);
  expect((await guest.get("/api/workspace")).status()).toBe(403);
  const forged = await guest.post("/api/auth/register", {
    data: { ...driverData(3), role: "OWNER" },
  });
  expect(forged.status()).toBe(400);
  const publicResponse = await guest.post("/api/public/bookings", {
    data: bookingData,
  });
  expect(publicResponse.status(), await publicResponse.text()).toBe(200);
  const ref = (await publicResponse.json()).reference;
  expect(
    (
      await guest.post("/api/public/bookings", {
        data: { ...bookingData, amount: "9999" },
      })
    ).status(),
  ).toBe(400);
  for (const [api, n] of [
    [a, 1],
    [b, 2],
  ] as const) {
    const res = await api.post("/api/auth/register", { data: driverData(n) });
    expect(res.status(), await res.text()).toBe(200);
    expect((await api.get("/api/auth/me")).status()).toBe(200);
  }
  await login(owner, "owner@test.invalid");
  await login(dispatcher, "dispatcher@test.invalid");
  const profileA = await (await a.get("/api/driver/profile")).json(),
    profileB = await (await b.get("/api/driver/profile")).json();
  expect(profileA.approvalStatus).toBe("PENDING");
  const rows = await (
    await dispatcher.get(
      "/api/management/bookings?q=" + encodeURIComponent(ref),
    )
  ).json();
  expect(rows.items).toHaveLength(1);
  let booking = rows.items[0];
  expect(booking.status).toBe("IN_PROGRESS");
  expect(booking.assignedDriverId).toBeNull();
  // Synthetic priced legacy record. Actual pricing APIs and immutable snapshots
  // are exercised comprehensively in test:business.
  const connectionString =
    process.env.PLATFORM_TEST_DATABASE_URL ||
    "postgresql://dispech:dispech_local@localhost:35433/dispech_multirole_e2e";
  if (new URL(connectionString).pathname !== "/dispech_multirole_e2e")
    throw new Error("Use the isolated test database");
  const fixturePool = new Pool({ connectionString });
  try {
    await fixturePool.query(
      'UPDATE "Booking" SET "priceSnapshot"=10.00 WHERE id=$1',
      [booking.id],
    );
  } finally {
    await fixturePool.end();
  }

  const assign = () =>
    dispatcher.post(`/api/management/bookings/${booking.id}/assignment`, {
      data: {
        driverId: profileA.id,
        version: booking.version,
        confirmed: true,
      },
    });
  expect((await assign()).status()).toBe(409);
  expect(
    (
      await dispatcher.post(`/api/management/drivers/${profileA.id}/approval`, {
        data: { status: "APPROVED", reason: "Verified", confirmed: true },
      })
    ).status(),
  ).toBe(200);
  expect((await assign()).status()).toBe(200);
  expect((await a.get(`/api/driver/bookings/${booking.id}`)).status()).toBe(
    200,
  );
  expect((await b.get(`/api/driver/bookings/${booking.id}`)).status()).toBe(
    404,
  );
  expect((await a.get(`/api/management/drivers/${profileB.id}`)).status()).toBe(
    403,
  );
  expect(
    (
      await a.post(`/api/management/bookings/${booking.id}/status`, {
        data: { status: "COMPLETED", version: 1, confirmed: true },
      })
    ).status(),
  ).toBe(403);
  const own = await (await a.get(`/api/driver/bookings/${booking.id}`)).json();
  expect(own.internalNotes).toBeUndefined();
  expect(own.amount).toBeUndefined();
  for (const url of [
    "/api/management/finance",
    "/api/management/analytics",
    "/api/management/employees",
    "/api/management/audit",
  ])
    expect((await dispatcher.get(url)).status()).toBe(403);
  for (const url of [
    "/management/finance",
    "/management/analytics",
    "/management/users",
  ])
    expect((await dispatcher.get(url)).status()).toBe(403);
  expect((await dispatcher.get("/api/listings")).status()).toBe(401);
  expect((await dispatcher.get("/api/workspace")).status()).toBe(403);
  const operations = JSON.stringify(
    await (await dispatcher.get("/api/management/bookings")).json(),
  );
  expect(operations).not.toMatch(
    /"(?:price|amount|revenue|expenses|profit|transactions|passwordHash)"/,
  );
  const dash = await (await dispatcher.get("/api/management/dashboard")).json();
  expect(Object.keys(dash).sort()).toEqual(["bookings", "drivers"]);
  booking = await (
    await owner.get(`/api/management/bookings/${booking.id}`)
  ).json();
  expect(
    (
      await dispatcher.post(`/api/management/bookings/${booking.id}/status`, {
        data: {
          status: "CANCELLED",
          version: booking.version,
          confirmed: true,
          reason: "",
        },
      })
    ).status(),
  ).toBe(400);
  expect(
    (
      await dispatcher.post(`/api/management/bookings/${booking.id}/status`, {
        data: {
          status: "COMPLETED",
          version: booking.version,
          confirmed: true,
        },
      })
    ).status(),
  ).toBe(200);
  expect(
    (
      await dispatcher.post(`/api/management/bookings/${booking.id}/status`, {
        data: {
          status: "CANCELLED",
          version: booking.version,
          reason: "Stale write",
          confirmed: true,
        },
      })
    ).status(),
  ).toBe(409);
  booking = await (
    await owner.get(`/api/management/bookings/${booking.id}`)
  ).json();
  expect(booking.statusHistory.length).toBe(2);
  expect(booking.assignmentHistory.length).toBe(1);
  expect(booking.completionDate).toBeTruthy();
  expect(
    (
      await dispatcher.post(`/api/management/drivers/${profileA.id}/approval`, {
        data: { status: "SUSPENDED", reason: "Review", confirmed: true },
      })
    ).status(),
  ).toBe(200);
  const second = await (
    await owner.post("/api/management/bookings", {
      data: { ...bookingData, internalNotes: "Private" },
    })
  ).json();
  const secondBooking = await (
    await owner.get(`/api/management/bookings/${second.id}`)
  ).json();
  expect(
    (
      await owner.post(`/api/management/bookings/${second.id}/assignment`, {
        data: {
          driverId: profileA.id,
          version: secondBooking.version,
          confirmed: true,
        },
      })
    ).status(),
  ).toBe(409);
  for (const [amount, type] of [
    ["0.10", "REVENUE"],
    ["0.20", "REVENUE"],
    ["0.07", "ADDITIONAL_EXPENSE"],
  ]) {
    const res = await owner.post("/api/management/finance", {
      data: {
        bookingId: booking.id,
        amount,
        type,
        paymentStatus: "PAID",
        occurredAt: "2027-01-22",
        confirmed: true,
      },
    });
    expect(res.status(), await res.text()).toBe(200);
  }
  const ledger = await (
    await owner.get("/api/management/finance?from=2027-01-22&to=2027-01-22")
  ).json();
  expect(Number(ledger.totals.profit)).toBeGreaterThanOrEqual(0.23);
  expect(
    ledger.items.every(
      (row: { amount: unknown }) => typeof row.amount === "string",
    ),
  ).toBe(true);
  const privacy = await (
    await owner.get("/api/management/business-settings")
  ).json();
  expect(
    (
      await owner.patch("/api/management/business-settings", {
        data: {
          legalName: "Synthetic test company",
          invoiceLegalConfirmed: false,
          documentRetentionDays: 30,
          retentionPolicy:
            "Synthetic regression documents only, thirty-day retention.",
          version: privacy.version,
          confirmed: true,
        },
      })
    ).status(),
  ).toBe(200);
  const photograph = await sharp({
    create: { width: 32, height: 32, channels: 3, background: "#338899" },
  })
    .png()
    .toBuffer();
  const emp = await owner.post("/api/management/employees", {
    multipart: {
      payload: JSON.stringify({
        personalId: `00${suffix.slice(-9)}`,
        account: {
          firstName: "Restricted",
          lastName: "Dispatcher",
          email: `restricted-${suffix}@test.invalid`,
          phone: `+99554${suffix.slice(-7)}`,
          password,
          passwordConfirmation: password,
          permissions: ["DRIVER_READ"],
        },
      }),
      file: {
        name: "synthetic.png",
        mimeType: "image/png",
        buffer: photograph,
      },
    },
  });
  expect(emp.status(), await emp.text()).toBe(200);
  const employee = (await emp.json()).id;
  const limited = await client();
  await login(limited, `restricted-${suffix}@test.invalid`);
  expect((await limited.get("/api/management/bookings")).status()).toBe(403);
  const details = await (
    await limited.get(`/api/management/drivers/${profileA.id}`)
  ).json();
  expect(details.bookings).toEqual([]);
  expect(
    (
      await owner.patch(`/api/management/employees/${employee}`, {
        data: {
          firstName: "Restricted",
          lastName: "Dispatcher",
          email: `restricted-${suffix}@test.invalid`,
          phone: `+99554${suffix.slice(-7)}`,
          permissions: ["DRIVER_READ"],
          isActive: false,
          confirmed: true,
        },
      })
    ).status(),
  ).toBe(200);
  expect((await limited.get("/api/auth/me")).status()).toBe(401);
  const noOrigin = await request.newContext({ baseURL: base });
  expect(
    (
      await noOrigin.post("/api/public/bookings", { data: bookingData })
    ).status(),
  ).toBe(403);
  expect((await a.post("/api/auth/logout", { data: {} })).status()).toBe(200);
  expect((await a.get("/api/driver/bookings")).status()).toBe(401);
  await login(a, driverData(1).email, "driver");
  expect((await a.get(`/api/driver/bookings/${booking.id}`)).status()).toBe(
    200,
  );
  for (const api of [guest, owner, dispatcher, a, b, limited, noOrigin])
    await api.dispose();
});
test("recovery tokens are single use, sessions revoke, archive persists and owner bootstrap refuses a second owner", async () => {
  const { Pool } = await import("pg");
  const pool = new Pool({
    connectionString:
      process.env.PLATFORM_TEST_DATABASE_URL ||
      "postgresql://dispech:dispech_local@localhost:35433/dispech_multirole_e2e",
  });
  const api = await client(),
    owner = await client();
  const data = driverData(9);
  data.email = `recovery-${Date.now()}@test.invalid`;
  try {
    expect((await api.post("/api/auth/register", { data })).status()).toBe(200);
    const original = await api.storageState();
    const originalCookie = original.cookies.find((cookie) =>
      cookie.name.endsWith("gat-session"),
    );
    expect(originalCookie?.httpOnly).toBe(true);
    expect(originalCookie?.secure).toBe(true);
    const res = await api.post("/api/auth/forgot-password", {
      data: { email: data.email, area: "driver" },
    });
    expect(await res.json()).toEqual({ ok: true, message: "RECOVERY_QUEUED" });
    const mail = await pool.query(
      'SELECT text FROM "EmailOutbox" WHERE recipient=$1 ORDER BY "createdAt" DESC LIMIT 1',
      [data.email],
    );
    const url = new URL(mail.rows[0].text.match(/https?:\/\/\S+/)[0]);
    const token = url.searchParams.get("token");
    expect(token).toBeTruthy();
    const reset = {
      token,
      password: "Replacement-Passphrase-2026",
      passwordConfirmation: "Replacement-Passphrase-2026",
    };
    expect(
      (await api.post("/api/auth/reset-password", { data: reset })).status(),
    ).toBe(200);
    expect((await api.get("/api/auth/me")).status()).toBe(401);
    expect(
      (await api.post("/api/auth/reset-password", { data: reset })).status(),
    ).toBe(400);
    const hash = (
      await pool.query('SELECT "passwordHash" FROM "User" WHERE email=$1', [
        data.email,
      ])
    ).rows[0].passwordHash;
    expect(hash).toMatch(/^scrypt\$/);
    expect(hash).not.toContain(reset.password);
    const tokenHash = (
      await pool.query(
        'SELECT p."tokenHash" FROM "PasswordReset" p JOIN "User" u ON p."userId"=u.id WHERE u.email=$1',
        [data.email],
      )
    ).rows[0].tokenHash;
    expect(tokenHash).not.toBe(token);
    await login(owner, "owner@test.invalid");
    const created = await (
      await owner.post("/api/management/bookings", {
        data: { ...bookingData, internalNotes: "" },
      })
    ).json();
    expect(
      (
        await owner.post(`/api/management/bookings/${created.id}/archive`, {
          data: { version: 0, archived: true, confirmed: true },
        })
      ).status(),
    ).toBe(200);
    const persisted = await (
      await owner.get(`/api/management/bookings/${created.id}`)
    ).json();
    expect(persisted.archivedAt).toBeTruthy();
    expect(
      (
        await pool.query(
          'SELECT count(*)::int AS count FROM "Booking" WHERE id=$1',
          [created.id],
        )
      ).rows[0].count,
    ).toBe(1);
    expect((await owner.get("/api/management/analytics")).status()).toBe(200);
    expect((await owner.get("/api/management/audit")).status()).toBe(200);
  } finally {
    await api.dispose();
    await owner.dispose();
    await pool.end();
  }
});

test("owner bootstrap cannot create a second owner", async () => {
  const { spawnSync } = await import("node:child_process");
  const result = spawnSync(
    "node_modules/.bin/tsx",
    ["scripts/bootstrap-owner.ts"],
    {
      cwd: process.cwd(),
      env: {
        ...process.env,
        DATABASE_URL:
          process.env.PLATFORM_TEST_DATABASE_URL ||
          "postgresql://dispech:dispech_local@localhost:35433/dispech_multirole_e2e",
        OWNER_BOOTSTRAP_EMAIL: "second-owner@test.invalid",
        OWNER_BOOTSTRAP_PHONE: "+995555100099",
        OWNER_BOOTSTRAP_PASSWORD: "Test-Only-Passphrase-2026",
      },
      encoding: "utf8",
    },
  );
  expect(result.status).toBe(1);
  expect(result.stderr).toContain("Owner bootstrap failed");
});

test("authentication rate limiting is enforced per account", async () => {
  const api = await client();
  try {
    let status = 0;
    const email = `limited-${Date.now()}@test.invalid`;
    for (let i = 0; i < 11; i++) {
      status = (
        await api.post("/api/auth/login", {
          data: {
            email,
            password,
            area: "driver",
          },
        })
      ).status();
    }
    expect(status).toBe(429);
  } finally {
    await api.dispose();
  }
});
