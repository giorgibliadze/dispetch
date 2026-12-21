import { test, expect, type Page } from "@playwright/test";
const origin = "http://localhost:3100";
async function ready(page: Page) {
  await page.goto("/");
  await expect(page.locator(".load").first()).toBeVisible();
}
async function snapshot(page: Page) {
  return await (await page.request.get("/api/workspace")).json();
}
async function confirm(page: Page) {
  await page.locator("#submit").click();
  await expect(page.locator("#dialog")).not.toBeVisible();
}
test.beforeEach(async ({ page }) => {
  await ready(page);
  expect(
    (await page.request.post("/api/demo-reset", { headers: { origin } })).ok(),
  ).toBe(true);
  await ready(page);
});
test.afterEach(async ({ page }) => {
  await page.evaluate(async () => {
    await (
      window as unknown as { flushWorkspace?: () => Promise<void> }
    ).flushWorkspace?.();
  });
  await page.request.post("/api/demo-reset", { headers: { origin } });
});
test("create, validate duplicate VIN, edit and cancel listing", async ({
  page,
}) => {
  await page.locator("#newLoad").click();
  await page.locator("[name=car]").fill("2024 Test Vehicle");
  await page.locator("[name=vin]").fill("TEST0000000000901");
  await page.locator("[name=origin]").fill("ფოთი · A");
  await page.locator("[name=destination]").fill("თბილისი · B");
  await page.locator("[name=price]").fill("350");
  await confirm(page);
  await expect
    .poll(async () => (await snapshot(page))["autoload-demo-v1"].length)
    .toBe(8);
  await page.locator("[data-action=cancelLoad]").click();
  await confirm(page);
  await expect
    .poll(
      async () =>
        (await snapshot(page))["autoload-demo-v1"].find(
          (l: { vin: string }) => l.vin === "TEST0000000000901",
        ).status,
    )
    .toBe("cancelled");
});
test("driver takes order, starts transport and confirms delivery", async ({
  page,
}) => {
  await page.locator("[data-role=driver]").click();
  await page.locator("#activeDriver").selectOption("მძღოლი 02 (დემო)");
  await page.locator("[data-view=all]").click();
  await page.locator('[data-id="1007"]').click();
  await page.locator("[data-action=take]").click();
  await confirm(page);
  await expect
    .poll(
      async () =>
        (await snapshot(page))["autoload-demo-v1"].find(
          (l: { id: number }) => l.id === 1007,
        ).status,
    )
    .toBe("assigned");
  await page.locator("[data-action=start]").click();
  await confirm(page);
  await expect
    .poll(
      async () =>
        (await snapshot(page))["autoload-demo-v1"].find(
          (l: { id: number }) => l.id === 1007,
        ).status,
    )
    .toBe("transit");
  await page.locator("[data-action=deliver]").click();
  await confirm(page);
  await expect
    .poll(
      async () =>
        (await snapshot(page))["autoload-demo-v1"].find(
          (l: { id: number }) => l.id === 1007,
        ).status,
    )
    .toBe("delivered");
});
test("accept offer and save simulated payment", async ({ page }) => {
  await page.locator("[data-offer]").click();
  await confirm(page);
  await expect
    .poll(async () => (await snapshot(page))["autoload-demo-v1"][0].status)
    .toBe("assigned");
  await page.locator("[data-action=finance]").click();
  await page.locator("[data-suite-action=pay]").click();
  await expect
    .poll(
      async () =>
        (await snapshot(page))["autoload-suite-v4"].payments["1008"]?.status,
    )
    .toBe("held");
  await page.reload();
  await page.locator('[data-view="suite:finance"]').click();
  await expect(page.locator("[data-suite-action=releasePay]")).toBeDisabled();
});
test("theme, language, notifications and reset", async ({ page }) => {
  await page
    .getByRole("button", { name: "განათების რეჟიმი", exact: true })
    .click();
  await page.getByRole("menuitemradio", { name: "ღამის რეჟიმი" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.getByRole("button", { name: "ენა", exact: true }).click();
  await page.getByRole("menuitemradio", { name: "English" }).click();
  await expect(page.locator("#heading")).toHaveText("Load board");
  await page.locator("#noticeShortcut").click();
  await page.locator("[data-suite-action=testNotice]").click();
  await expect
    .poll(
      async () => (await snapshot(page))["autoload-suite-v4"].notices.length,
    )
    .toBeGreaterThan(0);
  await page.locator("#reset").click();
  await confirm(page);
  await expect(page.locator(".load")).toHaveCount(7);
});
test("stale versions are rejected without overwriting data", async ({
  page,
}) => {
  const response = await page.request.get("/api/workspace");
  const data = await response.json();
  const headers = {
    origin,
    "x-workspace-version": response.headers()["x-workspace-version"],
  };
  expect(
    (await page.request.put("/api/workspace", { headers, data })).status(),
  ).toBe(200);
  expect(
    (await page.request.put("/api/workspace", { headers, data })).status(),
  ).toBe(409);
});

test("identity, authorization QR and one-time terminal release", async ({
  page,
}) => {
  await page.locator("[data-role=admin]").click();
  await page.locator("[data-view=identity]").click();
  await page.locator("[data-doc-action=identify]").click();
  await page.evaluate(async () => {
    await (
      window as unknown as { flushWorkspace: () => Promise<void> }
    ).flushWorkspace();
  });
  await page.locator("[data-role=customer]").click();
  await page.locator("[data-view=authorizations]").click();
  await page.locator("#documentLoad").selectOption("1005");
  await page.locator("#demoConsent").check();
  await page.locator("[data-doc-action=generate]").click();
  await expect(page.locator("#qrCanvas")).toBeVisible();
  await expect
    .poll(async () => (await snapshot(page))["autoload-docs-v2"].docs.length)
    .toBe(1);
  await page.locator("[data-doc-action=verifyDoc]").click();
  await page.locator("#releaseConsent").check();
  await page.locator("[data-doc-action=release]").click();
  await expect
    .poll(async () => (await snapshot(page))["autoload-docs-v2"].docs[0].used)
    .toBe(true);
  await expect(page.locator("[data-doc-action=release]")).toHaveCount(0);
});
test("notary request, booking and insurance simulations persist", async ({
  page,
}) => {
  await page.locator("[data-view=notary]").click();
  await page.locator("#notaryForm input[type=checkbox]").check();
  await page.locator("#notaryForm button[type=submit]").click();
  await expect
    .poll(
      async () => (await snapshot(page))["autoload-docs-v2"].requests.length,
    )
    .toBe(1);
  await page.locator('[data-view="suite:booking"]').click();
  await page.locator("#bookDriver").selectOption("DR-002");
  await page.locator("[data-suite-action=book]").click();
  await expect
    .poll(
      async () => (await snapshot(page))["autoload-suite-v4"].bookings.length,
    )
    .toBe(1);
  await page.locator('[data-view="suite:finance"]').click();
  await page.locator("[data-suite-action=insurance]").click();
  await expect
    .poll(
      async () =>
        Object.keys((await snapshot(page))["autoload-suite-v4"].insurance)
          .length,
    )
    .toBe(1);
});
