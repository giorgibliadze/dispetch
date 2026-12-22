import { test, expect, type Page } from "@playwright/test";
const base = process.env.PLATFORM_TEST_URL || "http://localhost:3101";
const password = "Test-Only-Passphrase-2026";
async function noOverflow(page: Page) {
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth + 1,
    ),
  ).toBe(true);
}
async function signIn(page: Page, email: string) {
  const res = await page.request.post("/api/auth/login", {
    headers: { Origin: base },
    data: { email, password, area: "management" },
  });
  expect(res.status(), await res.text()).toBe(200);
}
test("all public and management pages in all languages, themes and screen sizes", async ({
  page,
  context,
}) => {
  test.setTimeout(240000);
  const failures: string[] = [];
  page.on("pageerror", (e) => failures.push(e.message));
  for (const language of ["ka", "en", "ru"]) {
    await context.addCookies([
      { name: "gat-locale", value: language, url: base },
    ]);
    for (const theme of ["light", "dark"]) {
      await page.addInitScript(
        (mode) => localStorage.setItem("gatdispech-appearance", mode),
        theme,
      );
      for (const width of [390, 820, 1440]) {
        await page.setViewportSize({ width, height: 900 });
        await page.goto("/");
        await expect(page.locator("html")).toHaveAttribute("lang", language);
        await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
        await noOverflow(page);
        await expect(page.locator('a[href^="/management"]')).toHaveCount(0);
        await expect(
          page.getByRole("button", { name: /^(ენა|Language|Язык)$/ }),
        ).toBeVisible();
      }
    }
  }
  await signIn(page, "owner@test.invalid");
  for (const language of ["ka", "en", "ru"]) {
    await context.addCookies([
      { name: "gat-locale", value: language, url: base },
    ]);
    for (const theme of ["light", "dark"]) {
      await page.addInitScript(
        (mode) => localStorage.setItem("gatdispech-appearance", mode),
        theme,
      );
      for (const width of [390, 820, 1440]) {
        await page.setViewportSize({ width, height: 900 });
        for (const route of [
          "dashboard",
          "bookings",
          "bookings/new",
          "drivers",
          "finance",
          "analytics",
          "users",
          "settings",
          "audit",
        ]) {
          const response = await page.goto("/management/" + route);
          expect(response?.status(), route).toBe(200);
          await noOverflow(page);
          await expect(page.locator("html")).toHaveAttribute("lang", language);
          await expect(page.locator("html")).toHaveAttribute(
            "data-theme",
            theme,
          );
          await expect(page.locator(".platform-main h1")).toBeVisible();
        }
      }
    }
  }
  expect(failures).toEqual([]);
  await page.screenshot({
    path: "test-results/management-mobile-dark.png",
    fullPage: true,
  });
});
test("language and theme dropdowns persist, dismiss and navigate with keyboard", async ({
  page,
}) => {
  await page.goto("/");
  const languageButton = page.getByRole("button", {
    name: /^(ენა|Language|Язык)$/,
  });
  await languageButton.click();
  await page.getByRole("menuitemradio", { name: "English" }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await languageButton.click();
  await page.keyboard.press("Escape");
  await expect(languageButton).toHaveAttribute("aria-expanded", "false");
  const appearance = page.getByRole("button", { name: "Appearance" });
  await appearance.click();
  await page.getByRole("menuitemradio", { name: "Dark mode" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.goto("/management/login");
  await signIn(page, "owner@test.invalid");
  await page.goto("/management/bookings");
  const combo = page.getByRole("combobox").first();
  await expect(combo).toBeVisible();
  await combo.focus();
  await page.keyboard.press("ArrowDown");
  await expect(combo).toHaveAttribute("aria-expanded", "true");
  await page.keyboard.press("End");
  await page.keyboard.press("Enter");
  await expect(combo).toHaveAttribute("aria-expanded", "false");
  await combo.click();
  await page.locator("h1").click();
  await expect(combo).toHaveAttribute("aria-expanded", "false");
});
test("guest routes redirect and dispatcher HTML never includes restricted widgets", async ({
  page,
}) => {
  await page.goto("/driver/dashboard");
  await expect(page).toHaveURL(/\/driver\/login/);
  await page.goto("/management/dashboard");
  await expect(page).toHaveURL(/\/management\/login/);
  await signIn(page, "dispatcher@test.invalid");
  await page.goto("/management/dashboard");
  await expect(page.locator('a[href="/management/finance"]')).toHaveCount(0);
  await expect(page.locator('a[href="/management/analytics"]')).toHaveCount(0);
  await expect(page.locator(".platform-chart")).toHaveCount(0);
  await expect(page.locator('a[href="/management/users"]')).toHaveCount(0);
  for (const route of ["finance", "analytics", "users", "audit", "workspace"])
    expect((await page.goto("/management/" + route))?.status()).toBe(403);
});

test("driver cabinet and authentication screens preserve translations and layout", async ({
  page,
  context,
}) => {
  test.setTimeout(180000);
  await signIn(page, "owner@test.invalid");
  const drivers = await (
    await page.request.get("/api/management/drivers?q=Driver")
  ).json();
  const driver = drivers.items.find(
    (row: { user: { lastName: string } | null }) => row.user?.lastName === "1",
  );
  expect(driver).toBeTruthy();
  const login = await page.request.post("/api/auth/login", {
    headers: { Origin: base },
    data: { email: driver.user.email, password, area: "driver" },
  });
  expect(login.status()).toBe(200);
  const bookings = await (
    await page.request.get("/api/driver/bookings")
  ).json();
  expect(bookings.items.length).toBeGreaterThan(0);
  for (const language of ["ka", "en", "ru"]) {
    await context.addCookies([
      { name: "gat-locale", value: language, url: base },
    ]);
    for (const theme of ["light", "dark"]) {
      await page.addInitScript(
        (mode) => localStorage.setItem("gatdispech-appearance", mode),
        theme,
      );
      for (const width of [390, 820, 1440]) {
        await page.setViewportSize({ width, height: 900 });
        for (const route of [
          "/driver/dashboard",
          "/driver/bookings",
          `/driver/bookings/${bookings.items[0].id}`,
          "/driver/profile",
          "/driver/settings",
          "/driver/login",
          "/driver/register",
          "/driver/forgot-password",
          "/driver/reset-password",
          "/management/login",
          "/management/forgot-password",
          "/management/reset-password",
          "/terms",
        ]) {
          expect((await page.goto(route))?.status(), route).toBe(200);
          await noOverflow(page);
          await expect(page.locator("html")).toHaveAttribute("lang", language);
          await expect(page.locator("html")).toHaveAttribute(
            "data-theme",
            theme,
          );
          await expect(
            page.locator('a[href^="/management/dashboard"]'),
          ).toHaveCount(0);
        }
      }
    }
  }
  await page.goto("/driver/profile");
  await page.screenshot({
    path: "test-results/driver-profile-desktop-dark.png",
    fullPage: true,
  });
});

test("owner additional services stay isolated and reopen after navigation", async ({
  page,
}) => {
  await signIn(page, "owner@test.invalid");
  await page.goto("/management/dashboard");
  if (await page.locator(".mobile-menu").isVisible())
    await page.locator(".mobile-menu").click();
  await page.locator('a[href="/management/workspace"]').click();
  await expect(page.locator("#nav .side-btn").first()).toBeVisible();
  await expect(page.locator(".legacy-disclosure")).toBeVisible();
  await expect(page.locator('#nav [data-view="all"]')).toHaveCount(0);
  await expect(page.locator('#nav [data-view="suite:finance"]')).toHaveCount(0);
  await page.locator(".legacy-return").click();
  await expect(page.locator(".platform-main h1")).toBeVisible();
  if (await page.locator(".mobile-menu").isVisible())
    await page.locator(".mobile-menu").click();
  await page.locator('a[href="/management/workspace"]').click();
  await expect(page.locator("#nav .side-btn").first()).toBeVisible();
});

test("management booking and driver details are consistent in every locale and theme", async ({
  page,
  context,
}) => {
  test.setTimeout(90000);
  await signIn(page, "owner@test.invalid");
  const bookings = await (
      await page.request.get("/api/management/bookings")
    ).json(),
    drivers = await (await page.request.get("/api/management/drivers")).json();
  const driver = drivers.items.find((row: { user: unknown }) => row.user);
  expect(driver).toBeTruthy();
  for (const language of ["ka", "en", "ru"]) {
    await context.addCookies([
      { name: "gat-locale", value: language, url: base },
    ]);
    for (const theme of ["light", "dark"]) {
      await page.addInitScript(
        (mode) => localStorage.setItem("gatdispech-appearance", mode),
        theme,
      );
      for (const width of [390, 820, 1440]) {
        await page.setViewportSize({ width, height: 900 });
        for (const route of [
          `/management/bookings/${bookings.items[0].id}`,
          `/management/drivers/${driver.id}`,
        ]) {
          expect((await page.goto(route))?.status(), route).toBe(200);
          await noOverflow(page);
          await expect(page.locator("html")).toHaveAttribute("lang", language);
          await expect(page.locator("html")).toHaveAttribute(
            "data-theme",
            theme,
          );
          await expect(page.locator(".platform-main h1")).toBeVisible();
        }
      }
    }
  }
  await page.screenshot({
    path: "test-results/management-driver-details-dark.png",
    fullPage: true,
  });
});

test("real browser forms submit bookings, registration, recovery, login and exact finance amounts", async ({
  page,
  context,
}) => {
  test.setTimeout(90000);
  await context.addCookies([{ name: "gat-locale", value: "en", url: base }]);
  const suffix = Date.now().toString(),
    email = `browser-${suffix}@test.invalid`,
    phone = `+99557${suffix.slice(-7)}`;
  await page.goto("/");
  await page.locator("#newLoad").click();
  await expect(page.locator("#booking[open]")).toBeVisible();
  await page
    .locator('#booking input[name="vehicleCategoryId"]')
    .first()
    .check();
  await page
    .locator("#booking")
    .getByRole("button", { name: "Next", exact: true })
    .click();
  await page
    .locator("#booking")
    .getByRole("button", { name: "Next", exact: true })
    .click();
  for (const [name, value] of Object.entries({
    customerName: "Browser customer",
    customerPhone: phone,
    manufacturer: "Toyota",
    model: "Prius",
    productionYear: "2025",
    pickup: "Tbilisi",
    destination: "Batumi",
    transportationDate: "2027-02-03",
  }))
    await page.locator(`input[name="${name}"]`).fill(value);
  const submitted = page.waitForResponse(
    (res) =>
      res.url().endsWith("/api/public/booking-requests") &&
      res.request().method() === "POST",
  );
  await page
    .locator("#booking form")
    .getByRole("button", { name: "Submit request" })
    .click();
  const submission = await submitted;
  expect(submission.status(), await submission.text()).toBe(200);
  await expect(page.locator('#booking [role="status"]')).toContainText("GAT-");
  await page.goto("/driver/register");
  for (const [name, value] of Object.entries({
    firstName: "Browser",
    lastName: "Driver",
    phone,
    email,
    password,
    passwordConfirmation: password,
    vehicleDescription: "Browser transporter",
    licensePlate: "UI-2026",
    capacity: "3",
  }))
    await page.locator(`input[name="${name}"]`).fill(value);
  await page.locator('input[name="terms"]').check();
  await page
    .locator("form")
    .getByRole("button", { name: "Driver registration" })
    .click();
  await expect(page).toHaveURL(/\/driver\/dashboard/);
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(base + "/");
  await page.goto("/driver/login");
  await page.locator('input[name="email"]').fill(email);
  await page.locator('input[name="password"]').fill(password);
  await page.locator("form").getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/driver\/dashboard/);
  await page.goto("/driver/forgot-password");
  await page.locator('input[name="email"]').fill(email);
  await page
    .locator("form")
    .getByRole("button", { name: "Password recovery" })
    .click();
  await expect(page.locator('[role="status"]')).toContainText(
    "recovery instructions",
  );
  const { Pool } = await import("pg");
  const pool = new Pool({
    connectionString:
      process.env.PLATFORM_TEST_DATABASE_URL ||
      "postgresql://dispech:dispech_local@localhost:35433/dispech_multirole_e2e",
  });
  let resetUrl = "";
  try {
    const mail = await pool.query(
      'SELECT text FROM "EmailOutbox" WHERE recipient=$1 ORDER BY "createdAt" DESC LIMIT 1',
      [email],
    );
    resetUrl = mail.rows[0].text.match(/https?:\/\/\S+/)[0];
  } finally {
    await pool.end();
  }
  await page.goto(resetUrl);
  const replacement = "Browser-Replacement-Passphrase";
  await page.locator('input[name="password"]').fill(replacement);
  await page.locator('input[name="passwordConfirmation"]').fill(replacement);
  await page
    .locator("form")
    .getByRole("button", { name: "Set new password" })
    .click();
  await expect(page).toHaveURL(/\/driver\/login$/);
  await page.locator('input[name="email"]').fill(email);
  await page.locator('input[name="password"]').fill(replacement);
  await page.locator("form").getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/driver\/dashboard/);
  await page.goto("/management/login");
  await page.locator('input[name="email"]').fill("owner@test.invalid");
  await page.locator('input[name="password"]').fill(password);
  await page.locator("form").getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/management\/dashboard/);
  await page.goto("/management/finance");
  await page.locator('input[name="amount"]').fill("0.10");
  await page.locator('input[name="occurredAt"]').fill("2027-02-03");
  const form = page
    .locator("form")
    .filter({ has: page.locator('input[name="amount"]') });
  await form.getByRole("button", { name: "Save changes" }).click();
  await expect(page.locator("dialog[open]")).toBeVisible();
  const posted = page.waitForResponse(
    (res) =>
      res.url().endsWith("/api/management/finance") &&
      res.request().method() === "POST",
  );
  await page
    .locator("dialog[open]")
    .getByRole("button", { name: "Confirm change" })
    .click();
  const response = await posted;
  expect(response.status(), await response.text()).toBe(200);
  const id = (await response.json()).id;
  const ledger = await (
    await page.request.get(
      "/api/management/finance?from=2027-02-03&to=2027-02-03",
    )
  ).json();
  expect(ledger.items.find((row: { id: string }) => row.id === id).amount).toBe(
    "0.10",
  );
});
