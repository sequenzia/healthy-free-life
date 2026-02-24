import { defineConfig, devices } from "@playwright/test";

/**
 * Playwright configuration for Healthy Free Life E2E tests.
 *
 * Requires a running dev server + test database.
 * Start with: npm run dev
 * Run tests: npx playwright test
 */
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: process.env.CI
    ? [["html", { open: "never" }], ["github"]]
    : [["html", { open: "on-failure" }]],

  use: {
    baseURL: process.env.BASE_URL ?? "http://localhost:3000",
    trace: "on-first-retry",
    screenshot: "only-on-failure",
    video: "on-first-retry",
  },

  projects: [
    // Desktop Chrome (default)
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },

    // Responsive: Mobile (375px)
    {
      name: "mobile-375",
      use: {
        ...devices["iPhone 14"],
        viewport: { width: 375, height: 812 },
      },
    },

    // Responsive: Tablet (768px)
    {
      name: "tablet-768",
      use: {
        viewport: { width: 768, height: 1024 },
        userAgent:
          "Mozilla/5.0 (iPad; CPU OS 16_0 like Mac OS X) AppleWebKit/605.1.15",
      },
    },

    // Responsive: Desktop (1280px)
    {
      name: "desktop-1280",
      use: {
        viewport: { width: 1280, height: 800 },
      },
    },
  ],

  // Auto-start dev server when running tests locally
  webServer: process.env.CI
    ? undefined
    : {
        command: "npm run dev",
        url: "http://localhost:3000",
        reuseExistingServer: true,
        timeout: 30_000,
      },
});
