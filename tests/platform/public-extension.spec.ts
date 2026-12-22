import {
  test,
  expect,
  request,
  type APIRequestContext,
} from "@playwright/test";
import { Pool } from "pg";
import sharp from "sharp";
import { randomUUID } from "node:crypto";
const base = process.env.PLATFORM_TEST_URL || "http://localhost:3101",
  password = "Test-Only-Passphrase-2026",
  origin = { Origin: base },
  stamp = Date.now().toString();
const databaseUrl =
  process.env.PLATFORM_TEST_DATABASE_URL ||
  "postgresql://dispech:dispech_local@localhost:35433/dispech_multirole_e2e";
let owner: APIRequestContext,
  dispatcher: APIRequestContext,
  guest: APIRequestContext,
  a: APIRequestContext,
  b: APIRequestContext,
  pool: Pool;
let aId = "",
  bId = "",
  smallId = "",
  largeId = "",
  photoId = "",
  bookingId = "",
  reference = "";
const aName = `Public driver ${stamp}`,
  bName = `Large driver ${stamp}`;
const registration = (number: number) => ({
  firstName: "Directory",
  lastName: String(number),
  phone: `+99559${stamp.slice(-7)}${number}`,
  email: `directory-${stamp}-${number}@test.invalid`,
  password,
  passwordConfirmation: password,
  vehicleDescription: "Reviewed transporter",
  licensePlate: `DIR-${number}`,
  capacity: 4,
  terms: true,
});
const booking = () => ({
  idempotencyKey: randomUUID(),
  vehicleCategoryId: smallId,
  preferredDriverId: aId,
  customerName: "Public flow customer",
  customerPhone: "555004131",
  customerEmail: "customer@test.invalid",
  manufacturer: "Toyota",
  model: "Yaris",
  productionYear: 2025,
  vehicleCondition: "RUNNING",
  pickup: "Tbilisi, pickup",
  destination: "Batumi, destination",
  transportationDate: "2027-08-01",
  preferredTime: "10:30",
  customerNote: "Handle carefully",
  vehicleAdditionalInfo: "Customer vehicle",
});
async function json(api: APIRequestContext, url: string) {
  const res = await api.get(url);
  expect(res.status(), await res.text()).toBe(200);
  return res.json();
}
async function login(api: APIRequestContext, email: string) {
  const res = await api.post("/api/auth/login", {
    data: { email, password, area: "management" },
  });
  expect(res.status(), await res.text()).toBe(200);
}
async function publish(id: string, publish = true, approveCapabilities = true) {
  const profile = await json(
    owner,
    `/api/management/drivers/${id}/public-profile`,
  );
  const res = await dispatcher.patch(
    `/api/management/drivers/${id}/public-profile`,
    {
      data: {
        publish,
        approveCapabilities,
        version: profile.version,
        confirmed: true,
        reason: "Reviewed in isolated test",
      },
    },
  );
  expect(res.status(), await res.text()).toBe(200);
}
async function profile(
  api: APIRequestContext,
  categoryId: string,
  name: string,
  consent = true,
) {
  const current = await json(api, "/api/driver/public-profile");
  const response = await api.patch("/api/driver/public-profile", {
    data: {
      publicDisplayName: name,
      publicDescription: "Vehicle transport profile",
      vehicleDescription: "Reviewed transporter",
      categoryIds: [categoryId],
      serviceAreas: ["Tbilisi"],
      availability: "AVAILABLE",
      publicConsent: consent,
      version: current.version,
    },
  });
  expect(response.status(), await response.text()).toBe(200);
}
async function png() {
  return sharp({
    create: { width: 48, height: 32, channels: 3, background: "#d75a13" },
  })
    .png()
    .toBuffer();
}
test.describe.serial("public extensions", () => {
  test.beforeAll(async () => {
    if (new URL(databaseUrl).pathname !== "/dispech_multirole_e2e")
      throw new Error("Isolated database required");
    pool = new Pool({ connectionString: databaseUrl });
    await pool.query(
      'UPDATE "RateLimitBucket" SET "resetAt"=NOW()-INTERVAL \'1 second\'',
    );
    const clients = await Promise.all(
      Array.from({ length: 5 }, () =>
        request.newContext({ baseURL: base, extraHTTPHeaders: origin }),
      ),
    );
    [owner, dispatcher, guest, a, b] = clients;
    await login(owner, "owner@test.invalid");
    await login(dispatcher, "dispatcher@test.invalid");
    const categories = await json(guest, "/api/public/vehicle-categories");
    smallId = categories.find(
      (item: { slug: string }) => item.slug === "small",
    ).id;
    largeId = categories.find(
      (item: { slug: string }) => item.slug === "large",
    ).id;
  });
  test.beforeEach(async () => {
    await pool.query(
      'UPDATE "RateLimitBucket" SET "resetAt"=NOW()-INTERVAL \'1 second\'',
    );
  });
  test.afterAll(async () => {
    for (const client of [owner, dispatcher, guest, a, b])
      await client?.dispose();
    await pool?.end();
  });
  test("public directory requires consent, review, approval and active category support", async () => {
    for (const [api, n] of [
      [a, 1],
      [b, 2],
    ] as const) {
      const res = await api.post("/api/auth/register", {
        data: registration(n),
      });
      expect(res.status(), await res.text()).toBe(200);
    }
    aId = (await json(a, "/api/driver/public-profile")).id;
    bId = (await json(b, "/api/driver/public-profile")).id;
    expect((await guest.get("/api/public/drivers/" + aId)).status()).toBe(404);
    await profile(a, smallId, aName);
    await profile(b, largeId, bName, false);
    const notApproved = await json(
      owner,
      `/api/management/drivers/${aId}/public-profile`,
    );
    expect(
      (
        await owner.patch(`/api/management/drivers/${aId}/public-profile`, {
          data: {
            publish: true,
            version: notApproved.version,
            confirmed: true,
          },
        })
      ).status(),
    ).toBe(409);
    for (const id of [aId, bId])
      expect(
        (
          await dispatcher.post(`/api/management/drivers/${id}/approval`, {
            data: {
              status: "APPROVED",
              confirmed: true,
              reason: "Reviewed account",
            },
          })
        ).status(),
      ).toBe(200);
    await publish(aId, false, true);
    expect((await guest.get("/api/public/drivers/" + aId)).status()).toBe(404);
    const bVersion = (await json(b, "/api/driver/public-profile")).version;
    expect(
      (
        await owner.patch(`/api/management/drivers/${bId}/public-profile`, {
          data: { publish: true, version: bVersion, confirmed: true },
        })
      ).status(),
    ).toBe(409);
    const data = await png();
    const upload = await a.post("/api/driver/photos", {
      multipart: {
        kind: "PROFILE",
        image: { name: "profile.png", mimeType: "image/png", buffer: data },
      },
    });
    expect(upload.status(), await upload.text()).toBe(200);
    photoId = (await upload.json()).photo.imageId;
    expect((await guest.get("/api/media/" + photoId)).status()).toBe(401);
    expect((await b.get("/api/media/" + photoId)).status()).toBe(403);
    await publish(aId);
    await profile(b, largeId, bName);
    await publish(bId);
    const directory = await json(
      guest,
      "/api/public/drivers?q=" + encodeURIComponent(aName),
    );
    expect(directory.items).toHaveLength(1);
    const publicData = JSON.stringify(directory);
    expect(publicData).not.toMatch(
      /"(?:user|phone|email|price|amount|licensePlate|data|bookings|transactions|passwordHash|capacity)"/,
    );
    const small = await json(
      guest,
      "/api/public/drivers?categoryId=" +
        smallId +
        "&q=" +
        encodeURIComponent(stamp),
    );
    expect(small.items.map((item: { id: string }) => item.id)).toEqual([aId]);
    const large = await json(
      guest,
      "/api/public/drivers?categoryId=" +
        largeId +
        "&q=" +
        encodeURIComponent(stamp),
    );
    expect(large.items.map((item: { id: string }) => item.id)).toEqual([bId]);
    const image = await guest.get("/api/media/" + photoId);
    expect(image.status()).toBe(200);
    expect(image.headers()["content-type"]).toBe("image/webp");
    expect(image.headers()["cache-control"]).toContain("no-store");
    expect((await sharp(await image.body()).metadata()).exif).toBeUndefined();
    const old = await json(a, "/api/driver/public-profile");
    expect(
      (
        await a.patch("/api/driver/public-profile", {
          data: {
            publicDisplayName: aName,
            publicDescription: "test",
            vehicleDescription: "Reviewed transporter",
            categoryIds: [smallId],
            serviceAreas: ["Tbilisi"],
            availability: "AVAILABLE",
            publicConsent: true,
            version: old.version,
            publicListingAuthorized: true,
          },
        })
      ).status(),
    ).toBe(400);
  });
  test("preferred driver stays unassigned, uploads are private and duplicate requests persist once", async () => {
    const payload = booking(),
      image = await png();
    const submit = () =>
      guest.post("/api/public/booking-requests", {
        multipart: {
          payload: JSON.stringify(payload),
          photos: { name: "vehicle.png", mimeType: "image/png", buffer: image },
        },
      });
    const response = await submit();
    expect(response.status(), await response.text()).toBe(200);
    reference = (await response.json()).reference;
    const replay = await submit();
    expect(replay.status(), await replay.text()).toBe(200);
    expect((await replay.json()).reference).toBe(reference);
    expect(
      (
        await guest.post("/api/public/booking-requests", {
          data: { ...payload, model: "Changed" },
        })
      ).status(),
    ).toBe(409);
    const rows = await json(
      dispatcher,
      "/api/management/bookings?q=" + reference,
    );
    expect(rows.total).toBe(1);
    const requestData = rows.items[0];
    bookingId = requestData.id;
    expect(requestData.status).toBe("IN_PROGRESS");
    expect(requestData.assignedDriverId).toBeNull();
    expect(requestData.preferredDriverId).toBe(aId);
    expect(requestData.vehicleCategoryId).toBe(smallId);
    expect(requestData.photos).toHaveLength(1);
    expect((await a.get("/api/driver/bookings/" + bookingId)).status()).toBe(
      404,
    );
    expect((await b.get("/api/driver/bookings/" + bookingId)).status()).toBe(
      404,
    );
    const imageId = requestData.photos[0].imageId;
    expect((await guest.get("/api/media/" + imageId)).status()).toBe(401);
    expect((await a.get("/api/media/" + imageId)).status()).toBe(403);
    expect((await owner.get("/api/media/" + imageId)).status()).toBe(200);
    expect(
      (
        await dispatcher.post(
          `/api/management/bookings/${bookingId}/assignment`,
          {
            data: {
              driverId: bId,
              version: requestData.version,
              confirmed: true,
            },
          },
        )
      ).status(),
    ).toBe(409);
    expect(
      (
        await dispatcher.post(
          `/api/management/bookings/${bookingId}/assignment`,
          {
            data: {
              driverId: aId,
              version: requestData.version,
              confirmed: true,
            },
          },
        )
      ).status(),
    ).toBe(200);
    expect((await a.get("/api/driver/bookings/" + bookingId)).status()).toBe(
      200,
    );
    expect((await a.get("/api/media/" + imageId)).status()).toBe(200);
    expect((await b.get("/api/media/" + imageId)).status()).toBe(403);
    expect(
      (
        await pool.query(
          'SELECT count(*)::int AS count FROM "Booking" WHERE "submissionKey"=$1',
          [payload.idempotencyKey],
        )
      ).rows[0].count,
    ).toBe(1);
    expect(
      (
        await pool.query(
          'SELECT provider, data IS NOT NULL AS persisted FROM "StoredImage" WHERE id=$1',
          [imageId],
        )
      ).rows[0],
    ).toEqual({ provider: "POSTGRES", persisted: true });
    const invalidCategory = await guest.post("/api/public/booking-requests", {
      data: { ...booking(), vehicleCategoryId: "missing-category" },
    });
    expect(invalidCategory.status()).toBe(400);
    expect(
      (
        await b.patch("/api/driver/availability", {
          data: { availability: "BUSY" },
        })
      ).status(),
    ).toBe(200);
    expect(
      (
        await guest.post("/api/public/booking-requests", {
          data: {
            ...booking(),
            vehicleCategoryId: largeId,
            preferredDriverId: bId,
          },
        })
      ).status(),
    ).toBe(409);
    const automatic = await guest.post("/api/public/booking-requests", {
      data: {
        ...booking(),
        vehicleCategoryId: largeId,
        preferredDriverId: null,
      },
    });
    expect(automatic.status(), await automatic.text()).toBe(200);
  });
  test("capacity/photo changes and suspension revoke public visibility; upload permissions are enforced", async () => {
    const raw = await png();
    const bad = await a.post("/api/driver/photos", {
      multipart: {
        kind: "PROFILE",
        image: {
          name: "bad.svg",
          mimeType: "image/svg+xml",
          buffer: Buffer.from("<svg/>"),
        },
      },
    });
    expect(bad.status()).toBe(400);
    expect(
      (
        await guest.post("/api/driver/photos", {
          multipart: {
            kind: "PROFILE",
            image: { name: "x.png", mimeType: "image/png", buffer: raw },
          },
        })
      ).status(),
    ).toBe(401);
    expect(
      (
        await a.post(`/api/management/drivers/${bId}/photos`, {
          multipart: {
            kind: "PROFILE",
            image: { name: "x.png", mimeType: "image/png", buffer: raw },
          },
        })
      ).status(),
    ).toBe(403);
    const mine = await json(a, "/api/driver/profile");
    expect(
      (
        await a.patch("/api/driver/profile", {
          data: {
            firstName: mine.user.firstName,
            lastName: mine.user.lastName,
            phone: mine.user.phone,
            vehicleDescription: mine.vehicleDescription,
            licensePlate: mine.licensePlate,
            capacity: 5,
          },
        })
      ).status(),
    ).toBe(200);
    expect((await guest.get("/api/public/drivers/" + aId)).status()).toBe(404);
    expect((await guest.get("/api/media/" + photoId)).status()).toBe(401);
    expect((await a.get("/api/driver/bookings/" + bookingId)).status()).toBe(
      200,
    );
    await publish(aId);
    expect(
      (
        await dispatcher.post(`/api/management/drivers/${aId}/approval`, {
          data: { status: "SUSPENDED", confirmed: true, reason: "Review" },
        })
      ).status(),
    ).toBe(200);
    expect((await guest.get("/api/public/drivers/" + aId)).status()).toBe(404);
    expect(
      (
        await dispatcher.post(`/api/management/drivers/${aId}/approval`, {
          data: { status: "APPROVED", confirmed: true, reason: "Reactivated" },
        })
      ).status(),
    ).toBe(200);
    await publish(aId);
    expect(
      (
        await a.post("/api/driver/photos", {
          multipart: {
            kind: "TRANSPORTER",
            image: {
              name: "transporter.png",
              mimeType: "image/png",
              buffer: raw,
            },
          },
        })
      ).status(),
    ).toBe(200);
    expect((await guest.get("/api/public/drivers/" + aId)).status()).toBe(404);
    await publish(aId);
  });
  test("contact messages and category management obey operational and owner boundaries", async () => {
    const subject = "Contact " + stamp;
    const result = await guest.post("/api/public/contact", {
      data: {
        fullName: "Contact customer",
        phone: "555004131",
        email: "contact@test.invalid",
        subject,
        message: "Please coordinate transport <script>not HTML</script>",
      },
    });
    expect(result.status(), await result.text()).toBe(200);
    expect((await guest.get("/api/management/contact-messages")).status()).toBe(
      401,
    );
    expect((await a.get("/api/management/contact-messages")).status()).toBe(
      403,
    );
    const messages = await json(
      dispatcher,
      "/api/management/contact-messages?q=" + encodeURIComponent(subject),
    );
    expect(messages.items).toHaveLength(1);
    const item = messages.items[0];
    expect(
      (
        await dispatcher.patch(`/api/management/contact-messages/${item.id}`, {
          data: { status: "READ", version: item.version, confirmed: true },
        })
      ).status(),
    ).toBe(200);
    expect(
      (
        await pool.query('SELECT status FROM "ContactMessage" WHERE id=$1', [
          item.id,
        ])
      ).rows[0].status,
    ).toBe("READ");
    expect(
      (await dispatcher.get("/api/management/vehicle-categories")).status(),
    ).toBe(403);
    expect(
      (await guest.get("/api/management/vehicle-categories")).status(),
    ).toBe(401);
    const categoryData = {
      slug: "test-" + stamp,
      nameKa: "ტესტი",
      nameEn: "Test category",
      nameRu: "Тест",
      descriptionKa: "აღწერა",
      descriptionEn: "Description",
      descriptionRu: "Описание",
      vehicleTypesKa: "სედანი",
      vehicleTypesEn: "Sedan",
      vehicleTypesRu: "Седан",
      builtinImage: "/vehicles/medium.svg",
      sortOrder: 9000,
      isActive: false,
    };
    const created = await owner.post("/api/management/vehicle-categories", {
      data: categoryData,
    });
    expect(created.status(), await created.text()).toBe(200);
    const id = (await created.json()).id;
    expect(
      (
        await guest.post("/api/public/booking-requests", {
          data: {
            ...booking(),
            vehicleCategoryId: id,
            preferredDriverId: null,
          },
        })
      ).status(),
    ).toBe(400);
    const image = await owner.post(
      `/api/management/vehicle-categories/${id}/image`,
      {
        multipart: {
          image: {
            name: "category.png",
            mimeType: "image/png",
            buffer: await png(),
          },
        },
      },
    );
    expect(image.status(), await image.text()).toBe(200);
    const current = (
      await json(owner, "/api/management/vehicle-categories")
    ).find((row: { id: string }) => row.id === id);
    expect(
      (
        await owner.patch(`/api/management/vehicle-categories/${id}`, {
          data: {
            ...categoryData,
            sortOrder: 8999,
            isActive: true,
            version: current.version,
            confirmed: true,
          },
        })
      ).status(),
    ).toBe(200);
    expect(
      (await json(guest, "/api/public/vehicle-categories")).some(
        (row: { id: string }) => row.id === id,
      ),
    ).toBe(true);
    const updated = (
      await json(owner, "/api/management/vehicle-categories")
    ).find((row: { id: string }) => row.id === id);
    expect(
      (
        await owner.patch(`/api/management/vehicle-categories/${id}`, {
          data: { ...categoryData, version: updated.version, confirmed: true },
        })
      ).status(),
    ).toBe(200);
    expect((await dispatcher.get("/api/management/finance")).status()).toBe(
      403,
    );
    expect(JSON.stringify(messages)).not.toMatch(
      /"(?:amount|price|transactions|profit)"/,
    );
  });
  test("public and management extension pages preserve languages, themes, responsive layout and wizard state", async ({
    page,
    context,
  }) => {
    test.setTimeout(240000);
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    for (const language of ["ka", "en", "ru"]) {
      await context.addCookies([
        { name: "gat-locale", value: language, url: base },
      ]);
      for (const theme of ["light", "dark"]) {
        await page.addInitScript(
          (value) => localStorage.setItem("gatdispech-appearance", value),
          theme,
        );
        for (const width of [390, 820, 1440]) {
          await page.setViewportSize({ width, height: 900 });
          for (const url of [
            "/about",
            "/contact",
            "/drivers",
            `/drivers/${aId}`,
            "/booking",
          ]) {
            expect((await page.goto(url))?.status(), url).toBe(200);
            await expect(page.locator("html")).toHaveAttribute(
              "lang",
              language,
            );
            await expect(page.locator("html")).toHaveAttribute(
              "data-theme",
              theme,
            );
            expect(
              await page.evaluate(
                () => document.documentElement.scrollWidth <= innerWidth + 1,
              ),
            ).toBe(true);
            await expect(page.locator('a[href^="/management"]')).toHaveCount(0);
          }
        }
      }
    }
    await context.addCookies([{ name: "gat-locale", value: "en", url: base }]);
    await page.setViewportSize({ width: 390, height: 900 });
    await page.goto("/booking");
    await page.locator('input[name="vehicleCategoryId"]').first().check();
    await page.getByRole("button", { name: "Next", exact: true }).click();
    await page.getByRole("button", { name: "Next", exact: true }).click();
    await page
      .locator('input[name="manufacturer"]')
      .fill("Persisted manufacturer");
    await page.getByRole("button", { name: "Back", exact: true }).click();
    await page.getByRole("button", { name: "Back", exact: true }).click();
    await page.getByRole("button", { name: "Next", exact: true }).click();
    await page.getByRole("button", { name: "Next", exact: true }).click();
    await expect(page.locator('input[name="manufacturer"]')).toHaveValue(
      "Persisted manufacturer",
    );
    for (const [name, value] of Object.entries({
      customerName: "Browser flow",
      customerPhone: "555004131",
      manufacturer: "Toyota",
      model: "Corolla",
      productionYear: "2025",
      pickup: "Tbilisi",
      destination: "Batumi",
      transportationDate: "2027-08-02",
    }))
      await page.locator(`input[name="${name}"]`).fill(value);
    await page
      .locator('input[type="file"]')
      .setInputFiles({
        name: "vehicle.png",
        mimeType: "image/png",
        buffer: await png(),
      });
    const responsePromise = page.waitForResponse(
      (res) =>
        res.url().endsWith("/api/public/booking-requests") &&
        res.request().method() === "POST",
    );
    await page.getByRole("button", { name: "Submit request" }).click();
    const response = await responsePromise;
    expect(response.status(), await response.text()).toBe(200);
    await expect(page.getByRole("status")).toContainText("GAT-");
    await expect(page.getByRole("status")).toContainText("not confirmed");
    await page.goto("/contact");
    for (const [name, value] of Object.entries({
      fullName: "Browser contact",
      phone: "555004131",
      email: "browser-contact@test.invalid",
      subject: "Browser contact " + stamp,
    }))
      await page.locator(`input[name="${name}"]`).fill(value);
    await page.locator('textarea[name="message"]').fill("Please contact me");
    await page.getByRole("button", { name: "Send a message" }).click();
    await expect(page.getByRole("status")).toContainText(
      "message has been received",
    );
    const ownerState = await owner.storageState();
    await context.addCookies(ownerState.cookies);
    for (const language of ["ka", "en", "ru"]) {
      await context.addCookies([
        { name: "gat-locale", value: language, url: base },
      ]);
      for (const theme of ["light", "dark"]) {
        await page.addInitScript(
          (value) => localStorage.setItem("gatdispech-appearance", value),
          theme,
        );
        for (const width of [390, 820, 1440]) {
          await page.setViewportSize({ width, height: 900 });
          for (const url of [
            "/management/vehicle-categories",
            "/management/contact-messages",
            `/management/drivers/${aId}`,
            `/management/bookings/${bookingId}`,
          ]) {
            expect((await page.goto(url))?.status(), url).toBe(200);
            expect(
              await page.evaluate(
                () => document.documentElement.scrollWidth <= innerWidth + 1,
              ),
            ).toBe(true);
            await expect(page.locator("html")).toHaveAttribute(
              "lang",
              language,
            );
            await expect(page.locator("html")).toHaveAttribute(
              "data-theme",
              theme,
            );
          }
        }
      }
    }
    expect(errors).toEqual([]);
    await page.screenshot({
      path: "test-results/public-extension-management.png",
      fullPage: true,
    });
  });
});
