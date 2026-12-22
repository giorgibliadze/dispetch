import { test, expect } from "@playwright/test";
import { Pool } from "pg";
import { companyPageCopy } from "../../src/lib/company-page-copy";
import { translator } from "../../src/lib/platform-i18n";
const base = process.env.PLATFORM_TEST_URL || "http://localhost:3101";
const connectionString =
  process.env.PLATFORM_TEST_DATABASE_URL ||
  "postgresql://dispech:dispech_local@localhost:35433/dispech_multirole_e2e";

test("About and Contact retain their frame, localized content and images at all six requested widths", async ({
  page,
  context,
}) => {
  test.setTimeout(180000);
  const failures: string[] = [];
  page.on("pageerror", (error) => failures.push(error.message));
  for (const language of ["ka", "en", "ru"] as const) {
    const p = companyPageCopy(language);
    await context.addCookies([
      { name: "gat-locale", value: language, url: base },
    ]);
    for (const theme of ["light", "dark"]) {
      await page.addInitScript(
        (mode) => localStorage.setItem("gatdispech-appearance", mode),
        theme,
      );
      for (const width of [1920, 1440, 1280, 1024, 768, 390]) {
        await page.setViewportSize({ width, height: 960 });
        for (const route of ["about", "contact"] as const) {
          expect((await page.goto("/" + route))?.status()).toBe(200);
          const content = page.locator("[data-company-page]");
          await expect(page.locator("html")).toHaveAttribute("lang", language);
          await expect(page.locator("html")).toHaveAttribute(
            "data-theme",
            theme,
          );
          await expect(page).toHaveTitle(
            p(route === "about" ? "aboutTitle" : "contactTitle"),
          );
          expect(
            await page
              .locator('meta[name="description"]')
              .getAttribute("content"),
          ).toBe(
            p(route === "about" ? "aboutDescription" : "contactDescription"),
          );
          await expect(
            page.locator('meta[property="og:locale"]'),
          ).toHaveAttribute(
            "content",
            { ka: "ka_GE", en: "en_US", ru: "ru_RU" }[language],
          );
          await expect(page.locator(".platform-main h1")).toHaveCount(1);
          expect(
            await page.evaluate(
              () => document.documentElement.scrollWidth <= innerWidth + 1,
            ),
            `${route} ${language} ${theme} ${width}`,
          ).toBe(true);
          for (const image of await content.locator("img").all()) {
            await image.scrollIntoViewIfNeeded();
            await expect
              .poll(() =>
                image.evaluate(
                  (img: HTMLImageElement) =>
                    img.complete && img.naturalWidth > 0,
                ),
              )
              .toBe(true);
            expect(await image.getAttribute("alt")).toBeTruthy();
            expect(await image.getAttribute("src")).toMatch(
              /^\/_next\/image\?/,
            );
          }
          const schema = await content
            .locator('script[type="application/ld+json"]')
            .textContent();
          const graph = JSON.parse(schema!)["@graph"];
          expect(graph[0]["@type"]).toBe("Organization");
          expect(graph[1]["@type"]).toBe(
            route === "about" ? "AboutPage" : "ContactPage",
          );
          expect(graph[1].inLanguage).toBe(language);
          if (route === "about") {
            await expect(content.locator("#how-we-work ol > li")).toHaveCount(
              5,
            );
            await expect(content.locator('a[href="/booking"]')).toHaveCount(3);
          } else {
            await expect(content.locator("details")).toHaveCount(5);
            await expect(content.locator("iframe")).toHaveCount(0);
            const first = content.locator("summary").first();
            await first.focus();
            await page.keyboard.press("Enter");
            await expect(content.locator("details").first()).toHaveAttribute(
              "open",
              "",
            );
            await page.keyboard.press("Space");
            await expect(
              content.locator("details").first(),
            ).not.toHaveAttribute("open", "");
          }
          if (language === "ka" && [1440, 390].includes(width))
            await page.screenshot({
              path: `test-results/${route}-${theme}-${width}.png`,
              fullPage: true,
            });
        }
      }
    }
  }
  expect(failures).toEqual([]);
});

for (const language of ["ka", "en", "ru"] as const) {
  test(`Contact validation, failure recovery and actual PostgreSQL persistence — ${language}`, async ({
    page,
    context,
  }) => {
    if (new URL(connectionString).pathname !== "/dispech_multirole_e2e")
      throw new Error("An isolated test database is required");
    const pool = new Pool({ connectionString }),
      p = companyPageCopy(language),
      t = translator(language);
    const subject = `Contact page ${language} ${Date.now()}`;
    try {
      await pool.query(
        'UPDATE "RateLimitBucket" SET "resetAt"=NOW()-INTERVAL \'1 second\'',
      );
      await context.addCookies([
        { name: "gat-locale", value: language, url: base },
      ]);
      await page.setViewportSize({
        width: language === "ka" ? 390 : 1440,
        height: 960,
      });
      await page.goto("/contact");
      const form = page.locator("[data-company-page] form"),
        button = form.getByRole("button", {
          name: p("sendMessage"),
          exact: true,
        });
      await button.click();
      await expect(form.getByRole("alert")).toHaveText(p("validation"));
      await expect(form.locator('[name="fullName"]')).toBeFocused();
      const values = {
        fullName: "Company page test",
        phone: "555004131",
        email: "company-page@test.invalid",
        subject,
        message: "Please help coordinate a transportation request.",
      };
      for (const [name, value] of Object.entries(values))
        await form.locator(`[name="${name}"]`).fill(value);
      await form.locator('[name="email"]').fill("invalid-email");
      await button.click();
      await expect(form.locator('[name="email"]')).toBeFocused();
      await expect(form.locator("#contact-email-error")).toHaveText(
        p("emailError"),
      );
      await form.locator('[name="email"]').fill(values.email);
      await page.route("**/api/public/contact", (route) =>
        route.fulfill({ status: 503, json: { error: "SERVER_ERROR" } }),
      );
      await button.click();
      await expect(form.getByRole("alert")).toHaveText(t("error"));
      for (const [name, value] of Object.entries(values))
        await expect(form.locator(`[name="${name}"]`)).toHaveValue(value);
      expect(
        (
          await pool.query(
            'SELECT count(*)::int AS count FROM "ContactMessage" WHERE subject=$1',
            [subject],
          )
        ).rows[0].count,
      ).toBe(0);
      await page.unroute("**/api/public/contact");
      const response = page.waitForResponse(
        (res) =>
          res.url().endsWith("/api/public/contact") &&
          res.request().method() === "POST",
      );
      await form.evaluate((element: HTMLFormElement) => {
        element.requestSubmit();
        element.requestSubmit();
      });
      expect((await response).status()).toBe(200);
      await expect(form.getByRole("status")).toHaveText(t("contactSuccess"));
      const { rows } = await pool.query(
        'SELECT "fullName", phone, email, subject, message, status FROM "ContactMessage" WHERE subject=$1',
        [subject],
      );
      expect(rows).toEqual([{ ...values, status: "NEW" }]);
    } finally {
      await pool.end();
    }
  });
}

test("both pages have accessible scoped content and functional booking/driver links", async ({
  page,
}) => {
  const axePath =
    "node_modules/.pnpm/axe-core@4.14.1/node_modules/axe-core/axe.min.js";
  for (const theme of ["light", "dark"]) {
    await page.addInitScript(
      (mode) => localStorage.setItem("gatdispech-appearance", mode),
      theme,
    );
    for (const route of ["about", "contact"]) {
      await page.goto("/" + route);
      await page.addScriptTag({ path: axePath });
      const violations = await page.evaluate(async () => {
        const axe = (
          window as unknown as {
            axe: {
              run: (
                context: string,
                options: unknown,
              ) => Promise<{
                violations: { id: string; nodes: { html: string }[] }[];
              }>;
            };
          }
        ).axe;
        return (
          await axe.run("[data-company-page]", {
            runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa"] },
          })
        ).violations.map((item) => ({
          id: item.id,
          nodes: item.nodes.map((node) => node.html),
        }));
      });
      expect(violations, `${route} ${theme}`).toEqual([]);
    }
  }
  await page.locator('[data-company-page] a[href="/booking"]').first().click();
  await expect(page).toHaveURL(base + "/booking");
  await page.goto("/contact");
  await page
    .locator('[data-company-page] a[href="/driver/register"]')
    .first()
    .click();
  await expect(page).toHaveURL(base + "/driver/register");
});
