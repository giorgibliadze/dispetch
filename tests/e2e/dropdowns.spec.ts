import { test, expect, type Page } from "@playwright/test";
async function ready(page: Page) {
  await page.goto("/");
  await expect(page.locator(".load").first()).toBeVisible();
  await expect(
    page.locator("#statusFilter").locator("..").getByRole("combobox"),
  ).toBeVisible();
}
function trigger(page: Page, id: string) {
  return page.locator(`#${id}`).locator("..").getByRole("combobox");
}

test("marketplace filters, sorting, clear and keyboard retain native behavior", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await ready(page);
  const total = await page.locator(".load").count();
  await trigger(page, "statusFilter").click();
  await expect(page.getByRole("listbox")).toBeVisible();
  await page
    .getByRole("option", { name: "ხელმისაწვდომია", exact: true })
    .click();
  expect(await page.locator("#statusFilter").inputValue()).toBe("open");
  await expect(page.locator(".load")).toHaveCount(4);
  await page.locator("#clear").click();
  await expect(page.locator(".load")).toHaveCount(total);
  await expect(trigger(page, "statusFilter")).toContainText("ყველა სტატუსი");
  await trigger(page, "sort").focus();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("End");
  await page.keyboard.press("Enter");
  expect(await page.locator("#sort").inputValue()).toBe("priceLow");
  const prices = await page
    .locator(".load .price")
    .evaluateAll((es) =>
      es.map((e) => Number(e.childNodes[0].textContent!.replace(/[^\d]/g, ""))),
    );
  expect(prices).toEqual([...prices].sort((a, b) => a - b));
  await trigger(page, "sort").click();
  await page.keyboard.press("Escape");
  await expect(trigger(page, "sort")).toBeFocused();
  await trigger(page, "sort").click();
  await page.locator("#heading").click();
  await expect(trigger(page, "sort")).toHaveAttribute("aria-expanded", "false");
  expect(errors).toEqual([]);
});

test("dynamic service and dialog selects synchronize after DOM replacement", async ({
  page,
}) => {
  await ready(page);
  await page.locator("[data-view=drivers]").click();
  await trigger(page, "driverFilter").click();
  await page
    .getByRole("option", { name: "თავისუფალი ადგილებით", exact: true })
    .click();
  expect(await page.locator("#driverFilter").inputValue()).toBe("available");
  await expect(trigger(page, "driverFilter")).toBeFocused();
  await trigger(page, "driverSort").click();
  await page.getByRole("option", { name: "ფასით", exact: true }).click();
  expect(await page.locator("#driverSort").inputValue()).toBe("price");
  await page.locator('[data-view="suite:booking"]').click();
  await trigger(page, "suiteOrder").click();
  await page.getByRole("option").nth(2).click();
  await expect(trigger(page, "suiteOrder")).toBeFocused();
  await page.locator("[data-view=all]").click();
  await page.locator("#newLoad").click();
  const condition = page
    .locator("#modalFields select[name=condition]")
    .locator("..")
    .getByRole("combobox");
  await expect(condition).toBeVisible();
  await condition.click();
  await expect(page.getByRole("listbox")).toBeVisible();
  const box = await page.getByRole("listbox").boundingBox();
  expect(box!.x).toBeGreaterThanOrEqual(0);
  await page.getByRole("option", { name: "არ დადის", exact: true }).click();
  expect(
    await page
      .locator("#modalFields")
      .evaluate((el) => new FormData(el.closest("form")!).get("condition")),
  ).toBe("არ დადის");
  await condition.click();
  await page.keyboard.press("Escape");
  await expect(page.locator("#dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator("#dialog")).not.toBeVisible();
});

test("required, disabled, optgroup, native multi-select and form values are preserved", async ({
  page,
}) => {
  await ready(page);
  await page.evaluate(() => {
    const form = document.createElement("form");
    form.id = "select-test-form";
    form.innerHTML =
      '<label>Transport category<select id="select-test-required" name="category" required><option value="">Choose category</option><optgroup label="Vehicles"><option value="car">Car</option><option value="truck" disabled>Truck</option><option value="van">Van</option></optgroup></select></label><label>Tags<select id="select-test-multiple" name="tags" multiple><option value="a">A</option><option value="b">B</option></select></label><button type="submit">Test validation</button>';
    form.onsubmit = (e) => e.preventDefault();
    document.querySelector("main")!.append(form);
  });
  const control = trigger(page, "select-test-required");
  await expect(control).toBeVisible();
  await page
    .getByRole("button", { name: "Test validation", exact: true })
    .click();
  await expect(control).toHaveAttribute("aria-invalid", "true");
  await expect(control).toBeFocused();
  await control.click();
  await expect(
    page.getByRole("option", { name: "Truck", exact: true }),
  ).toHaveAttribute("aria-disabled", "true");
  await page.keyboard.press("End");
  await page.keyboard.press("Enter");
  expect(await page.locator("#select-test-required").inputValue()).toBe("van");
  await expect(control).not.toHaveAttribute("aria-invalid", "true");
  await page.locator("#select-test-multiple").selectOption(["a", "b"]);
  expect(
    await page
      .locator("#select-test-form")
      .evaluate((el) =>
        Array.from(new FormData(el as HTMLFormElement).entries()),
      ),
  ).toEqual([
    ["category", "van"],
    ["tags", "a"],
    ["tags", "b"],
  ]);
  await page.locator("#select-test-required").evaluate((el) => {
    (el as HTMLSelectElement).disabled = true;
  });
  await expect(control).toBeDisabled();
  expect(
    await page
      .locator("#select-test-form")
      .evaluate((el) => new FormData(el as HTMLFormElement).has("category")),
  ).toBe(false);
});

async function navigateView(page: Page, view: string) {
  if ((page.viewportSize()?.width || 1440) <= 680)
    await page.locator("#menu").click();
  await page.locator(`[data-view="${view}"]`).click();
}

async function auditSelects(page: Page) {
  const controls = page.locator("select:not([hidden])");
  for (let index = 0; index < (await controls.count()); index++) {
    const source = controls.nth(index);
    if (
      !(await source.evaluate(
        (el) =>
          (!document.querySelector("dialog[open]") ||
            document.querySelector("dialog[open]")!.contains(el)) &&
          (!el.closest("dialog") ||
            (el.closest("dialog") as HTMLDialogElement).open) &&
          !el.closest("[hidden]") &&
          !(el as HTMLSelectElement).multiple &&
          (el as HTMLSelectElement).size <= 1,
      ))
    )
      continue;
    const control = source.locator("..").getByRole("combobox");
    await expect(control).toBeVisible();
    await expect(control.locator(".ui-chevron")).toHaveCount(1);
    const metrics = await control.evaluate((el) => {
      const arrow = el.querySelector("svg")!;
      const a = arrow.getBoundingClientRect(),
        b = el.getBoundingClientRect(),
        v = el.querySelector(".ui-select-value")!.getBoundingClientRect();
      return {
        width: a.width,
        height: a.height,
        offset: Math.abs(a.y + a.height / 2 - b.y - b.height / 2),
        right: v.right,
        iconLeft: a.x,
        stroke: arrow.getAttribute("stroke-width"),
      };
    });
    expect(metrics.width).toBe(16);
    expect(metrics.height).toBe(16);
    expect(metrics.offset).toBeLessThan(1);
    expect(metrics.right).toBeLessThanOrEqual(metrics.iconLeft - 4);
    expect(metrics.stroke).toBe("1.8");
    const before = await source.inputValue();
    if (await control.isDisabled()) continue;
    await control.click();
    const menu = page.getByRole("listbox");
    await expect(menu).toBeVisible();
    const rect = await menu.boundingBox();
    const viewport = page.viewportSize()!;
    expect(rect!.x).toBeGreaterThanOrEqual(0);
    expect(rect!.x + rect!.width).toBeLessThanOrEqual(viewport.width + 1);
    expect(rect!.y).toBeGreaterThanOrEqual(0);
    expect(rect!.y + rect!.height).toBeLessThanOrEqual(viewport.height + 1);
    await page.keyboard.press("Escape");
    await expect(control).toBeFocused();
    expect(await source.inputValue()).toBe(before);
  }
}
for (const role of ["customer", "driver", "admin", "terminal"])
  test(`global select inventory in every ${role} view and modal`, async ({
    page,
  }) => {
    test.setTimeout(120000);
    await page.route("**/api/workspace", async (route) => {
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

    const views = await page
      .locator("[data-view]")
      .evaluateAll((es) => es.map((e) => (e as HTMLElement).dataset.view!));
    for (const view of views) {
      await page.locator(`[data-view="${view}"]`).click();
      await auditSelects(page);
    }
    if (["customer", "admin"].includes(role)) {
      await page.locator("[data-view=all]").click();
      await page.locator("#newLoad").click();
      await auditSelects(page);
      await page.keyboard.press("Escape");
      await page.locator("[data-view=drivers]").click();
      const rate = page.locator("[data-driver-action=rate]").first();
      if (await rate.count()) {
        await rate.click();
        await auditSelects(page);
        await page.keyboard.press("Escape");
      }
    }
    if (role === "admin") {
      await page.locator("[data-view=all]").click();
      await page.locator("[data-action=updateStatus]").click();
      await auditSelects(page);
      await page.keyboard.press("Escape");
    }
  });
for (const width of [1440, 768, 390])
  test(`all dropdown surfaces in three languages and two themes at ${width}px`, async ({
    page,
  }) => {
    test.setTimeout(180000);
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.setViewportSize({ width, height: 1000 });
    await ready(page);
    for (const language of ["ka", "en", "ru"]) {
      await page.locator(".preference-trigger").nth(1).click();
      await page
        .getByRole("menuitemradio", {
          name: { ka: "ქართული", en: "English", ru: "Русский" }[
            language as "ka" | "en" | "ru"
          ],
          exact: true,
        })
        .click();
      for (const mode of ["light", "dark"]) {
        await page.locator(".preference-trigger").first().click();
        await page
          .getByRole("menuitemradio")
          .nth(mode === "light" ? 0 : 1)
          .click();
        for (const view of [
          "all",
          "drivers",
          "authorizations",
          "notary",
          "suite:track",
          "suite:finance",
          "suite:booking",
          "suite:sos",
        ]) {
          await navigateView(page, view);
          await auditSelects(page);
          expect(
            await page.evaluate(
              () => document.documentElement.scrollWidth <= innerWidth,
            ),
          ).toBe(true);
        }
        await navigateView(page, "all");
        await page.locator("#newLoad").click();
        await auditSelects(page);
        await page.screenshot({
          path: `docs/screenshots/design-system-form-${width}-${language}-${mode}.png`,
          animations: "disabled",
        });
        await page.keyboard.press("Escape");
      }
    }
    expect(errors).toEqual([]);
  });
