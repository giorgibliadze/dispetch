import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { translator, type Locale } from "../../src/lib/platform-i18n";
export async function businessBrowserChecks(input: {
  base: string;
  emails: string[];
  password: string;
  driverId: string;
  categoryId: string;
  customerId: string;
  bookingId: string;
  image: Buffer;
  prefix: string;
  date: string;
  resetLimits: () => Promise<unknown>;
}) {
  const browser = await chromium.launch({ headless: true });
  const errors: string[] = [];
  let checks = 0;
  const artifacts = "/tmp/dispech-business-ui";
  await mkdir(artifacts, { recursive: true });
  try {
    for (const language of ["ka", "en", "ru"] as Locale[]) {
      const t = translator(language);
      for (const theme of ["light", "dark"])
        for (const width of [390, 820, 1440]) {
          for (const role of [
            "owner",
            "dispatcher",
            "driver",
            "public",
          ] as const) {
            const context = await browser.newContext({
              viewport: { width, height: 900 },
              colorScheme: theme as "light" | "dark",
            });
            await context.addCookies([
              { name: "gat-locale", value: language, url: input.base },
            ]);
            if (role !== "public") {
              await input.resetLimits();
              const index =
                role === "owner" ? 0 : role === "dispatcher" ? 1 : 3;
              const login = await context.request.post(
                input.base + "/api/auth/login",
                {
                  headers: { Origin: input.base },
                  data: {
                    email: input.emails[index],
                    password: input.password,
                    area: role === "driver" ? "driver" : "management",
                  },
                },
              );
              assert.equal(
                login.status(),
                200,
                "Browser-context authentication",
              );
            }
            await context.addInitScript(
              (mode) => localStorage.setItem("gatdispech-appearance", mode),
              theme,
            );
            const page = await context.newPage();
            page.on("pageerror", (error) => errors.push(error.message));
            const routes =
              role === "owner"
                ? [
                    "/management/bookings",
                    `/management/bookings/${input.bookingId}`,
                    `/management/drivers/${input.driverId}`,
                    "/management/users",
                    `/management/customers/${input.customerId}`,
                    "/management/prices",
                    "/management/services",
                    "/management/finance",
                    "/management/settings",
                  ]
                : role === "dispatcher"
                  ? [
                      "/management/dashboard",
                      "/management/bookings",
                      "/management/bookings/new",
                    ]
                  : role === "driver"
                    ? ["/driver/profile", "/driver/bookings"]
                    : ["/", "/booking"];
            for (const route of routes) {
              const response = await page.goto(input.base + route);
              assert.equal(
                response?.status(),
                200,
                `${role} ${route} ${language}/${theme}/${width}`,
              );
              assert(
                !new URL(page.url()).pathname.endsWith("/login"),
                `${role} authenticated navigation`,
              );
              await page.locator("header.top").waitFor();
              assert.equal(
                await page.locator("html").getAttribute("lang"),
                language,
              );
              assert.equal(
                await page.locator("html").getAttribute("data-theme"),
                theme,
              );
              assert(
                await page.evaluate(
                  () => document.documentElement.scrollWidth <= innerWidth + 1,
                ),
                `Horizontal overflow: ${role} ${route} ${language}/${theme}/${width}`,
              );
              if (role === "dispatcher")
                assert.equal(
                  await page
                    .locator(
                      'nav a[href="/management/finance"],nav a[href="/management/analytics"],nav a[href="/management/services"]',
                    )
                    .count(),
                  0,
                );
              if (role === "public")
                assert.equal(
                  await page.locator('a[href^="/management"]').count(),
                  0,
                );
              if (
                language === "ka" &&
                theme === "light" &&
                [390, 1440].includes(width)
              )
                await page.screenshot({
                  path: `${artifacts}/${role}-${route.replaceAll("/", "-")}-${width}.png`,
                  fullPage: true,
                });
              checks++;
            }
            if (role === "public") {
              await page.goto(
                input.base +
                  `/booking?categoryId=${input.categoryId}&preferredDriverId=${input.driverId}`,
              );
              const flow = page.locator(".booking-flow");
              const next = () =>
                flow
                  .getByRole("button", { name: t("next"), exact: true })
                  .click();
              await flow.locator('input[name="serviceId"]').first().waitFor();
              await next();
              await next();
              await flow.locator(".driver-card").first().waitFor();
              await next();
              const partial = flow
                .getByRole("button")
                .filter({ hasText: t("partial") })
                .first();
              await partial.waitFor();
              assert(
                (await flow
                  .getByRole("button")
                  .filter({ hasText: t("occupied") })
                  .count()) > 0,
                "Occupied calendar day",
              );
              assert(
                (await flow
                  .getByRole("button")
                  .filter({ hasText: t("rest") })
                  .count()) > 0,
                "Unavailable calendar day",
              );
              await partial.click();
              await flow
                .locator("select")
                .selectOption("10:00", { force: true });
              assert.equal(
                await flow.locator('select option[value="09:00"]').count(),
                0,
                "Occupied time is not selectable",
              );
              assert(
                await page.evaluate(
                  () => document.documentElement.scrollWidth <= innerWidth + 1,
                ),
                "Calendar has no horizontal overflow",
              );
              await next();
              await flow.locator('input[name="personalId"]').waitFor();
              checks++;
            }
            const languageButton = page.getByRole("button", {
              name: /^(Language|ენა|Язык)$/,
            });
            await languageButton.click();
            await page.getByRole("menu").waitFor();
            await page.keyboard.press("Escape");
            assert.equal(
              await languageButton.getAttribute("aria-expanded"),
              "false",
            );
            await page.keyboard.press("Tab");
            await context.close();
          }
        }
      console.log(
        `Browser layout checks passed for ${language}: OWNER/DISPATCHER/DRIVER/public, light/dark, 390/820/1440px.`,
      );
      // Exercise all seven booking stages in each language, using synthetic data only.
      await input.resetLimits();
      const context = await browser.newContext({
        viewport: { width: 1440, height: 900 },
      });
      await context.addCookies([
        { name: "gat-locale", value: language, url: input.base },
      ]);
      const page = await context.newPage();
      page.on("pageerror", (e) => errors.push(e.message));
      await page.goto(input.base + "/booking?serviceId=service-fuel");
      const flow = page.locator(".booking-flow");
      await flow
        .locator('input[type="radio"][name="serviceId"]')
        .first()
        .waitFor();
      const next = () => flow.locator(".modal-actions button.primary").click();
      await next();
      await next();
      await next();
      await flow.locator('input[type="date"]').fill(input.date);
      await flow.locator('input[type="time"]').fill("17:00");
      await next();
      for (const [name, value] of Object.entries({
        firstName: "Browser",
        lastName: "Synthetic",
        customerPhone: "+995555009913",
        customerEmail: `${input.prefix}-${language}@test.invalid`,
        personalId: "00011223344",
        pickup: "Synthetic location",
      }))
        await flow.locator(`input[name="${name}"]`).fill(value);
      await flow.locator('input[type="file"]').first().setInputFiles({
        name: "synthetic.png",
        mimeType: "image/png",
        buffer: input.image,
      });
      await flow
        .locator('select[name="fuelType"]')
        .selectOption("DIESEL", { force: true });
      await flow.locator('input[name="fuelLitres"]').fill("10");
      await flow.locator('input[type="checkbox"]').check();
      await next();
      await flow
        .getByRole("heading", { name: t("summary"), exact: true })
        .first()
        .waitFor();
      await flow.locator(".modal-actions button.primary").click();
      await flow.getByRole("status").filter({ hasText: "GAT-" }).waitFor();
      assert.equal(
        await flow.locator('input[name="personalId"]').count(),
        0,
        "Sensitive inputs cleared after committed success",
      );
      await context.close();
      console.log(`Browser booking submission passed in ${language}.`);
    }
    assert.deepEqual(errors, [], "No browser runtime errors");
    console.log(
      `${checks} responsive role/page combinations passed; all-language booking submissions, dropdown Escape handling, private navigation and no horizontal overflow. Screenshots: ${artifacts}`,
    );
  } finally {
    await browser.close();
  }
}

export async function businessDocumentBrowserChecks(input: {
  base: string;
  emails: string[];
  password: string;
  driverId: string;
  image: Buffer;
  resetLimits: () => Promise<unknown>;
}) {
  const browser = await chromium.launch({ headless: true });
  const t = translator("en");
  try {
    const driver = await browser.newContext();
    await driver.addCookies([
      { name: "gat-locale", value: "en", url: input.base },
    ]);
    await input.resetLimits();
    assert.equal(
      (
        await driver.request.post(input.base + "/api/auth/login", {
          headers: { Origin: input.base },
          data: {
            email: input.emails[3],
            password: input.password,
            area: "driver",
          },
        })
      ).status(),
      200,
    );
    const page = await driver.newPage();
    await page.goto(input.base + "/driver/profile");
    const docs = page.getByRole("region", {
      name: t("documents"),
      exact: true,
    });
    async function upload() {
      await docs
        .locator('select[name="kind"]')
        .selectOption("LICENSE_BACK", { force: true });
      await docs
        .locator('input[type="file"]')
        .setInputFiles({
          name: "synthetic.png",
          mimeType: "image/png",
          buffer: input.image,
        });
      await docs.locator('img[alt="Preview"]').waitFor();
      const response = page.waitForResponse(
        (r) =>
          r.url().endsWith("/api/private-documents") &&
          r.request().method() === "POST",
      );
      await docs
        .getByRole("button", { name: t("upload"), exact: true })
        .click();
      const result = await response;
      assert.equal(result.status(), 200);
      const saved = (await result.json()).document;
      await docs
        .locator(`a[href="/api/private-documents/${saved.id}"]`)
        .waitFor();
      await docs.locator('img[alt="Preview"]').waitFor({ state: "detached" });
      return saved.id as string;
    }
    const first = await upload(),
      replacement = await upload();
    assert.notEqual(first, replacement);
    assert.equal(
      await docs.locator(`a[href="/api/private-documents/${first}"]`).count(),
      0,
    );
    assert.equal(
      (
        await driver.request.get(input.base + `/api/private-documents/${first}`)
      ).status(),
      404,
    );
    assert.equal(
      (
        await driver.request.get(
          input.base + `/api/private-documents/${replacement}`,
        )
      ).status(),
      200,
    );
    const owner = await browser.newContext();
    await owner.addCookies([
      { name: "gat-locale", value: "en", url: input.base },
    ]);
    assert.equal(
      (
        await owner.request.post(input.base + "/api/auth/login", {
          headers: { Origin: input.base },
          data: {
            email: input.emails[0],
            password: input.password,
            area: "management",
          },
        })
      ).status(),
      200,
    );
    const review = await owner.newPage();
    await review.goto(input.base + `/management/drivers/${input.driverId}`);
    const region = review.getByRole("region", {
      name: t("documents"),
      exact: true,
    });
    await region
      .locator('select[name="status"]')
      .selectOption("APPROVED", { force: true });
    await region
      .locator('textarea[name="reviewNote"]')
      .fill("Synthetic browser document review");
    await region
      .locator("form")
      .last()
      .getByRole("button", { name: t("save"), exact: true })
      .click();
    const response = review.waitForResponse(
      (r) =>
        r.url().endsWith(`/api/private-documents/${replacement}`) &&
        r.request().method() === "PATCH",
    );
    await review
      .getByRole("dialog")
      .getByRole("button", { name: t("confirm"), exact: true })
      .click();
    assert.equal((await response).status(), 200);
    await region
      .locator("p")
      .filter({ hasText: t("APPROVED") })
      .first()
      .waitFor();
    await page.bringToFront();
    await page.evaluate(() => window.dispatchEvent(new Event("focus")));
    await docs
      .locator("p")
      .filter({ hasText: t("APPROVED") })
      .first()
      .waitFor();
    console.log(
      "Document browser flow passed: private preview, actual XHR upload, replacement, authenticated delivery, owner review and refreshed driver status.",
    );
  } finally {
    await browser.close();
  }
}
