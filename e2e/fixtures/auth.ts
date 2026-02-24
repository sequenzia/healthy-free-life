import { test as base, type Page, type BrowserContext } from "@playwright/test";

/**
 * Test user credentials for E2E tests.
 * These must be pre-seeded in the test database before running tests.
 */
export const TEST_USER = {
  email: "e2e-test@healthyfreelife.test",
  password: "TestPassword123!",
  name: "E2E Test User",
} as const;

export const TEST_ADMIN = {
  email: "e2e-admin@healthyfreelife.test",
  password: "AdminPassword123!",
  name: "E2E Admin User",
} as const;

export const TEST_INVITATION = {
  token: "e2e-test-invitation-token-abc123",
  email: "e2e-newuser@healthyfreelife.test",
} as const;

/**
 * Authenticate a test user by signing in through the UI.
 * Returns after the user has been redirected to the dashboard.
 */
export async function signInAsTestUser(
  page: Page,
  credentials: { email: string; password: string } = TEST_USER,
): Promise<void> {
  await page.goto("/auth/sign-in");

  // Wait for the sign-in form to be ready
  await page.waitForSelector('[id="email"]', { state: "visible" });

  await page.fill('[id="email"]', credentials.email);
  await page.fill('[id="password"]', credentials.password);

  await page.getByRole("button", { name: /sign in/i }).click();

  // Wait for navigation to dashboard (successful login)
  await page.waitForURL("**/dashboard**", { timeout: 15_000 });
}

/**
 * Extended test fixture that provides an authenticated page.
 * Usage: import { test } from "./fixtures/auth";
 */
export const test = base.extend<{
  authenticatedPage: Page;
  authenticatedContext: BrowserContext;
}>({
  authenticatedPage: async ({ page }, use) => {
    await signInAsTestUser(page);
    await use(page);
  },
  authenticatedContext: async ({ browser }, use) => {
    const context = await browser.newContext();
    const page = await context.newPage();
    await signInAsTestUser(page);
    await page.close();
    await use(context);
  },
});

export { expect } from "@playwright/test";
