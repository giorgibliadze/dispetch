import { test, expect } from "@playwright/test";
test("marketplace, filters, every role and accessible navigation", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await expect(page.locator(".load")).toHaveCount(7);
  await page.locator("#search").fill("Tesla");
  await expect(page.locator(".load")).toHaveCount(1);
  await page.locator("#clear").click();
  for (const role of ["customer", "driver", "admin", "terminal"]) {
    await page.locator(`[data-role="${role}"]`).click();
    await expect(page.locator(`[data-role="${role}"]`)).toHaveClass(/active/);
    const views = await page
      .locator("[data-view]")
      .evaluateAll((es) => es.map((e) => (e as HTMLElement).dataset.view!));
    for (const view of views) {
      await page.locator(`[data-view="${view}"]`).click();
      await expect(page.locator(`[data-view="${view}"]`)).toHaveClass(/active/);
    }
  }
  expect(errors).toEqual([]);
});
test("edit saves to PostgreSQL and survives reload", async ({ page }) => {
  await page.goto("/");
  await page.locator('[data-id="1008"]').click();
  await page.locator('[data-action="edit"]').click();
  await page.locator('[name="note"]').fill("Persistence verification");
  const saved = page.waitForResponse(
    (r) =>
      r.url().endsWith("/api/workspace") &&
      r.request().method() === "PUT" &&
      r.ok(),
  );
  await page.locator("#submit").click();
  await saved;
  await expect
    .poll(async () => {
      const r = await page.request.get("/api/workspace");
      const data = await r.json();
      return data["autoload-demo-v1"].find((x: { id: number }) => x.id === 1008)
        .note;
    })
    .toBe("Persistence verification");
  await page.reload();
  await expect(page.locator("#details .note")).toContainText(
    "Persistence verification",
  );
  await page.request.post("/api/demo-reset", {
    headers: { origin: "http://localhost:3100" },
  });
});
test("server rejects unauthorized and invalid mutations", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".load").first()).toBeVisible();
  await page.request.post("/api/demo-session", {
    headers: { origin: "http://localhost:3100" },
    data: { role: "terminal" },
  });
  const data = await (await page.request.get("/api/workspace")).json();
  data["autoload-demo-v1"][0].price = 1;
  expect(
    (
      await page.request.put("/api/workspace", {
        headers: { origin: "http://localhost:3100" },
        data,
      })
    ).status(),
  ).toBe(403);
  expect(
    (
      await page.request.put("/api/workspace", {
        headers: { origin: "http://localhost:3100" },
        data: { unknown: true },
      })
    ).status(),
  ).toBe(400);
  const search = await (
    await page.request.get("/api/listings?q=Tesla&status=open")
  ).json();
  expect(search.total).toBe(1);
});
for (const width of [1440, 1280, 1024, 768, 390])
  test(`responsive screenshot ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto("/");
    await expect(page.locator(".load").first()).toBeVisible();
    await page.screenshot({
      path: `docs/screenshots/implementation-${width}.png`,
      fullPage: true,animations:"disabled",
    });
    if (width === 390) {
      await page.locator("#menu").click();
      await expect(page.locator(".sidebar")).toHaveClass(/open/);
    }
  });
