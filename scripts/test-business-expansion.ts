import { spawn } from "node:child_process";
import { once } from "node:events";
import { randomBytes, randomUUID } from "node:crypto";
import assert from "node:assert/strict";
import sharp from "sharp";
import { hashPassword } from "../src/server/platform/passwords";
const url = new URL(process.env.DATABASE_URL || "");
if (url.pathname !== "/dispech_business_expansion_e2e")
  throw new Error("Use the isolated business-expansion test database only");
const { db } = await import("../src/lib/db");
await db.rateLimitBucket.updateMany({ data: { resetAt: new Date(0) } });
const prefix = randomUUID(),
  password = randomBytes(24).toString("base64url"),
  key = randomBytes(32).toString("hex"),
  base = "http://localhost:3112";
const permissionList = [
  "BOOKING_READ",
  "BOOKING_WRITE",
  "BOOKING_ASSIGN",
  "BOOKING_STATUS",
  "DRIVER_READ",
  "DRIVER_WRITE",
  "DRIVER_REVIEW",
] as const;
const users = await Promise.all(
  (["OWNER", "DISPATCHER", "DRIVER", "DRIVER"] as const).map(async (role, i) =>
    db.user.create({
      data: {
        email: `${prefix}-${i}@test.invalid`,
        firstName: "Synthetic",
        lastName: `Test${i}`,
        phone: `+995${Date.now().toString().slice(-9)}${i}`,
        passwordHash: await hashPassword(password),
        role,
        permissions: role === "DISPATCHER" ? [...permissionList] : [],
        ...(role === "DRIVER"
          ? {
              driverProfile: {
                create: {
                  vehicleDescription: "Synthetic test vehicle",
                  licensePlate: "TEST-00",
                },
              },
            }
          : {}),
      },
      select: {
        id: true,
        email: true,
        driverProfile: { select: { id: true } },
      },
    }),
  ),
);
const startServer = () =>
  spawn(
    process.execPath,
    ["node_modules/next/dist/bin/next", "start", "-p", "3112"],
    {
      env: { ...process.env, APP_URL: base, DATA_PROTECTION_KEY: key },
      stdio: "ignore",
    },
  );
let server = startServer();
try {
  for (let i = 0; i < 100; i++) {
    try {
      const r = await fetch(base + "/management/login");
      if (r.ok) break;
    } catch {}
    await new Promise((r) => setTimeout(r, 300));
  }
  const cookies: string[] = [];
  for (const user of users) {
    const result = await fetch(base + "/api/auth/login", {
      method: "POST",
      headers: { origin: base, "Content-Type": "application/json" },
      body: JSON.stringify({
        email: user.email,
        password,
        area: user.driverProfile ? "driver" : "management",
      }),
    });
    assert.equal(result.status, 200, "Synthetic account login");
    cookies.push(result.headers.get("set-cookie")!.split(";")[0]);
  }
  async function call(
    path: string,
    actor: number | null,
    method = "GET",
    body?: unknown,
  ) {
    return fetch(base + path, {
      method,
      headers: {
        origin: base,
        ...(actor === null ? {} : { cookie: cookies[actor] }),
        ...(body instanceof FormData
          ? {}
          : { "Content-Type": "application/json" }),
      },
      body:
        body instanceof FormData
          ? body
          : body === undefined
            ? undefined
            : JSON.stringify(body),
    });
  }
  assert.equal(
    (await call("/api/management/business-settings", 1)).status,
    403,
  );
  assert.equal(
    (await call("/api/management/business-settings", 2)).status,
    403,
  );
  const current = await (
    await call("/api/management/business-settings", 0)
  ).json();
  const config = {
    legalName: "Synthetic Company",
    registrationNumber: "",
    legalAddress: "",
    invoiceLegalConfirmed: false,
    taxLabel: "",
    taxRate: "",
    documentRetentionDays: "",
    retentionPolicy: "",
    emergencyAlwaysAvailable: false,
    version: current.version,
    confirmed: true,
  };
  assert.equal(
    (await call("/api/management/business-settings", 0, "PATCH", config))
      .status,
    200,
  );
  const image = await sharp({
    create: { width: 40, height: 40, channels: 3, background: "#338899" },
  })
    .png()
    .toBuffer();
  function upload(targetId = users[2].driverProfile!.id, scope = "DRIVER") {
    const form = new FormData();
    form.set("scope", scope);
    form.set("targetId", targetId);
    form.set("kind", "IDENTITY_FRONT");
    form.set(
      "file",
      new Blob([new Uint8Array(image)], { type: "image/png" }),
      "synthetic.png",
    );
    return form;
  }
  assert.equal(
    (await call("/api/private-documents", 2, "POST", upload())).status,
    503,
    "No collection before retention configuration",
  );
  assert.equal(
    (
      await call("/api/management/business-settings", 0, "PATCH", {
        ...config,
        version: current.version + 1,
        documentRetentionDays: 30,
        retentionPolicy:
          "Synthetic testing only. Delete expired private document bytes after thirty days.",
      })
    ).status,
    200,
  );
  assert.equal(
    (await call("/api/private-documents", 3, "POST", upload())).status,
    403,
    "Driver cannot upload for another driver",
  );
  const uploaded = await call("/api/private-documents", 2, "POST", upload());
  assert.equal(uploaded.status, 200);
  const doc = (await uploaded.json()).document;
  const stored = await db.privateDocument.findUniqueOrThrow({
    where: { id: doc.id },
  });
  assert(stored.encryptedData);
  assert.notEqual(
    Buffer.from(stored.encryptedData).subarray(0, 4).toString(),
    "RIFF",
  );
  assert.equal(
    (await call(`/api/private-documents/${doc.id}`, null)).status,
    401,
  );
  assert.equal((await call(`/api/private-documents/${doc.id}`, 3)).status, 403);
  assert.equal((await call(`/api/private-documents/${doc.id}`, 1)).status, 200);
  assert.equal(
    (await call(`/api/private-documents/${doc.id}`, 2)).headers.get(
      "cache-control",
    ),
    "private, no-store",
  );
  assert.equal(
    (
      await call(`/api/private-documents/${doc.id}`, 2, "PATCH", {
        status: "APPROVED",
        reviewNote: "Synthetic",
        confirmed: true,
      })
    ).status,
    403,
  );
  assert.equal(
    (
      await call(`/api/private-documents/${doc.id}`, 1, "PATCH", {
        status: "APPROVED",
        reviewNote: "Synthetic",
        confirmed: true,
      })
    ).status,
    200,
  );
  assert.equal(
    (
      await call(
        `/api/management/drivers/${users[2].driverProfile!.id}`,
        1,
        "PATCH",
        {},
      )
    ).status,
    403,
    "Legacy DRIVER_WRITE cannot grant dispatcher edit",
  );
  const replacement = await call("/api/private-documents", 2, "POST", upload());
  assert.equal(replacement.status, 200);
  assert.equal(
    (await call(`/api/private-documents/${doc.id}`, 2)).status,
    404,
    "Replaced document is no longer delivered",
  );
  const employee = new FormData();
  employee.set(
    "payload",
    JSON.stringify({
      personalId: "00123456789",
      account: {
        firstName: "Synthetic",
        lastName: "Dispatcher",
        email: `${prefix}-new@test.invalid`,
        phone: `+995${Date.now().toString().slice(-9)}8`,
        password,
        passwordConfirmation: password,
      },
    }),
  );
  employee.set(
    "file",
    new Blob([new Uint8Array(image)], { type: "image/png" }),
    "synthetic.png",
  );
  assert.equal(
    (await call("/api/management/employees", 1, "POST", employee)).status,
    403,
  );
  const created = await call("/api/management/employees", 0, "POST", employee);
  assert.equal(created.status, 200);
  const createdUser = await db.user.findUniqueOrThrow({
    where: { id: (await created.json()).id },
    include: { dispatcherProfile: true },
  });
  assert.equal(createdUser.dispatcherProfile!.personalIdLast4, "6789");
  assert.notEqual(
    createdUser.dispatcherProfile!.personalIdCipher,
    "00123456789",
  );
  const dispatcherDoc = await db.privateDocument.findFirstOrThrow({
    where: { dispatcherId: createdUser.dispatcherProfile!.id },
  });
  assert.equal(
    (await call(`/api/private-documents/${dispatcherDoc.id}`, 1)).status,
    403,
    "Dispatcher identity documents are OWNER only",
  );
  const archive = await call(
    `/api/management/drivers/${users[2].driverProfile!.id}/archive`,
    0,
    "PATCH",
    { confirmed: true, archived: true },
  );
  assert.equal(archive.status, 200);
  assert.equal(
    (await call("/api/driver/profile", 2)).status,
    401,
    "Archival revokes driver sessions",
  );

  const historicalDocument = await db.privateDocument.findFirstOrThrow({
    where: { driverId: users[2].driverProfile!.id, replacedAt: null },
    select: { id: true },
  });
  assert.equal(
    (await call(`/api/private-documents/${historicalDocument.id}`, 0)).status,
    200,
    "Owner retains authorized access to unexpired historical driver documents after archival",
  );
  assert(
    (await db.auditLog.count({
      where: { action: "PRIVATE_DOCUMENT_VIEWED" },
    })) > 0,
  );
  console.log(
    "Phase 1 passed: actual logins, retention gate, encrypted uploads, ownership, review, replacement, legacy permission denial, owner dispatcher creation, private dispatcher documents, driver archival and session revocation. Synthetic data only.",
  );

  const category = await db.vehicleCategory.create({
    data: {
      slug: `test-${prefix.slice(0, 8)}`,
      nameKa: "ტესტი",
      nameEn: "Synthetic",
      nameRu: "Тест",
      descriptionKa: "ტესტი",
      descriptionEn: "Synthetic",
      descriptionRu: "Тест",
      vehicleTypesKa: "სედანი",
      vehicleTypesEn: "Sedan",
      vehicleTypesRu: "Седан",
      builtinImage: "/vehicles/small.svg",
      isActive: true,
    },
  });
  const driverId = users[3].driverProfile!.id;
  await db.driverProfile.update({
    where: { id: driverId },
    data: {
      approvalStatus: "APPROVED",
      availability: "AVAILABLE",
      publicListingAuthorized: true,
      publicConsent: true,
      publicReviewStatus: "PUBLISHED",
      publicReviewedAt: new Date(),
      categories: { create: { categoryId: category.id, enabled: true } },
    },
  });
  const service = await db.service.findUniqueOrThrow({
    where: { code: "TRANSPORT" },
  });
  assert.equal(
    (
      await call(`/api/management/drivers/${driverId}/capabilities`, 0, "PUT", {
        serviceId: service.id,
        transporterTypeId: "",
        vehicleTypes: ["SEDAN"],
        supportsNonDriving: true,
        supportsNonStarting: true,
        maxVehicles: 1,
        enabled: true,
        confirmed: true,
      })
    ).status,
    200,
  );
  const windows = Array.from({ length: 7 }, (_, weekday) => ({
    weekday,
    startMinute: 540,
    endMinute: 1080,
    enabled: true,
  }));
  assert.equal(
    (await call("/api/driver/schedule", 3, "PUT", { windows, confirmed: true }))
      .status,
    200,
  );
  assert.equal(
    (
      await call(`/api/management/drivers/${driverId}/schedule`, 1, "PUT", {
        windows,
        confirmed: true,
      })
    ).status,
    403,
  );
  const day = new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10);
  const calendar = await (
    await call(
      `/api/public/calendar?driverId=${driverId}&serviceId=${service.id}&from=${day}&days=1`,
      null,
    )
  ).json();
  assert.equal(calendar[0].state, "available");
  assert(calendar[0].slots.includes("09:00"));
  const rule = await db.servicePrice.create({
    data: { serviceId: service.id, categoryId: category.id, amount: "100.05" },
  });
  async function requestBooking(time: string) {
    const form = new FormData();
    form.set(
      "payload",
      JSON.stringify({
        idempotencyKey: randomUUID(),
        serviceId: service.id,
        vehicleCategoryId: category.id,
        transporterTypeId: "",
        preferredDriverId: driverId,
        transportationDate: day,
        preferredTime: time,
        firstName: "Synthetic",
        lastName: "Customer",
        customerPhone: "+995555009912",
        customerEmail: `${prefix}@test.invalid`,
        personalId: "00987654321",
        privacyAccepted: true,
        manufacturer: "Synthetic",
        model: "Test",
        productionYear: "2020",
        vehicleBodyType: "SEDAN",
        engineStarts: true,
        vehicleDrives: true,
        containerNumber: "",
        pickup: "Synthetic start",
        destination: "Synthetic end",
        customerNote: "Synthetic",
        routeKey: "",
        expectedPriceRuleId: rule.id,
        expectedPrice: "100.05",
      }),
    );
    form.set(
      "identity",
      new Blob([new Uint8Array(image)], { type: "image/png" }),
      "synthetic.png",
    );
    const r = await call("/api/public/business-bookings", null, "POST", form);
    assert.equal(
      r.status,
      200,
      "Extended public booking persists transactionally",
    );
    const receipt = await r.json();
    return db.booking.findUniqueOrThrow({
      where: { reference: receipt.reference },
    });
  }
  const [first, second] = [
    await requestBooking("09:00"),
    await requestBooking("09:00"),
  ];
  assert.equal(
    first.customerId,
    second.customerId,
    "Stable identity deduplicates customers",
  );
  assert.equal(first.priceSnapshot?.toFixed(2), "100.05");
  const pendingCalendar = await (
    await call(
      `/api/public/calendar?driverId=${driverId}&serviceId=${service.id}&from=${day}&days=1`,
      null,
    )
  ).json();
  assert(
    pendingCalendar[0].slots.includes("09:00"),
    "Pending requests do not reserve",
  );
  function assign(id: string) {
    return call(`/api/management/bookings/${id}/assignment`, 0, "POST", {
      driverId,
      version: 0,
      reason: "Synthetic",
      confirmed: true,
    });
  }
  const results = await Promise.all([assign(first.id), assign(second.id)]);
  assert.deepEqual(
    results.map((r) => r.status).sort(),
    [200, 409],
    "Concurrent confirmations cannot overlap",
  );
  const occupiedCalendar = await (
    await call(
      `/api/public/calendar?driverId=${driverId}&serviceId=${service.id}&from=${day}&days=1`,
      null,
    )
  ).json();
  assert.equal(occupiedCalendar[0].state, "partial");
  assert(!occupiedCalendar[0].slots.includes("09:00"));
  assert(
    !JSON.stringify(occupiedCalendar).includes("Synthetic"),
    "Calendar contains no customer details",
  );
  assert.equal(
    (
      await call("/api/driver/schedule", 3, "PUT", {
        windows: [],
        confirmed: true,
      })
    ).status,
    409,
    "Cannot hide confirmed booking with a rest day",
  );
  const unchanged = await db.customer.findUniqueOrThrow({
    where: { id: first.customerId! },
  });
  assert.equal(unchanged.firstName, "Synthetic");
  console.log(
    "Phase 2 passed: working hours, owner-only schedule access, eligible equipment, public calendar, extended booking with protected identity, pending-request policy, customer matching and concurrent assignment rejection.",
  );

  assert.equal((await call("/api/management/customers", 1)).status, 403);
  assert.equal(
    (await call("/api/management/exports?dataset=customers&format=csv", 1))
      .status,
    403,
  );
  assert.equal(
    (await call("/api/management/exports?dataset=bookings&format=xlsx", 3))
      .status,
    403,
  );
  const filtered = await (
    await call(
      `/api/management/bookings?customerId=${first.customerId}&minPrice=100&maxPrice=101&vehicleBodyType=SEDAN&sort=priceDesc`,
      1,
    )
  ).json();
  assert(filtered.items.length >= 2);
  assert(
    filtered.items.every(
      (b: { customerId: string }) => b.customerId === first.customerId,
    ),
  );
  assert(!JSON.stringify(filtered).includes("personalIdCipher"));
  assert(!JSON.stringify(filtered).includes("companyCommission"));
  const masked = await call(
    `/api/management/exports?dataset=customers&format=csv&q=${prefix}`,
    0,
  );
  assert.equal(masked.status, 200);
  const csv = await masked.text();
  assert(csv.includes("*******4321"));
  assert(!csv.includes("00987654321"));
  const xlsx = await call(
    "/api/management/exports?dataset=bookings&format=xlsx",
    0,
  );
  assert.equal(xlsx.status, 200);
  assert.equal(
    Buffer.from(await xlsx.arrayBuffer())
      .subarray(0, 2)
      .toString(),
    "PK",
  );
  assert.equal(
    (
      await call(
        "/api/management/exports?dataset=customers&format=xlsx",
        0,
        "POST",
        { confirmed: false },
      )
    ).status,
    400,
  );
  const full = await call(
    `/api/management/exports?dataset=customers&format=csv&q=${prefix}`,
    0,
    "POST",
    { confirmed: true },
  );
  assert.equal(full.status, 200);
  assert((await full.text()).includes("00987654321"));
  assert(
    (await db.auditLog.count({
      where: { actorId: users[0].id, action: "SENSITIVE_CUSTOMER_EXPORT" },
    })) > 0,
  );
  const customer = await db.customer.findUniqueOrThrow({
    where: { id: first.customerId! },
  });
  assert.equal(
    (
      await call(`/api/management/customers/${customer.id}`, 0, "PATCH", {
        firstName: "Verified",
        lastName: "Customer",
        phone: customer.phone,
        email: "",
        archived: false,
        version: customer.version,
        confirmed: true,
      })
    ).status,
    200,
  );
  await requestBooking("13:00");
  assert.equal(
    (await db.customer.findUniqueOrThrow({ where: { id: customer.id } }))
      .firstName,
    "Verified",
    "Guest submission cannot overwrite verified identity",
  );
  console.log(
    "Phase 3 passed: operational filtering without finance/identity leakage, OWNER-only masked CSV/XLSX, confirmed sensitive export with audit, persistent customer matching and verified-record protection.",
  );

  const confirmed = await db.booking.findFirstOrThrow({
    where: { id: { in: [first.id, second.id] }, assignedDriverId: driverId },
  });
  assert.equal(
    (
      await call(`/api/management/bookings/${confirmed.id}/status`, 1, "POST", {
        status: "COMPLETED",
        version: confirmed.version,
        reason: "Synthetic completion",
        confirmed: true,
      })
    ).status,
    200,
  );
  const completed = await db.booking.findUniqueOrThrow({
    where: { id: confirmed.id },
  });
  assert.equal(
    (
      await call(`/api/management/bookings/${confirmed.id}/status`, 1, "POST", {
        status: "COMPLETED",
        version: completed.version,
        reason: "Synthetic repeated completion",
        confirmed: true,
      })
    ).status,
    200,
  );
  const snapshot = await db.bookingFinance.findUniqueOrThrow({
    where: { bookingId: completed.id },
  });
  assert.equal(snapshot.grossAmount.toFixed(2), "100.05");
  assert.equal(snapshot.companyCommission.toFixed(2), "15.01");
  assert.equal(snapshot.driverPayout.toFixed(2), "85.04");
  assert.equal(
    await db.financialTransaction.count({
      where: { bookingId: completed.id, ledgerKey: { not: null } },
    }),
    2,
    "Repeated completion cannot duplicate ledger entries",
  );
  assert.equal((await call("/api/management/earned-finance", 1)).status, 403);
  assert.equal((await call("/api/management/prices", 1)).status, 403);
  const earned = await (
    await call(`/api/management/earned-finance?driverId=${driverId}`, 0)
  ).json();
  assert.equal(earned.totals.completedGross, "100.05");
  assert.equal(earned.totals.outstandingCustomers, "0.00");
  assert.equal(earned.totals.outstandingDrivers, "85.04");
  assert.equal(
    (
      await call("/api/management/prices", 0, "POST", {
        id: rule.id,
        serviceId: service.id,
        categoryId: category.id,
        transporterTypeId: "",
        routeKey: "",
        amount: "200.10",
        currency: "GEL",
        isActive: true,
        version: 0,
        confirmed: true,
      })
    ).status,
    200,
  );
  assert.equal(
    (
      await db.booking.findUniqueOrThrow({ where: { id: completed.id } })
    ).priceSnapshot?.toFixed(2),
    "100.05",
    "Rule changes cannot alter booking snapshots",
  );
  assert.equal(
    (await call(`/api/management/bookings/${completed.id}/invoice`, 1)).status,
    503,
    "Invoice requires owner-confirmed legal details",
  );
  const legal = await (
    await call("/api/management/business-settings", 0)
  ).json();
  assert.equal(
    (
      await call("/api/management/business-settings", 0, "PATCH", {
        ...config,
        version: legal.version,
        legalName: "Synthetic Company",
        legalAddress: "Synthetic test address",
        invoiceLegalConfirmed: true,
        documentRetentionDays: 30,
        retentionPolicy:
          "Synthetic tests only. Retain private document bytes for thirty days.",
      })
    ).status,
    200,
  );
  const pdf = await call(`/api/management/bookings/${completed.id}/invoice`, 1);
  assert.equal(pdf.status, 200);
  const bytes = Buffer.from(await pdf.arrayBuffer());
  assert.equal(bytes.subarray(0, 5).toString(), "%PDF-");
  assert(
    bytes.toString("binary").includes("/FontFile2"),
    "Invoice embeds licensed Unicode fonts",
  );
  const repeated = await call(
    `/api/management/bookings/${completed.id}/invoice`,
    0,
  );
  assert.equal(repeated.status, 200);
  assert(
    bytes.equals(Buffer.from(await repeated.arrayBuffer())),
    "Repeated downloads return identical issued PDF bytes",
  );
  const issued = await db.invoice.findFirstOrThrow({
    where: { bookingId: completed.id, voidedAt: null },
  });
  const issuedText = JSON.stringify(issued.snapshot);
  assert(!issuedText.includes("commission"));
  assert(!issuedText.includes("driverPayout"));
  assert(!issuedText.includes("personalId"));
  assert.equal(
    (await call(`/api/management/bookings/${completed.id}/invoice`, 3)).status,
    403,
  );
  assert.equal(
    (
      await call(
        `/api/management/bookings/${completed.id}/invoice`,
        1,
        "DELETE",
        { reason: "Synthetic correction", confirmed: true },
      )
    ).status,
    403,
  );
  assert.equal(
    (
      await call(
        `/api/management/bookings/${completed.id}/invoice`,
        0,
        "DELETE",
        { reason: "Synthetic correction", confirmed: true },
      )
    ).status,
    200,
  );
  assert.equal(
    (await call(`/api/management/bookings/${completed.id}/invoice`, 1)).status,
    200,
  );
  const revised = await db.invoice.findFirstOrThrow({
    where: { bookingId: completed.id, voidedAt: null },
  });
  assert.equal(revised.revision, 2);
  assert.notEqual(revised.number, issued.number);
  const grossEntry = await db.financialTransaction.findUniqueOrThrow({
    where: { ledgerKey: `booking:${completed.id}:gross` },
  });
  assert.equal(
    (
      await call(`/api/management/finance/${grossEntry.id}`, 0, "PATCH", {
        paymentStatus: "PAID",
        confirmed: true,
      })
    ).status,
    200,
  );
  const paid = await (
    await call(`/api/management/earned-finance?driverId=${driverId}`, 0)
  ).json();
  assert.equal(paid.totals.outstandingCustomers, "0.00");
  assert.equal(paid.totals.paidCustomers, "100.05");
  const calendarParts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Tbilisi",
    year: "numeric",
    month: "2-digit",
  }).formatToParts(new Date());
  const calendarYear = calendarParts.find(
      (part) => part.type === "year",
    )!.value,
    calendarMonth = calendarParts.find((part) => part.type === "month")!.value;
  const filteredFinanceExport = await call(
    `/api/management/exports?dataset=finance&format=csv&driverId=${driverId}&serviceId=${service.id}&year=${calendarYear}&month=${Number(calendarMonth)}`,
    0,
  );
  assert.equal(filteredFinanceExport.status, 200);
  const exportedFinance = await filteredFinanceExport.text();
  assert(exportedFinance.includes(completed.reference));
  assert(
    exportedFinance.includes("100.05") && exportedFinance.includes("85.04"),
    "Driver export includes linked revenue and payout under active month/service filters",
  );
  const emptyFinanceExport = await call(
    `/api/management/exports?dataset=finance&format=csv&driverId=${driverId}&year=2099`,
    0,
  );
  assert(!(await emptyFinanceExport.text()).includes(completed.reference));
  const futureDrivers = await (
    await call("/api/management/drivers?from=2099-01-01&to=2099-01-31", 0)
  ).json();
  assert.deepEqual(futureDrivers.items, []);
  await call(`/api/management/bookings/${completed.id}/invoice`, 0, "DELETE", {
    reason: "Synthetic cancellation",
    confirmed: true,
  });
  assert.equal(
    (
      await call(`/api/management/bookings/${completed.id}/status`, 1, "POST", {
        status: "CANCELLED",
        version: completed.version,
        reason: "Synthetic cancellation",
        confirmed: true,
      })
    ).status,
    200,
  );

  const cancelled = await (
    await call(`/api/management/earned-finance?driverId=${driverId}`, 0)
  ).json();
  assert.equal(cancelled.totals.completedGross, "0.00");
  assert.equal(cancelled.totals.earnedCommission, "0.00");
  console.log(
    "Phase 4 passed: fixed-price immutability, Decimal 15/85 rounding, idempotent ledger, paid/outstanding separation, cancellation exclusion, legal-gated invoices, persisted identical PDFs, embedded fonts, owner-only revisions and dispatcher invoice access without internal finance.",
  );

  const managedDriver = new FormData();
  managedDriver.set(
    "payload",
    JSON.stringify({
      account: {
        firstName: "Managed",
        lastName: "Synthetic",
        email: `${prefix}-managed-driver@test.invalid`,
        phone: `+995${Date.now().toString().slice(-9)}5`,
        password,
        passwordConfirmation: password,
        vehicleDescription: "Synthetic vehicle",
        licensePlate: "TEST-55",
        capacity: 1,
        terms: true,
      },
    }),
  );
  assert.equal(
    (await call("/api/management/drivers", 1, "POST", managedDriver)).status,
    403,
  );
  const driverCreated = await call(
    "/api/management/drivers",
    0,
    "POST",
    managedDriver,
  );
  assert.equal(driverCreated.status, 200);
  const managed = await db.driverProfile.findUniqueOrThrow({
    where: { userId: (await driverCreated.json()).id },
  });
  assert.equal(
    (
      await call(`/api/management/drivers/${managed.id}`, 0, "PATCH", {
        firstName: "Edited",
        lastName: "Synthetic",
        phone: `+995${Date.now().toString().slice(-9)}6`,
        vehicleDescription: "Updated synthetic vehicle",
        licensePlate: "TEST-56",
        capacity: 2,
      })
    ).status,
    200,
  );
  assert.equal(
    (
      await call(
        `/api/management/bookings/${completed.id}/archive`,
        1,
        "POST",
        { version: completed.version + 1, archived: true, confirmed: true },
      )
    ).status,
    403,
  );
  assert.equal(
    (
      await call(
        `/api/management/bookings/${completed.id}/archive`,
        0,
        "POST",
        { version: completed.version + 1, archived: true, confirmed: true },
      )
    ).status,
    200,
  );
  assert.equal(
    await db.bookingFinance.count({ where: { bookingId: completed.id } }),
    1,
    "Archival preserves finance history",
  );
  const publicSignup = await call("/api/auth/register", null, "POST", {
    firstName: "Registered",
    lastName: "Synthetic",
    email: `${prefix}-registered@test.invalid`,
    phone: `+995${Date.now().toString().slice(-9)}7`,
    password,
    passwordConfirmation: password,
    vehicleDescription: "Synthetic vehicle",
    licensePlate: "TEST-57",
    capacity: 1,
    terms: true,
  });
  assert.equal(publicSignup.status, 200);
  const invalid = upload(users[3].driverProfile!.id);
  invalid.set(
    "file",
    new Blob(["not a real image"], { type: "image/png" }),
    "fake.png",
  );
  assert.equal(
    (await call("/api/private-documents", 3, "POST", invalid)).status,
    400,
  );
  const serviceCodes = ["SOS", "FUEL", "TOW", "DRIVER"] as const;
  for (const code of serviceCodes) {
    const row = await db.service.findUniqueOrThrow({ where: { code } });
    const configFields = [
      "nameKa",
      "nameEn",
      "nameRu",
      "descriptionKa",
      "descriptionEn",
      "descriptionRu",
      "imagePath",
      "isActive",
      "requiresVehicle",
      "requiresCategory",
      "requiresContainer",
      "durationMinutes",
      "slotIntervalMinutes",
      "version",
    ];
    const serviceBody = Object.fromEntries(
      configFields.map((key) => [key, row[key as keyof typeof row]]),
    );
    serviceBody.isActive = true;
    serviceBody.confirmed = true;
    assert.equal(
      (
        await call(
          `/api/management/services/${row.id}`,
          1,
          "PATCH",
          serviceBody,
        )
      ).status,
      403,
    );
    assert.equal(
      (
        await call(
          `/api/management/services/${row.id}`,
          0,
          "PATCH",
          serviceBody,
        )
      ).status,
      200,
    );
    const priceResponse = await call("/api/management/prices", 0, "POST", {
      serviceId: row.id,
      categoryId: "",
      transporterTypeId: "",
      routeKey: "",
      amount: "20.00",
      currency: "GEL",
      isActive: true,
      confirmed: true,
    });
    // One active general rule may already exist from an earlier isolated run.
    if (priceResponse.status !== 409) assert.equal(priceResponse.status, 200);
    const servicePrice = await db.servicePrice.findFirstOrThrow({
      where: {
        serviceId: row.id,
        isActive: true,
        categoryId: null,
        transporterTypeId: null,
        routeKey: "",
      },
    });
    const serviceDetails =
      code === "FUEL"
        ? { fuelType: "DIESEL", fuelLitres: 10 }
        : code === "SOS"
          ? {
              assistanceType: "BATTERY",
              incidentDescription: "Synthetic battery assistance",
            }
          : code === "TOW"
            ? { recoveryNote: "Synthetic recovery" }
            : { driverInstructions: "Synthetic driver request" };
    const form = new FormData();
    form.set(
      "payload",
      JSON.stringify({
        idempotencyKey: randomUUID(),
        serviceId: row.id,
        vehicleCategoryId: "",
        transporterTypeId: "",
        preferredDriverId: null,
        transportationDate: day,
        preferredTime: "16:00",
        firstName: "Synthetic",
        lastName: "Customer",
        customerPhone: "+995555009912",
        customerEmail: `${prefix}@test.invalid`,
        personalId: "00987654321",
        privacyAccepted: true,
        manufacturer: row.requiresVehicle ? "Synthetic" : "",
        model: row.requiresVehicle ? "Test" : "",
        productionYear: "",
        vehicleBodyType: row.requiresVehicle ? "SEDAN" : null,
        engineStarts: row.requiresVehicle ? true : null,
        vehicleDrives: row.requiresVehicle ? true : null,
        pickup: "Synthetic start",
        destination: ["TOW", "DRIVER"].includes(code)
          ? "Synthetic destination"
          : "",
        customerNote: "Synthetic service",
        routeKey: "",
        expectedPriceRuleId: servicePrice.id,
        expectedPrice: servicePrice.amount.toFixed(2),
        serviceDetails,
      }),
    );
    form.set(
      "identity",
      new Blob([new Uint8Array(image)], { type: "image/png" }),
      "synthetic.png",
    );
    const submitted = await call(
      "/api/public/business-bookings",
      null,
      "POST",
      form,
    );
    assert.equal(submitted.status, 200, `${code} service booking`);
    const newBooking = await db.booking.findUniqueOrThrow({
      where: { reference: (await submitted.json()).reference },
    });
    assert.equal(newBooking.serviceId, row.id);
    assert.deepEqual(newBooking.serviceDetails, serviceDetails);
    if (code === "FUEL") assert.equal(newBooking.vehicleRecordId, null);
  }
  const publicCatalog = await (await call("/api/public/services", null)).json();
  assert.equal(publicCatalog.services.length, 5);
  assert.equal(publicCatalog.emergencyAlwaysAvailable, false);
  const ownerServices = await call("/api/management/services", 1);
  assert.equal(ownerServices.status, 403);
  console.log(
    "Phase 5 API tests passed: actual public registration, OWNER driver creation/edit, owner-only archival preserving history, invalid image rejection and all four configured additional-service bookings with persisted relevant fields.",
  );

  const legacyIntake = await call("/api/management/bookings", 0, "POST", {
    customerName: "Synthetic unpriced intake",
    customerPhone: "+995555009915",
    customerEmail: "",
    vehicle: "Synthetic",
    vin: "",
    pickup: "Synthetic",
    destination: "Synthetic destination",
    transportationDate: new Date(new Date(day).getTime() + 14 * 86400000)
      .toISOString()
      .slice(0, 10),
    customerNote: "",
    internalNotes: "",
  });
  assert.equal(legacyIntake.status, 200);
  const legacyId = (await legacyIntake.json()).id;
  assert.equal(
    (
      await call(`/api/management/bookings/${legacyId}/assignment`, 0, "POST", {
        driverId,
        version: 0,
        reason: "Synthetic intake",
        confirmed: true,
      })
    ).status,
    200,
  );
  assert.equal(
    (
      await call(`/api/management/bookings/${legacyId}/status`, 1, "POST", {
        status: "COMPLETED",
        version: 1,
        reason: "Synthetic price gate",
        confirmed: true,
      })
    ).status,
    409,
    "Legacy intake endpoints cannot bypass the fixed-price completion requirement",
  );
  assert.equal(
    (await db.booking.findUniqueOrThrow({ where: { id: legacyId } })).status,
    "IN_PROGRESS",
  );
  assert.equal(
    (
      await call(`/api/management/bookings/${legacyId}/price`, 0, "PATCH", {
        serviceId: service.id,
        vehicleCategoryId: category.id,
        transporterTypeId: "",
        routeKey: "",
        version: 1,
        confirmed: true,
      })
    ).status,
    200,
  );
  assert.equal(
    (
      await call(`/api/management/bookings/${legacyId}/status`, 1, "POST", {
        status: "COMPLETED",
        version: 2,
        reason: "Synthetic priced completion",
        confirmed: true,
      })
    ).status,
    200,
  );
  assert.equal(
    (
      await db.bookingFinance.findUniqueOrThrow({
        where: { bookingId: legacyId },
      })
    ).grossAmount.toFixed(2),
    "200.10",
  );

  const boundaryAt = new Date("2027-01-01T20:30:00Z");
  await db.booking.create({
    data: {
      reference: "TZ-" + randomUUID(),
      customerName: "Synthetic timezone",
      vehicle: "Synthetic",
      pickup: "Synthetic",
      destination: "Synthetic",
      transportationDate: new Date("2027-01-02"),
      assignedDriverId: driverId,
      status: "COMPLETED",
      completionDate: boundaryAt,
      priceSnapshot: "10.00",
      serviceId: service.id,
      financeSnapshot: {
        create: {
          grossAmount: "10.00",
          commissionRate: "0.15",
          companyCommission: "1.50",
          driverPayout: "8.50",
          currency: "GEL",
          completedAt: boundaryAt,
        },
      },
    },
  });
  const localDay = await (
    await call(
      `/api/management/earned-finance?driverId=${driverId}&from=2027-01-02&to=2027-01-02`,
      0,
    )
  ).json();
  assert.equal(
    localDay.totals.completedGross,
    "10.00",
    "Finance filters use Tbilisi business days across UTC midnight",
  );
  const previousLocalDay = await (
    await call(
      `/api/management/earned-finance?driverId=${driverId}&from=2027-01-01&to=2027-01-01`,
      0,
    )
  ).json();
  assert.equal(previousLocalDay.totals.completedGross, "0.00");

  const transporterBody = {
    nameKa: "Synthetic equipment",
    nameEn: "Synthetic equipment",
    nameRu: "Synthetic equipment",
    description: "Synthetic test equipment only",
    isActive: true,
    confirmed: true,
  };
  const transporterResponse = await call(
    "/api/management/transporters",
    0,
    "POST",
    transporterBody,
  );
  assert.equal(transporterResponse.status, 200);
  const transporterId = (await transporterResponse.json()).id;
  const capabilityBody = {
    serviceId: service.id,
    transporterTypeId: "",
    vehicleTypes: ["SEDAN"],
    supportsNonDriving: true,
    supportsNonStarting: true,
    maxVehicles: 1,
    enabled: false,
    confirmed: true,
  };
  assert.equal(
    (
      await call(
        `/api/management/drivers/${driverId}/capabilities`,
        0,
        "PUT",
        capabilityBody,
      )
    ).status,
    200,
  );
  assert.equal(
    (
      await call(`/api/management/drivers/${driverId}/capabilities`, 0, "PUT", {
        ...capabilityBody,
        transporterTypeId: transporterId,
        enabled: true,
      })
    ).status,
    200,
  );
  const matching = `/api/public/eligible-drivers?serviceId=${service.id}&driverId=${driverId}&vehicleBodyType=SEDAN`;
  assert.equal((await (await call(matching, null)).json()).items.length, 1);
  assert.equal(
    (
      await call("/api/management/transporters", 0, "POST", {
        ...transporterBody,
        id: transporterId,
        isActive: false,
      })
    ).status,
    200,
  );
  assert.equal(
    (await (await call(matching, null)).json()).items.length,
    0,
    "Inactive equipment must never qualify a driver",
  );
  assert.equal(
    (
      await call(
        `/api/public/calendar?driverId=${driverId}&serviceId=${service.id}&from=${day}`,
        null,
      )
    ).status,
    404,
  );
  assert.equal(
    (
      await call(`/api/management/drivers/${driverId}/capabilities`, 0, "PUT", {
        ...capabilityBody,
        enabled: true,
      })
    ).status,
    200,
  );
  console.log(
    "Equipment activation tests passed: owner configuration, active eligibility, inactive exclusion and calendar gating.",
  );
  const calendarBooking = {
    reference: "CAL-" + randomUUID(),
    customerName: "Synthetic calendar",
    customerPhone: "+995555009914",
    vehicle: "Synthetic",
    pickup: "Synthetic",
    destination: "Synthetic",
    transportationDate: new Date(day),
    assignedDriverId: driverId,
    requestedStart: new Date(day + "T09:00:00+04:00"),
    requestedEnd: new Date(day + "T10:00:00+04:00"),
    priceSnapshot: "100.05",
  };
  await db.booking.create({ data: calendarBooking });
  await assert.rejects(
    () =>
      db.booking.create({
        data: {
          ...calendarBooking,
          reference: "CAL-" + randomUUID(),
          requestedStart: new Date(day + "T09:30:00+04:00"),
        },
      }),
    (error) =>
      /Booking_driver_time_exclusion|23P01/.test(
        JSON.stringify(error) + String(error),
      ),
    "PostgreSQL itself rejects overlapping confirmed ranges",
  );
  const occupiedDay = new Date(new Date(day).getTime() + 86400000)
      .toISOString()
      .slice(0, 10),
    restDay = new Date(new Date(day).getTime() + 2 * 86400000)
      .toISOString()
      .slice(0, 10);
  await db.booking.create({
    data: {
      ...calendarBooking,
      reference: "CAL-" + randomUUID(),
      transportationDate: new Date(occupiedDay),
      requestedStart: new Date(occupiedDay + "T09:00:00+04:00"),
      requestedEnd: new Date(occupiedDay + "T18:00:00+04:00"),
    },
  });
  assert.equal(
    (
      await call("/api/driver/unavailable", 3, "POST", {
        startsAt: restDay + "T09:00:00+04:00",
        endsAt: restDay + "T18:00:00+04:00",
        reason: "Synthetic rest period",
        confirmed: true,
      })
    ).status,
    200,
  );
  const resting = await (
    await call(
      `/api/public/calendar?driverId=${driverId}&serviceId=${service.id}&from=${restDay}&days=1`,
      null,
    )
  ).json();
  assert.equal(resting[0].state, "rest");
  assert.deepEqual(resting[0].slots, []);
  console.log("PostgreSQL exclusion and rest-period calendar tests passed.");

  if (
    process.env.BUSINESS_DOCUMENT_BROWSER_CHECKS === "true" ||
    process.env.BUSINESS_BROWSER_CHECKS === "true"
  ) {
    const { businessDocumentBrowserChecks } =
      await import("./lib/business-browser-checks");
    await businessDocumentBrowserChecks({
      base,
      emails: users.map((user) => user.email),
      password,
      driverId,
      image,
      resetLimits: () =>
        db.rateLimitBucket.updateMany({ data: { resetAt: new Date(0) } }),
    });
  }
  if (process.env.BUSINESS_BROWSER_CHECKS === "true") {
    const { businessBrowserChecks } =
      await import("./lib/business-browser-checks");
    await businessBrowserChecks({
      base,
      emails: users.map((user) => user.email),
      password,
      driverId,
      categoryId: category.id,
      customerId: first.customerId!,
      bookingId: second.id,
      image,
      prefix,
      date: day,
      resetLimits: () =>
        db.rateLimitBucket.updateMany({ data: { resetAt: new Date(0) } }),
    });
  }

  const stopped = once(server, "exit");
  server.kill("SIGTERM");
  await stopped;
  server = startServer();
  for (let i = 0; i < 100; i++) {
    try {
      if ((await fetch(base + "/management/login")).ok) break;
    } catch {}
    await new Promise((r) => setTimeout(r, 300));
  }
  const afterRestart = await (
    await call(`/api/management/bookings/${completed.id}`, 0)
  ).json();
  assert.equal(afterRestart.reference, completed.reference);
  assert.equal(
    (
      await db.bookingFinance.findUniqueOrThrow({
        where: { bookingId: completed.id },
      })
    ).companyCommission.toFixed(2),
    "15.01",
  );
  assert.equal(
    (await db.invoice.findUniqueOrThrow({ where: { id: issued.id } })).number,
    issued.number,
  );
  assert.equal(
    (await call(`/api/private-documents/${dispatcherDoc.id}`, 0)).status,
    200,
    "Encrypted document remains readable after application restart with the same key",
  );
  console.log(
    "Restart persistence passed: bookings, financial snapshots, invoice numbers and protected documents survive application restart.",
  );
} finally {
  server.kill("SIGTERM");
  await db.$disconnect();
}
