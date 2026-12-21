import { test, expect, type Page } from "@playwright/test";

const nativeNames = { ka: "ქართული", en: "English", ru: "Русский" };
const themeNames = {
  ka: { light: "დღის რეჟიმი", dark: "ღამის რეჟიმი", auto: "სისტემური რეჟიმი" },
  en: { light: "Light mode", dark: "Dark mode", auto: "System mode" },
  ru: { light: "Светлая тема", dark: "Тёмная тема", auto: "Системная тема" },
};
async function ready(page: Page) {
  await page.goto("/");
  await expect(page.locator(".load").first()).toBeVisible();
  await expect(page.locator(".preference-trigger")).toHaveCount(2);
}
async function language(page: Page, lang: keyof typeof nativeNames) {
  await page.locator(".preference-trigger").nth(1).click();
  await page
    .getByRole("menuitemradio", { name: nativeNames[lang], exact: true })
    .click();
  await expect(page.locator("html")).toHaveAttribute("lang", lang);
}
async function theme(
  page: Page,
  lang: keyof typeof nativeNames,
  mode: "light" | "dark" | "auto",
) {
  await page.locator(".preference-trigger").first().click();
  await page
    .getByRole("menuitemradio", { name: themeNames[lang][mode], exact: true })
    .click();
  await expect(page.locator("html")).toHaveAttribute("data-theme-mode", mode);
}

for (const width of [1440, 1280, 1024, 768, 390]) {
  test(`preferences and layout across all languages/themes at ${width}px`, async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.setViewportSize({ width, height: 1000 });
    await ready(page);
    for (const lang of ["ka", "en", "ru"] as const) {
      await language(page, lang);
      await expect(page.locator(".preference-code")).toHaveText(
        lang.toUpperCase(),
      );
      for (const mode of ["light", "dark", "auto"] as const) {
        await theme(page, lang, mode);
        await expect
          .poll(() =>
            page.evaluate(
              () => document.documentElement.scrollWidth <= innerWidth,
            ),
          )
          .toBe(true);
        const triggers = await page
          .locator(".preference-trigger")
          .evaluateAll((elements) =>
            elements.map((element) => {
              const r = element.getBoundingClientRect();
              return { height: r.height, top: r.top };
            }),
          );
        expect(triggers[0]).toEqual(triggers[1]);
        await page.locator(".preference-trigger").first().click();
        await expect(
          page.getByRole("menuitemradio", {
            name: themeNames[lang][mode],
            exact: true,
          }),
        ).toHaveAttribute("aria-checked", "true");
        const menu = await page.getByRole("menu").boundingBox();
        expect(menu!.x).toBeGreaterThanOrEqual(0);
        expect(menu!.x + menu!.width).toBeLessThanOrEqual(width);
        await page.screenshot({
          path: `docs/screenshots/refined-${width}-${lang}-${mode}.png`,
          fullPage: true,
          animations: "disabled",
        });
        await page.keyboard.press("Escape");
        await page.locator(".preference-trigger").nth(1).click();
        await expect(
          page.getByRole("menuitemradio", {
            name: nativeNames[lang],
            exact: true,
          }),
        ).toHaveAttribute("aria-checked", "true");
        await expect(
          page.getByRole("menu").locator("svg.preference-flag"),
        ).toHaveCount(3);
        await page.keyboard.press("Escape");
      }
    }
    expect(errors).toEqual([]);
  });
}

test("dropdown keyboard, outside dismissal, persistence and system mode", async ({
  page,
}) => {
  await ready(page);
  const trigger = page.locator(".preference-trigger").nth(1);
  await trigger.focus();
  await page.keyboard.press("ArrowDown");
  await expect(
    page.getByRole("menuitemradio", { name: "ქართული", exact: true }),
  ).toBeFocused();
  await page.keyboard.press("End");
  await expect(
    page.getByRole("menuitemradio", { name: "Русский", exact: true }),
  ).toBeFocused();
  await page.keyboard.press("Home");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(trigger).toBeFocused();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await trigger.click();
  await page.locator("#heading").click();
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
  await trigger.click();
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
  await trigger.click();
  await page.keyboard.press("Tab");
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
  await theme(page, "en", "dark");
  await page.reload();
  await expect(page.locator(".load").first()).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  expect(
    await page.evaluate(() => localStorage.getItem("autoload-language")),
  ).toBe("en");
  expect(
    await page.evaluate(() => localStorage.getItem("gatdispech-appearance")),
  ).toBe("dark");
  await theme(page, "en", "auto");
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.emulateMedia({ colorScheme: "light" });
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
});

test("saved dark theme applies before deferred scripts and honors reduced motion", async ({
  page,
}) => {
  await page.addInitScript(() =>
    localStorage.setItem("gatdispech-appearance", "dark"),
  );
  await page.route("**/theme.js", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1200));
    await route.continue();
  });
  await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(page.locator(".load").first()).toBeVisible();
  expect(
    await page
      .locator(".preference-trigger")
      .first()
      .evaluate((el) => getComputedStyle(el).transitionDuration),
  ).toBe("0s");
});

test("refined forms and service cards in all languages and palettes", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.setViewportSize({ width: 1280, height: 1000 });
  await ready(page);
  for (const lang of ["ka", "en", "ru"] as const) {
    await language(page, lang);
    for (const mode of ["light", "dark"] as const) {
      await theme(page, lang, mode);
      await page.locator('[data-view="all"]').click();
      await page.locator("#newLoad").click();
      await expect(page.locator("#dialog")).toBeVisible();
      const rect = await page.locator("#dialog").boundingBox();
      expect(rect!.x).toBeGreaterThanOrEqual(0);
      expect(rect!.x + rect!.width).toBeLessThanOrEqual(1280);
      await page.screenshot({
        path: `docs/screenshots/refined-form-${lang}-${mode}.png`,
        fullPage: true,
        animations: "disabled",
      });
      await page.keyboard.press("Escape");
      for (const view of [
        "drivers",
        "authorizations",
        "notary",
        "suite:track",
        "suite:finance",
        "suite:booking",
        "suite:dealer",
        "suite:port",
        "suite:sos",
        "suite:referrals",
        "suite:notices",
      ]) {
        await page.locator(`[data-view="${view}"]`).click();
        await expect(page.locator(`[data-view="${view}"]`)).toHaveClass(
          /active/,
        );
        expect(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        ).toBe(true);
      }
    }
  }
  expect(errors).toEqual([]);
});

test("opening dropdowns preserves layout and text has accessible contrast", async ({
  page,
}) => {
  await ready(page);
  for (const mode of ["light", "dark"] as const) {
    await theme(page, "ka", mode);
    const before = await page.locator("#heading").boundingBox();
    await page.locator(".preference-trigger").first().click();
    expect(await page.locator("#heading").boundingBox()).toEqual(before);
    await page.locator(".intro .primary").evaluate(async (element) => {
      await Promise.all(
        element
          .getAnimations()
          .map((animation) => animation.finished.catch(() => {})),
      );
    });
    const ratios = await page
      .locator('.preference-option[aria-checked="true"], .intro .primary')
      .evaluateAll((elements) => {
        function luminance(color: string) {
          const rgb = color
            .match(/[\d.]+/g)!
            .slice(0, 3)
            .map((v) => Number(v) / 255)
            .map((v) =>
              v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4,
            );
          return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
        }
        return elements.map((element) => {
          const style = getComputedStyle(element);
          const a = luminance(style.color),
            b = luminance(style.backgroundColor);
          return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
        });
      });
    for (const ratio of ratios) expect(ratio).toBeGreaterThanOrEqual(4.5);
    await page.keyboard.press("Escape");
  }
});
