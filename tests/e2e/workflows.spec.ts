import { test, expect } from "@playwright/test";

// Existing database rows are never reset, replaced, submitted, or deleted by these UI checks.
for (const role of ["customer", "driver", "admin", "terminal"])
  test(`server-provided ${role} workspace retains its navigation`, async ({
    page,
  }) => {
    await page.route("**/api/workspace", async (route) => {
      if (route.request().method() !== "GET") {
        await route.continue();
        return;
      }
      const response = await route.fetch();
      const data = await response.json();
      data.__session = { ...data.__session, role };
      await route.fulfill({ response, json: data });
    });
    await page.goto("/");
    await page.waitForFunction(() =>
      Boolean(
        (window as unknown as { workspaceReady?: boolean }).workspaceReady,
      ),
    );
    await expect(page.locator("#workspaceRole")).not.toBeEmpty();
    await expect(page.locator("[data-role],#activeDriver,#reset")).toHaveCount(
      0,
    );
    const views = await page
      .locator("[data-view]")
      .evaluateAll((es) => es.map((e) => (e as HTMLElement).dataset.view!));
    expect(views.length).toBeGreaterThan(0);
    for (const view of views) {
      await page.locator(`[data-view="${view}"]`).click();
      await expect(page.locator(`[data-view="${view}"]`)).toHaveClass(/active/);
    }
    const actual = await (await page.request.get("/api/workspace")).json();
    expect(actual.__session.role).toBe("customer");
  });

test("document verification does not grant terminal permissions", async ({
  page,
}) => {
  await page.goto("/#verify=UNKNOWN");
  await page.waitForFunction(() =>
    Boolean((window as unknown as { workspaceReady?: boolean }).workspaceReady),
  );
  const data = await (await page.request.get("/api/workspace")).json();
  expect(data.__session.role).toBe("customer");
  await expect(page.locator("[data-doc-action=release]")).toHaveCount(0);
  await expect(page.locator("#workspaceRole")).toHaveText("დამკვეთი");
});

test("simulated external services remain identified without scenario controls", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator(".load").first()).toBeVisible();
  for (const view of ["suite:track", "suite:finance", "suite:port", "notary"]) {
    await page.locator(`[data-view="${view}"]`).click();
    await expect(page.locator("main")).toContainText(
      /სიმულ|რეალურ|არ არის დაკავშირებული/,
    );
    await expect(
      page.locator(
        '[data-suite-action="advance"],[data-suite-action="vinScan"],[data-suite-action="portExample"],[data-suite-action="testNotice"]',
      ),
    ).toHaveCount(0);
  }
  await page.locator('[data-view="all"]').click();
  await page.locator("#newLoad").click();
  await expect(page.locator("#dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator("#dialog")).not.toBeVisible();
});
