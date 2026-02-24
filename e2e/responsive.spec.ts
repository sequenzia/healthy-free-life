import { test as baseTest, expect } from "@playwright/test";
import { signInAsTestUser, TEST_USER } from "./fixtures/auth";

/**
 * Responsive layout tests at 3 breakpoints: 375px, 768px, 1280px.
 *
 * These tests verify that key pages render correctly across mobile,
 * tablet, and desktop viewport widths. They run across the Playwright
 * projects defined in playwright.config.ts (mobile-375, tablet-768, desktop-1280).
 *
 * Prerequisites:
 *   - Test user (TEST_USER) seeded in the database
 */
baseTest.describe("Responsive: sign-in page", () => {
  baseTest("renders correctly at current viewport", async ({ page }) => {
    await page.goto("/auth/sign-in");

    // Heading always visible
    await expect(
      page.getByRole("heading", { name: /welcome back/i }),
    ).toBeVisible();

    // Email input is accessible
    await expect(page.locator('[id="email"]')).toBeVisible();

    // Sign in button is visible
    await expect(
      page.getByRole("button", { name: /sign in/i }),
    ).toBeVisible();

    // Google sign-in button is visible
    await expect(
      page.getByRole("button", { name: /sign in with google/i }),
    ).toBeVisible();

    // No horizontal overflow
    const body = page.locator("body");
    const viewport = page.viewportSize();
    if (viewport) {
      const scrollWidth = await body.evaluate((el) => el.scrollWidth);
      expect(scrollWidth).toBeLessThanOrEqual(viewport.width + 1);
    }
  });

  baseTest("tab interface adjusts for screen width", async ({ page }) => {
    await page.goto("/auth/sign-in");

    const viewport = page.viewportSize();
    const tabPassword = page.getByRole("tab", {
      name: /sign in with email and password/i,
    });
    const tabMagic = page.getByRole("tab", {
      name: /sign in with magic link/i,
    });

    await expect(tabPassword).toBeVisible();
    await expect(tabMagic).toBeVisible();

    // On small screens, the tab text may be shortened
    if (viewport && viewport.width <= 375) {
      await expect(page.getByText("Password")).toBeVisible();
    }
  });
});

baseTest.describe("Responsive: registration page", () => {
  baseTest("renders registration form within viewport", async ({ page }) => {
    await page.goto(
      "/auth/register?token=e2e-test-invitation-token-abc123",
    );

    // Wait for form
    await expect(
      page.getByRole("heading", { name: /create your account/i }),
    ).toBeVisible({ timeout: 10_000 });

    // Form fields are visible
    await expect(page.locator('[id="reg-name"]')).toBeVisible();
    await expect(page.locator('[id="reg-password"]')).toBeVisible();

    // No horizontal overflow
    const viewport = page.viewportSize();
    if (viewport) {
      const scrollWidth = await page.locator("body").evaluate((el) => el.scrollWidth);
      expect(scrollWidth).toBeLessThanOrEqual(viewport.width + 1);
    }
  });
});

baseTest.describe("Responsive: authenticated pages", () => {
  baseTest.beforeEach(async ({ page }) => {
    await signInAsTestUser(page);
  });

  baseTest("dashboard renders without overflow", async ({ page }) => {
    await page.goto("/dashboard");
    await page.waitForTimeout(2000);

    const viewport = page.viewportSize();
    if (viewport) {
      const scrollWidth = await page.locator("body").evaluate((el) => el.scrollWidth);
      expect(scrollWidth).toBeLessThanOrEqual(viewport.width + 1);
    }
  });

  baseTest("HEC tracker renders correctly", async ({ page }) => {
    await page.goto("/trackers/hec");

    await expect(
      page.getByRole("heading", { name: /hec tracker/i }),
    ).toBeVisible();

    // Week selector visible
    await expect(page.getByText(/week of/i)).toBeVisible();

    // No horizontal overflow
    const viewport = page.viewportSize();
    if (viewport) {
      const scrollWidth = await page.locator("body").evaluate((el) => el.scrollWidth);
      expect(scrollWidth).toBeLessThanOrEqual(viewport.width + 1);
    }
  });

  baseTest("meal tracker renders meal cards correctly", async ({ page }) => {
    await page.goto("/trackers/meals");

    await expect(
      page.getByRole("heading", { name: /meal tracker/i }),
    ).toBeVisible();

    // Wait for meal slots
    await page.waitForTimeout(3000);

    await expect(page.getByText("Meal 1")).toBeVisible({ timeout: 10_000 });

    // Check ABCD checkbox grid layout on mobile is 2 cols
    const viewport = page.viewportSize();
    if (viewport && viewport.width <= 375) {
      // On mobile, the grid should stack into 2 columns
      const grid = page.locator(".grid-cols-2").first();
      await expect(grid).toBeVisible();
    }

    // No horizontal overflow
    if (viewport) {
      const scrollWidth = await page.locator("body").evaluate((el) => el.scrollWidth);
      expect(scrollWidth).toBeLessThanOrEqual(viewport.width + 1);
    }
  });

  baseTest(
    "body measurements layout adapts for viewport",
    async ({ page }) => {
      await page.goto("/trackers/measurements");

      await expect(
        page.getByRole("heading", { name: /body measurements/i }),
      ).toBeVisible();

      await page.waitForTimeout(3000);

      const viewport = page.viewportSize();

      // On desktop (1280px), the form and charts should be side by side (lg:grid-cols-2)
      if (viewport && viewport.width >= 1024) {
        const grid = page.locator(".lg\\:grid-cols-2").first();
        await expect(grid).toBeVisible();
      }

      // No horizontal overflow
      if (viewport) {
        const scrollWidth = await page.locator("body").evaluate((el) => el.scrollWidth);
        expect(scrollWidth).toBeLessThanOrEqual(viewport.width + 1);
      }
    },
  );

  baseTest(
    "vitality tracker renders radar chart without overflow",
    async ({ page }) => {
      await page.goto("/trackers/vitality");

      await expect(
        page.getByRole("heading", { name: /vitality tracker/i }),
      ).toBeVisible();

      await page.waitForTimeout(3000);

      // No horizontal overflow
      const viewport = page.viewportSize();
      if (viewport) {
        const scrollWidth = await page.locator("body").evaluate((el) => el.scrollWidth);
        expect(scrollWidth).toBeLessThanOrEqual(viewport.width + 1);
      }
    },
  );
});
