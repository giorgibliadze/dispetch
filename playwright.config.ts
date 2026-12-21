import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests/e2e",
  workers: 1,
  timeout: 60000,
  expect: { timeout: 15000 },
  use: { baseURL: "http://localhost:3100", trace: "retain-on-failure" },
  reporter: [["list"], ["html", { open: "never" }]],
});
