import { test, expect } from "@playwright/test";

test("unified workspace, filters and available navigation", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await expect(page.locator(".load").first()).toBeVisible();
  const snapshot = await (await page.request.get("/api/workspace")).json();
  expect(snapshot.__session.role).toBe("customer");
  await expect(page.locator("#workspaceRole")).toHaveText("დამკვეთი");
  await expect(
    page.locator(
      "#reset,#roles,#activeDriver,[data-role],.demo-badge,.demo-warning,.image-demo",
    ),
  ).toHaveCount(0);
  await expect(page.locator("body")).not.toContainText("დემო");
  const total = await page.locator(".load").count();
  const firstTitle = await page.locator(".load h3").first().innerText();
  await page.locator("#search").fill(firstTitle);
  await expect(page.locator(".load").first()).toContainText(firstTitle);
  await page.locator("#clear").click();
  await expect(page.locator(".load")).toHaveCount(total);
  const views = await page
    .locator("[data-view]")
    .evaluateAll((es) => es.map((e) => (e as HTMLElement).dataset.view!));
  for (const view of views) {
    await page.locator(`[data-view="${view}"]`).click();
    await expect(page.locator(`[data-view="${view}"]`)).toHaveClass(/active/);
  }
  await expect(
    page.locator(
      '[data-suite-action="testNotice"],[data-suite-action="vinScan"],[data-suite-action="portExample"],[data-suite-action="advance"]',
    ),
  ).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("refresh preserves PostgreSQL records and session context", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator(".load").first()).toBeVisible();
  const before = await (await page.request.get("/api/workspace")).json();
  await page.reload();
  await expect(page.locator(".load").first()).toBeVisible();
  const after = await (await page.request.get("/api/workspace")).json();
  expect(after).toEqual(before);
});

test("reset and role-switch endpoints are unavailable", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".load").first()).toBeVisible();
  const before = await (await page.request.get("/api/workspace")).json();
  for (const endpoint of ["demo-reset", "demo-session"])
    expect(
      (
        await page.request.post(`/api/${endpoint}`, {
          headers: { origin: "http://localhost:3100" },
          data: { role: "admin" },
        })
      ).status(),
    ).toBe(404);
  const after = await (await page.request.get("/api/workspace")).json();
  expect(after).toEqual(before);
  expect(
    (
      await page.request.put("/api/workspace", {
        headers: { origin: "http://localhost:3100" },
        data: { __session: { role: "admin" } },
      })
    ).status(),
  ).toBe(400);
  const search = await (await page.request.get("/api/listings?page=1")).json();
  expect(search.total).toBe(before["autoload-demo-v1"].length);
});
for (const width of [1440, 1280, 1024, 768, 390])
  test(`responsive screenshot ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto("/");
    await expect(page.locator(".load").first()).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.screenshot({
      path: `docs/screenshots/implementation-${width}.png`,
      fullPage: true,
      animations: "disabled",
    });
    if (width === 390) {
      await page.locator("#menu").click();
      await expect(page.locator(".sidebar")).toHaveClass(/open/);
    }
  });
