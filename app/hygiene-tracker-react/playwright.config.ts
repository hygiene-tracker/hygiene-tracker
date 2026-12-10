import { defineConfig, devices } from '@playwright/test';

/**
 * End-to-end test of the vertical slice (PRD-4/PRD-5) against the real web build and the real API.
 * Start the API first with the e2e profile (see README, "End-to-end test"), then run `npm run test:e2e`.
 * Playwright builds the web app pointed at that API and serves it on port 8081.
 */
const apiUrl = process.env.E2E_API_URL ?? 'http://localhost:8080';

export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: 'http://localhost:8081',
    // The app sends the browser's local date, and the API decides "today" in this time zone
    // (app.time-zone). CI runs in UTC, so without this the dates disagree in the evening.
    timezoneId: 'America/Los_Angeles',
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'npx expo export --platform web && npx expo serve --port 8081',
    url: 'http://localhost:8081',
    env: { EXPO_PUBLIC_API_BASE_URL: apiUrl },
    reuseExistingServer: !process.env.CI,
    timeout: 300_000,
  },
});
