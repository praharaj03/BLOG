import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/browser",
  timeout: 45_000,
  workers: 1,
  globalTeardown: "./tests/cleanup-e2e.cjs",
  use: {
    baseURL: "http://localhost:3100",
    headless: true,
    trace: "retain-on-failure",
    launchOptions: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH } : {},
  },
  webServer: {
    command: "node tests/start-e2e.cjs",
    url: "http://localhost:3100/qa-regression-preview?kind=loading",
    reuseExistingServer: false,
    timeout: 180_000,
  },
});
