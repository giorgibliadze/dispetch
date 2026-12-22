import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests/platform",
  globalSetup: "./tests/platform/setup.ts",
  workers: 1,
  timeout: 90000,
  expect: { timeout: 15000 },
  use: {
    baseURL: process.env.PLATFORM_TEST_URL || "http://localhost:3101",
    trace: "retain-on-failure",
  },
  reporter: [
    ["list"],
    ["html", { outputFolder: "platform-test-report", open: "never" }],
  ],
});
