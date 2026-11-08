import "dotenv/config";
import { defineConfig, devices } from "@playwright/test";
import { APP_URL, HOST_URL } from "./tests/e2e/support";
import { testDatabaseUrl } from "./tests/test-database";

const databaseUrl = testDatabaseUrl();

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  timeout: 45_000,
  expect: { timeout: 10_000 },
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : [["list"]],
  globalSetup: "./tests/e2e/global-setup.ts",
  use: {
    baseURL: APP_URL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: [
    {
      // A production build in its own dist dir, so it never collides with `npm run dev`.
      command: "npm run build && npx next start -p 3100",
      url: `${APP_URL}/login`,
      timeout: 240_000,
      reuseExistingServer: !process.env.CI,
      env: {
        NEXT_DIST_DIR: ".next-e2e",
        DATABASE_URL: databaseUrl,
        DATABASE_URL_UNPOOLED: "",
        AUTH_SECRET: "e2e-secret-e2e-secret-e2e-secret-0123",
        APP_URL,
        RESEND_API_KEY: "",
      },
    },
    {
      // Serves "customer" pages from a second origin so the widget is really cross-origin.
      command: "node tests/e2e/fixtures/host-server.mjs",
      url: `${HOST_URL}/health`,
      reuseExistingServer: !process.env.CI,
      env: { PORT: "4100", APP_URL },
    },
  ],
});
