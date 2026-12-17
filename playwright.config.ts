import { defineConfig, devices } from "@playwright/test";
import { existsSync } from "node:fs";
import { loadEnvFile } from "node:process";

if (existsSync(".env.local")) loadEnvFile(".env.local");
const externalUrl = process.env.CRYSTAL_E2E_URL;
const baseURL = externalUrl || "http://localhost:3000";

export default defineConfig({
  testDir: "./tests/browser",
  fullyParallel: false,
  workers: 1,
  timeout: externalUrl ? 100_000 : 65_000,
  expect: { timeout: externalUrl ? 15_000 : 5_000 },
  use: {
    ...devices["Desktop Chrome"],
    channel: process.env.CRYSTAL_BROWSER_CHANNEL || undefined,
    baseURL,
    actionTimeout: externalUrl ? 20_000 : 10_000,
    trace: "retain-on-failure",
  },
  webServer: externalUrl ? undefined : { command: "npm run start", url: baseURL, reuseExistingServer: true },
});
