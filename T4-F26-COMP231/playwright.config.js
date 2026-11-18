// Browser tests for the web build of the app (e.g. US02: the Home Dashboard must work on
// every targeted phone screen size). Run with `npm run test:e2e`.
//
// The app is built without EXPO_PUBLIC_API_URL, so it shows its sample data and the
// tests do not need the API running.
//
// Browser: Microsoft Edge when PW_CHANNEL=msedge (already installed on Windows), otherwise
// Playwright's Chromium, installed once with `npx playwright install chromium`.

const { defineConfig } = require('@playwright/test');

const PORT = 8090;

module.exports = defineConfig({
  testDir: './e2e',
  timeout: 30_000,
  reporter: 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    channel: process.env.PW_CHANNEL || undefined,
  },
  webServer: {
    command: `npx expo export --platform web --output-dir dist && node e2e/serve-dist.js`,
    url: `http://localhost:${PORT}`,
    env: { PORT: String(PORT), EXPO_PUBLIC_API_URL: '' },
    timeout: 180_000,
    reuseExistingServer: false,
  },
});
