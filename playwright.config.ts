import { defineConfig } from "@playwright/test";

const existingServer = process.env.PLAYWRIGHT_BASE_URL;
const baseURL = existingServer ?? "http://127.0.0.1:3120";

export default defineConfig({
  testDir: "./tests/e2e",
  outputDir: ".next/playwright-results",
  use: {
    baseURL,
    browserName: "chromium",
    launchOptions: { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE },
  },
  webServer: existingServer ? undefined : {
    command: "npm run dev -- --hostname 127.0.0.1 --port 3120",
    url: baseURL,
  },
});
