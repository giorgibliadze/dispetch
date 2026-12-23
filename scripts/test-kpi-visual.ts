import { gel } from "../src/lib/analytics-format";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { randomBytes } from "node:crypto";
import { mkdir } from "node:fs/promises";
import assert from "node:assert/strict";
import { chromium } from "@playwright/test";
import { db } from "../src/lib/db";
import { hashPassword } from "../src/server/platform/passwords";
import { translator } from "../src/lib/platform-i18n";
if (
  new URL(process.env.DATABASE_URL ?? "").pathname !== "/dispech_analytics_e2e"
)
  throw Error("Use isolated dispech_analytics_e2e only");
const password = randomBytes(24).toString("base64url"),
  stamp = randomBytes(5).toString("hex"),
  base = "http://localhost:3120";
let server: ReturnType<typeof spawn> | undefined,
  browser: Awaited<ReturnType<typeof chromium.launch>> | undefined;
try {
  const owner = await db.user.create({
    data: {
      firstName: "KPI",
      lastName: "Visual",
      email: `kpi-${stamp}@test.invalid`,
      phone: "kpi-" + stamp,
      role: "OWNER",
      passwordHash: await hashPassword(password),
    },
  });
  const booking = await db.booking.findFirst({
    where: { reference: { startsWith: "AN-" } },
    orderBy: { updatedAt: "desc" },
    select: { reference: true },
  });
  assert(booking, "Run the existing isolated analytics fixture test first");
  const prefix = booking.reference.split("-")[1],
    query = `preset=custom&from=2024-03-10&to=2024-03-16&q=${prefix}`;
  server = spawn(
    process.execPath,
    ["node_modules/next/dist/bin/next", "start", "-p", "3120"],
    { env: { ...process.env, APP_URL: base }, stdio: "ignore" },
  );
  for (let i = 0; i < 100; i++) {
    try {
      if ((await fetch(base + "/management/login")).ok) break;
    } catch {}
    await new Promise((r) => setTimeout(r, 200));
  }
  browser = await chromium.launch();
  await mkdir("/tmp/dispech-kpi-ui", { recursive: true });
  let count = 0;
  for (const language of ["en", "ka", "ru"] as const)
    for (const theme of ["light", "dark"]) {
      const context = await browser.newContext();
      await context.addCookies([
        { name: "gat-locale", value: language, url: base },
      ]);
      await context.addInitScript(
        (mode) => localStorage.setItem("gatdispech-appearance", mode),
        theme,
      );
      await db.rateLimitBucket.updateMany({ data: { resetAt: new Date(0) } });
      const login = await context.request.post(base + "/api/auth/login", {
        headers: { origin: base },
        data: { email: owner.email, password, area: "management" },
      });
      assert.equal(login.status(), 200);
      const page = await context.newPage(),
        errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      const api = await context.request.get(
        base + "/api/management/advanced-analytics?" + query,
      );
      assert.equal(api.status(), 200);
      const data = await api.json(),
        t = translator(language);
      for (const width of [1920, 1440, 1280, 1024, 820, 390]) {
        await page.setViewportSize({ width, height: 1100 });
        const r = await page.goto(base + "/management/analytics?" + query);
        assert.equal(r?.status(), 200);
        await page.waitForSelector(".analytics-heatmap");
        assert.equal(
          await page.locator("html").getAttribute("data-theme"),
          theme,
        );
        assert.equal(await page.locator(".kpi-primary").count(), 4);
        assert.equal(await page.locator(".kpi-operations").count(), 1);
        assert.equal(await page.locator(".kpi-operational-block").count(), 3);
        assert.equal(await page.locator(".kpi-person-metric").count(), 4);
        assert.equal(await page.locator(".kpi-progress").count(), 2);
        assert.equal(
          await page.locator(".analytics-header-period [name=preset]").count(),
          1,
        );
        assert.equal(await page.locator("h1").count(), 1);
        assert(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= window.innerWidth,
          ),
        );
        const cards = await page.locator(".kpi-primary").evaluateAll((es) =>
          es.map((e) => ({
            width: e.getBoundingClientRect().width,
            height: e.getBoundingClientRect().height,
            top: e.getBoundingClientRect().top,
            scroll: e.scrollWidth,
            client: e.clientWidth,
          })),
        );
        assert(cards.every((c) => c.scroll <= c.client + 1));
        const actualValues = await page.locator(".kpi-value").allTextContents();
        for (const [i, key] of [
          "gross",
          "commission",
          "completed",
          "average",
        ].entries()) {
          const raw = data.current[key],
            expected = key === "completed" ? String(raw) : gel(raw, language);
          assert.equal(
            actualValues[i].replace(/\s/g, ""),
            expected.replace(/\s/g, ""),
          );
        }
        assert.deepEqual(
          await page
            .locator(".kpi-primary")
            .evaluateAll((es) =>
              es.map((e) =>
                getComputedStyle(e).getPropertyValue("--kpi-accent").trim(),
              ),
            ),
          ["#2563eb", "#059669", "#d97706", "#7c3aed"],
        );

        assert(
          Math.max(...cards.map((c) => c.height)) -
            Math.min(...cards.map((c) => c.height)) <
            2,
        );
        if (width >= 1280)
          assert(cards.every((c) => Math.abs(c.top - cards[0].top) < 1));
        if (width === 820)
          assert.equal(new Set(cards.map((c) => Math.round(c.top))).size, 2);
        assert(
          (await page.locator(".kpi-primary").nth(2).innerText()).includes(
            String(data.current.completed),
          ),
        );
        for (const bar of await page.getByRole("progressbar").all()) {
          const v = Number(await bar.getAttribute("aria-valuenow"));
          assert(v >= 0 && v <= 100);
        }
        const info = page.getByRole("button", {
          name: t("kpiCalculationInfo"),
          exact: true,
        });
        await info.focus();
        await page.getByRole("tooltip").waitFor();
        assert(
          (await page.getByRole("tooltip").innerText()).includes(
            data.period.previousFrom,
          ),
        );
        await page.keyboard.press("Escape");
        assert.equal(await page.getByRole("tooltip").count(), 0);
        await info.blur();
        await info.click();
        await page.getByRole("tooltip").waitFor();
        await page.keyboard.press("Escape");
        await info.blur();
        await page.screenshot({
          path: `/tmp/dispech-kpi-ui/${language}-${theme}-${width}.png`,
          clip: { x: 0, y: 0, width, height: 1100 },
        });
        assert.deepEqual(errors, []);
        count++;
        if (language === "en" && theme === "light" && width === 1440) {
          await page
            .getByRole("combobox", { name: t("period"), exact: true })
            .click();
          await page
            .getByRole("option", { name: t("today"), exact: true })
            .click();
          await page.waitForURL("**preset=today**");
          assert.equal(new URL(page.url()).searchParams.get("q"), prefix);
          await page.goto(
            base +
              "/management/analytics?preset=custom&from=2020-01-01&to=2020-01-02&q=NONMATCHED",
          );
          await page.waitForSelector(".kpi-primary");
          assert.equal(await page.locator(".kpi-sparkline").count(), 0);
          assert.equal(
            await page.locator(".kpi-primary .kpi-no-comparison").count(),
            4,
          );
        }
      }
      await context.close();
    }
  console.log(
    `KPI visual checks passed: ${count} language/theme/viewport combinations; real values, four equal cards, unified operations, accurate rate bars, keyboard tooltip, responsive header and no overflow.`,
  );
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  await browser?.close();
  if (server) {
    server.kill("SIGTERM");
    await once(server, "exit").catch(() => {});
  }
  await db.$disconnect();
}
