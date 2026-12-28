import { test, expect, type Page } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import vm from "node:vm";
const commit = "5e91666";
const original = (file: string) =>
  execFileSync("git", ["show", `${commit}:${file}`], {
    encoding: "utf8",
    maxBuffer: 4 * 1024 * 1024,
  });
const cssFiles = [
  "public/style.css",
  "src/styles/refinement.css",
  "src/styles/design-system.css",
];
const selectors = [
  ".sidebar",
  ".brand",
  ".top",
  "main",
  ".intro",
  "h1",
  ".stats",
  ".stat",
  ".board-title",
  ".filters",
  ".details",
  ".support",
  "footer",
];
async function geometry(page: Page) {
  return page.evaluate(
    (selectors) =>
      Object.fromEntries(
        selectors.map((selector) => {
          const node = document.querySelector(selector)!;
          const rect = node.getBoundingClientRect(),
            style = getComputedStyle(node);
          return [
            selector,
            {
              x: rect.x,
              y: rect.y,
              width: rect.width,
              height: rect.height,
              font: style.fontFamily,
              size: style.fontSize,
              color: style.color,
              background: style.backgroundColor,
              radius: style.borderRadius,
            },
          ];
        }),
      ),
    selectors,
  );
}
test("original Git design tokens and frame geometry are preserved", async ({
  page,
}) => {
  for (const file of cssFiles)
    expect(readFileSync(file, "utf8"), file).toBe(original(file));
  const markup = vm.runInNewContext(
    original("src/components/reference-markup.ts").replace(
      "export const markup",
      "const markup",
    ) + ";markup",
  ) as string;
  await page.route("**/__original-ui-reference", (route) =>
    route.fulfill({
      contentType: "text/html; charset=utf-8",
      body: `<!doctype html><html lang="ka"><head><meta charset="utf-8"><style>${cssFiles.map(original).join("\n")}</style></head><body>${markup}</body></html>`,
    }),
  );
  for (const width of [1440, 1024, 768, 390]) {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto("/");
    await expect(page.locator(".preference-controls")).toBeVisible();
    await expect(page.getByRole("combobox").first()).toBeVisible();
    const parts = await page.evaluate(() => ({
      stats: document.querySelector("#stats")!.innerHTML,
      filters: document.querySelector(".filters")!.innerHTML,
      list: document.querySelector(".load-list")!.innerHTML,
      details: document.querySelector(".details")!.innerHTML,
      preferences: document.querySelector("#header-preferences")!.innerHTML,
      nav: document.querySelector("#nav")!.innerHTML,
      description: document.querySelector(".intro p")!.textContent,
      boardTitle: document.querySelector(".board-title h2")!.textContent,
      role: document.querySelector(".workspace-context strong")!.textContent,
    }));
    const actual = await geometry(page);
    await page.screenshot({
      path: `test-results/restored-original-${width}.png`,
      fullPage: true,
    });
    await page.goto("/__original-ui-reference");
    await page.evaluate((parts) => {
      document.querySelector("#stats")!.innerHTML = parts.stats;
      document.querySelector(".filters")!.innerHTML = parts.filters;
      document.querySelector("#list")!.innerHTML = parts.list;
      document.querySelector("#details")!.innerHTML = parts.details;
      document.querySelector("#header-preferences")!.innerHTML =
        parts.preferences;
      document.querySelector("#nav")!.innerHTML = parts.nav;
      document.querySelector(".intro p")!.textContent = parts.description;
      document.querySelector("#count")!.textContent = "0 განცხადება";
      document.querySelector("#boardTitle")!.textContent = parts.boardTitle;
      document.querySelector(".workspace-context strong")!.textContent =
        parts.role;
    }, parts);
    const reference = await geometry(page);
    for (const selector of selectors) {
      for (const prop of ["x", "y", "width", "height"] as const)
        expect
          .soft(
            Math.abs(actual[selector][prop] - reference[selector][prop]),
            `${width} ${selector}.${prop}`,
          )
          .toBeLessThanOrEqual(1);
      for (const prop of [
        "font",
        "size",
        "color",
        "background",
        "radius",
      ] as const)
        expect
          .soft(actual[selector][prop], `${width} ${selector}.${prop}`)
          .toBe(reference[selector][prop]);
    }
  }
});
test("original mobile menu and request modal remain functional without exposing management navigation", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const menu = page.getByRole("button", { name: "მენიუ" });
  await menu.click();
  await expect(page.locator(".sidebar")).toHaveClass(/open/);
  await page.keyboard.press("Escape");
  await expect(page.locator(".sidebar")).not.toHaveClass(/open/);
  // The public sidebar no longer lists booking; the request modal opens from the homepage call to action.
  await page.locator('a.home-process-cta[href="#booking"]').click();
  await expect(page.locator("#booking[open]")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator("#booking")).not.toBeVisible();
  await expect(page.locator('a[href^="/management"]')).toHaveCount(0);
  await expect(page.locator("#reset,#roles,#activeDriver")).toHaveCount(0);
});
