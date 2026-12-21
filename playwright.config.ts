import { defineConfig } from "@playwright/test";

const existingServer = process.env.PLAYWRIGHT_BASE_URL;
const baseURL = existingServer ?? "http://127.0.0.1:3120";
const command = process.env.PLAYWRIGHT_PRODUCTION === "1" ? "start" : "dev";
const browser = process.env.PLAYWRIGHT_BROWSER ?? "chromium";
if (browser !== "chromium" && browser !== "firefox" && browser !== "webkit") {
  throw new Error("PLAYWRIGHT_BROWSER must be chromium, firefox or webkit.");
}

export default defineConfig({
  testDir: "./tests/e2e",
  outputDir: ".next/playwright-results",
  use: {
    baseURL,
    browserName: browser,
    launchOptions: browser === "chromium" ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE } : {},
  },
  webServer: existingServer ? undefined : {
    command: `npm run ${command} -- --hostname 127.0.0.1 --port 3120`,
    url: baseURL,
  },
});
