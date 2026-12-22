import {
  test,
  expect,
  request,
  type APIRequestContext,
} from "@playwright/test";
import { spawn, type ChildProcess } from "node:child_process";
import { once } from "node:events";
import { createServer } from "node:net";
import { randomUUID } from "node:crypto";
import { Pool } from "pg";
import sharp from "sharp";

test("driver, public request, assignment and completed status survive logout and an application restart", async () => {
  test.setTimeout(120000);
  const databaseUrl =
    process.env.PLATFORM_TEST_DATABASE_URL ||
    "postgresql://dispech:dispech_local@localhost:35433/dispech_multirole_e2e";
  if (new URL(databaseUrl).pathname !== "/dispech_multirole_e2e")
    throw new Error("Restart verification requires the isolated test database");
  const pool = new Pool({ connectionString: databaseUrl });
  const password = "Test-Only-Passphrase-2026",
    stamp = Date.now().toString();
  const email = `restart-${stamp}@test.invalid`;
  let child: ChildProcess | undefined;
  let clients: APIRequestContext[] = [];
  async function stop() {
    await Promise.all(clients.map((client) => client.dispose()));
    clients = [];
    if (child && child.exitCode === null) {
      const exited = once(child, "exit");
      child.kill("SIGTERM");
      await exited;
    }
    child = undefined;
  }
  async function start() {
    const socket = createServer();
    socket.listen(0, "127.0.0.1");
    await once(socket, "listening");
    const port = (socket.address() as { port: number }).port;
    await new Promise<void>((resolve) => socket.close(() => resolve()));
    const baseURL = `http://localhost:${port}`;
    child = spawn(
      process.execPath,
      ["node_modules/next/dist/bin/next", "start", "-p", String(port)],
      {
        cwd: process.cwd(),
        env: {
          ...process.env,
          DATABASE_URL: databaseUrl,
          APP_URL: baseURL,
          NODE_ENV: "production",
        },
        stdio: "ignore",
      },
    );
    await expect
      .poll(
        async () => {
          if (child?.exitCode !== null)
            throw new Error("Isolated application failed to start");
          try {
            return (await fetch(baseURL + "/api/public/vehicle-categories"))
              .status;
          } catch {
            return 0;
          }
        },
        { timeout: 20000 },
      )
      .toBe(200);
    const make = async () => {
      const client = await request.newContext({
        baseURL,
        extraHTTPHeaders: { Origin: baseURL },
      });
      clients.push(client);
      return client;
    };
    return {
      owner: await make(),
      dispatcher: await make(),
      driver: await make(),
      guest: await make(),
    };
  }
  async function login(
    api: APIRequestContext,
    email: string,
    area = "management",
  ) {
    const response = await api.post("/api/auth/login", {
      data: { email, password, area },
    });
    expect(response.status(), await response.text()).toBe(200);
  }
  async function json(api: APIRequestContext, path: string) {
    const response = await api.get(path);
    expect(response.status(), await response.text()).toBe(200);
    return response.json();
  }
  async function write(
    api: APIRequestContext,
    path: string,
    data: unknown,
    method = "POST",
  ) {
    const response = await api.fetch(path, { method, data });
    expect(response.status(), await response.text()).toBe(200);
    return response.json();
  }
  try {
    let app = await start();
    await login(app.owner, "owner@test.invalid");
    await login(app.dispatcher, "dispatcher@test.invalid");
    await write(app.driver, "/api/auth/register", {
      firstName: "Restart",
      lastName: stamp,
      email,
      phone: `+99559${stamp.slice(-7)}`,
      password,
      passwordConfirmation: password,
      vehicleDescription: "Restart transporter",
      licensePlate: "RESTART",
      capacity: 4,
      terms: true,
    });
    let profile = await json(app.driver, "/api/driver/public-profile");
    const id = profile.id;
    for (const actor of [app.owner, app.dispatcher])
      expect(
        (await json(actor, "/api/management/drivers?q=" + email)).items.some(
          (item: { id: string }) => item.id === id,
        ),
      ).toBe(true);
    expect((await app.guest.get("/api/public/drivers/" + id)).status()).toBe(
      404,
    );
    const categories = await json(app.guest, "/api/public/vehicle-categories");
    const categoryId = categories.find(
      (category: { slug: string }) => category.slug === "small",
    ).id;
    await write(
      app.driver,
      "/api/driver/public-profile",
      {
        publicDisplayName: `Restart ${stamp}`,
        publicDescription: "Reviewed driver",
        vehicleDescription: "Restart transporter",
        categoryIds: [categoryId],
        serviceAreas: ["Tbilisi"],
        availability: "AVAILABLE",
        publicConsent: true,
        version: profile.version,
      },
      "PATCH",
    );
    await write(app.dispatcher, `/api/management/drivers/${id}/approval`, {
      status: "APPROVED",
      reason: "Isolated restart verification",
      confirmed: true,
    });
    const image = await sharp({
      create: { width: 48, height: 32, channels: 3, background: "#d75a13" },
    })
      .png()
      .toBuffer();
    const upload = await app.driver.post("/api/driver/photos", {
      multipart: {
        kind: "PROFILE",
        image: { name: "restart.png", mimeType: "image/png", buffer: image },
      },
    });
    expect(upload.status(), await upload.text()).toBe(200);
    profile = await json(
      app.owner,
      `/api/management/drivers/${id}/public-profile`,
    );
    await write(
      app.owner,
      `/api/management/drivers/${id}/public-profile`,
      {
        publish: true,
        approveCapabilities: true,
        version: profile.version,
        confirmed: true,
        reason: "Isolated review",
      },
      "PATCH",
    );
    expect(
      (
        await json(
          app.guest,
          "/api/public/drivers?categoryId=" +
            categoryId +
            "&q=" +
            encodeURIComponent(`Restart ${stamp}`),
        )
      ).items.some((item: { id: string }) => item.id === id),
    ).toBe(true);
    const publicProfile = await json(app.guest, "/api/public/drivers/" + id);
    const imageId = publicProfile.photos.find(
      (photo: { kind: string }) => photo.kind === "PROFILE",
    ).imageId;
    const media = await app.guest.get("/api/media/" + imageId);
    expect(media.status()).toBe(200);
    const storedBytes = await media.body();
    const submissionKey = randomUUID();
    const receipt = await write(app.guest, "/api/public/booking-requests", {
      idempotencyKey: submissionKey,
      vehicleCategoryId: categoryId,
      preferredDriverId: id,
      customerName: "Restart customer",
      customerPhone: "555004131",
      customerEmail: "restart-customer@test.invalid",
      manufacturer: "Toyota",
      model: "Yaris",
      productionYear: 2025,
      vehicleCondition: "RUNNING",
      vehicleAdditionalInfo: "Durable details",
      pickup: "Tbilisi",
      destination: "Batumi",
      transportationDate: "2027-08-01",
      preferredTime: "10:30",
      customerNote: "Durable note",
    });
    let booking = (
      await json(app.owner, "/api/management/bookings?q=" + receipt.reference)
    ).items[0];
    expect(booking.assignedDriverId).toBeNull();
    expect(
      (
        await json(
          app.dispatcher,
          "/api/management/bookings?q=" + receipt.reference,
        )
      ).items,
    ).toHaveLength(1);
    await write(
      app.dispatcher,
      `/api/management/bookings/${booking.id}/assignment`,
      {
        driverId: id,
        version: booking.version,
        confirmed: true,
        reason: "Isolated assignment",
      },
    );
    booking = await json(app.owner, `/api/management/bookings/${booking.id}`);
    // Price is a synthetic legacy fixture; unpriced requests cannot be completed.
    await pool.query('UPDATE "Booking" SET "priceSnapshot"=10.00 WHERE id=$1', [
      booking.id,
    ]);
    await write(app.owner, `/api/management/bookings/${booking.id}/status`, {
      status: "COMPLETED",
      version: booking.version,
      confirmed: true,
    });
    await write(app.driver, "/api/auth/logout", {});
    expect((await app.driver.get("/api/driver/bookings")).status()).toBe(401);
    await login(app.driver, email, "driver");
    expect(
      (await json(app.driver, `/api/driver/bookings/${booking.id}`)).status,
    ).toBe("COMPLETED");
    await stop();
    app = await start();
    await login(app.driver, email, "driver");
    await login(app.owner, "owner@test.invalid");
    await login(app.dispatcher, "dispatcher@test.invalid");
    const restored = await json(
      app.driver,
      `/api/driver/bookings/${booking.id}`,
    );
    expect(restored).toMatchObject({
      reference: receipt.reference,
      status: "COMPLETED",
      customerNote: "Durable note",
    });
    const detail = await json(
      app.owner,
      `/api/management/bookings/${booking.id}`,
    );
    expect(detail).toMatchObject({
      status: "COMPLETED",
      assignedDriverId: id,
      preferredDriverId: id,
      vehicleCategoryId: categoryId,
    });
    expect(detail.assignmentHistory).toHaveLength(1);
    expect(detail.statusHistory).toHaveLength(2);
    expect(
      (
        await json(
          app.dispatcher,
          "/api/management/bookings?q=" + receipt.reference,
        )
      ).items,
    ).toHaveLength(1);
    expect((await app.dispatcher.get("/api/management/finance")).status()).toBe(
      403,
    );
    expect(
      (await app.guest.get(`/api/management/bookings/${booking.id}`)).status(),
    ).toBe(401);
    expect((await app.driver.get("/api/management/drivers")).status()).toBe(
      403,
    );
    expect((await json(app.guest, "/api/public/drivers/" + id)).id).toBe(id);
    const restoredMedia = await app.guest.get("/api/media/" + imageId);
    expect(restoredMedia.status()).toBe(200);
    expect(await restoredMedia.body()).toEqual(storedBytes);
    const { rows } = await pool.query(
      'SELECT b.status, b."assignedDriverId", b."preferredDriverId", b."vehicleCategoryId", b."completionDate", u.role FROM "Booking" b JOIN "Driver" d ON d.id=b."assignedDriverId" JOIN "User" u ON u.id=d."userId" WHERE b."submissionKey"=$1',
      [submissionKey],
    );
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      status: "COMPLETED",
      assignedDriverId: id,
      preferredDriverId: id,
      vehicleCategoryId: categoryId,
      role: "DRIVER",
    });
    expect(rows[0].completionDate).toBeTruthy();
  } finally {
    await stop();
    await pool.end();
  }
});
