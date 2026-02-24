import { test, expect } from "./fixtures/auth";
import { test as baseTest } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

/**
 * Accessibility audit tests using axe-core.
 *
 * Scans key pages for WCAG 2.1 AA violations.
 * Runs against both public pages (unauthenticated) and app pages (authenticated).
 */

// ---------- Public pages (no auth required) ----------

baseTest.describe("Accessibility: public pages", () => {
  baseTest("sign-in page passes axe audit", async ({ page }) => {
    await page.goto("/auth/sign-in");

    // Wait for the page to fully render
    await page.waitForSelector('[id="email"]', { state: "visible" });

    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();

    expect(
      results.violations,
      formatAxeViolations(results.violations),
    ).toEqual([]);
  });

  baseTest("registration page (no token) passes axe audit", async ({
    page,
  }) => {
    await page.goto("/auth/register");

    await page.waitForSelector("h1", { state: "visible" });

    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();

    expect(
      results.violations,
      formatAxeViolations(results.violations),
    ).toEqual([]);
  });

  baseTest(
    "registration page (with valid token) passes axe audit",
    async ({ page }) => {
      await page.goto(
        "/auth/register?token=e2e-test-invitation-token-abc123",
      );

      // Wait for token validation and form render
      await page.waitForSelector('[id="reg-name"]', {
        state: "visible",
        timeout: 10_000,
      });

      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
        .analyze();

      expect(
        results.violations,
        formatAxeViolations(results.violations),
      ).toEqual([]);
    },
  );

  baseTest("auth error page passes axe audit", async ({ page }) => {
    await page.goto("/auth/error");

    await page.waitForSelector("body", { state: "visible" });

    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();

    expect(
      results.violations,
      formatAxeViolations(results.violations),
    ).toEqual([]);
  });
});

// ---------- App pages (authenticated) ----------

test.describe("Accessibility: app pages", () => {
  test("dashboard passes axe audit", async ({ authenticatedPage: page }) => {
    await page.goto("/dashboard");

    await page.waitForSelector("body", { state: "visible" });
    await page.waitForTimeout(2000);

    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();

    expect(
      results.violations,
      formatAxeViolations(results.violations),
    ).toEqual([]);
  });

  test("HEC tracker passes axe audit", async ({
    authenticatedPage: page,
  }) => {
    await page.goto("/trackers/hec");

    // Wait for the form to render
    await expect(
      page.getByRole("heading", { name: /hec tracker/i }),
    ).toBeVisible();
    await page.waitForTimeout(3000);

    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();

    expect(
      results.violations,
      formatAxeViolations(results.violations),
    ).toEqual([]);
  });

  test("Vitality tracker passes axe audit", async ({
    authenticatedPage: page,
  }) => {
    await page.goto("/trackers/vitality");

    await expect(
      page.getByRole("heading", { name: /vitality tracker/i }),
    ).toBeVisible();
    await page.waitForTimeout(3000);

    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();

    expect(
      results.violations,
      formatAxeViolations(results.violations),
    ).toEqual([]);
  });

  test("Meal tracker passes axe audit", async ({
    authenticatedPage: page,
  }) => {
    await page.goto("/trackers/meals");

    await expect(
      page.getByRole("heading", { name: /meal tracker/i }),
    ).toBeVisible();
    await page.waitForTimeout(3000);

    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();

    expect(
      results.violations,
      formatAxeViolations(results.violations),
    ).toEqual([]);
  });

  test("Body measurements tracker passes axe audit", async ({
    authenticatedPage: page,
  }) => {
    await page.goto("/trackers/measurements");

    await expect(
      page.getByRole("heading", { name: /body measurements/i }),
    ).toBeVisible();
    await page.waitForTimeout(3000);

    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();

    expect(
      results.violations,
      formatAxeViolations(results.violations),
    ).toEqual([]);
  });
});

// ---------- Helpers ----------

/**
 * Formats axe violations into a readable string for test failure messages.
 * Uses a permissive type to avoid coupling to axe-core's internal Result type.
 */
function formatAxeViolations(
  violations: Array<{
    id: string;
    impact?: string | null;
    description: string;
    nodes: Array<{ html: string; target: Array<string | string[]> }>;
  }>,
): string {
  if (violations.length === 0) return "";

  return (
    `\n${violations.length} accessibility violation(s) found:\n\n` +
    violations
      .map((v, i) => {
        const nodes = v.nodes
          .slice(0, 3)
          .map((n) => {
            const target = n.target.map((t) => (Array.isArray(t) ? t.join(" > ") : t)).join(", ");
            return `    - ${target}\n      ${n.html.slice(0, 120)}`;
          })
          .join("\n");
        return `  ${i + 1}. [${v.impact ?? "unknown"}] ${v.id}: ${v.description}\n${nodes}`;
      })
      .join("\n\n")
  );
}
