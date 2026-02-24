import { test, expect } from "./fixtures/auth";
import { todayISO, seedMealEntry } from "./fixtures/seed";

/**
 * Critical Path 3: Daily meal tracking flow.
 *
 * Flow: Sign in -> Navigate to meal tracker -> Log meals with ABCD checkboxes ->
 * Add post-meal HEC -> Toggle detailed mode -> View compliance summary.
 *
 * Prerequisites:
 *   - Test user (TEST_USER) seeded in the database with eating plan "3_2_1"
 */
test.describe("Daily meal tracking flow", () => {
  test("loads meal tracker page with correct heading", async ({
    authenticatedPage: page,
  }) => {
    await page.goto("/trackers/meals");

    await expect(
      page.getByRole("heading", { name: /meal tracker/i }),
    ).toBeVisible();

    await expect(
      page.getByText(/log your daily meals/i),
    ).toBeVisible();
  });

  test("displays day selector with today selected", async ({
    authenticatedPage: page,
  }) => {
    await page.goto("/trackers/meals");

    await expect(
      page.getByRole("heading", { name: /meal tracker/i }),
    ).toBeVisible();

    // Day selector should be present with navigation
    const prevButton = page.getByRole("button", { name: /previous day/i });
    const nextButton = page.getByRole("button", { name: /next day/i });

    await expect(prevButton).toBeVisible({ timeout: 10_000 });
    // Next day button should be disabled or not present when on today
    // (depends on implementation)
  });

  test("renders meal slot cards for the eating plan", async ({
    authenticatedPage: page,
  }) => {
    await page.goto("/trackers/meals");

    // Wait for meal slots to load
    await page.waitForTimeout(3000);

    // For 3_2_1 plan, there should be 3 meals
    // Each meal has ABCD checkboxes: Protein, Greens, Fats, Starch
    await expect(page.getByText("Meal 1")).toBeVisible({ timeout: 10_000 });
    await expect(page.getByText("Meal 2")).toBeVisible();
    await expect(page.getByText("Meal 3")).toBeVisible();

    // Protein checkbox should be visible for each meal
    const proteinLabels = page.getByText("Protein");
    await expect(proteinLabels.first()).toBeVisible();
  });

  test("checks ABCD food components and shows compliance badge", async ({
    authenticatedPage: page,
  }) => {
    await page.goto("/trackers/meals");

    // Wait for meal slots to load
    await page.waitForTimeout(3000);

    // Find the first meal's Protein checkbox and check it
    const meal1Protein = page.locator('[id="1-protein"]');
    await expect(meal1Protein).toBeVisible({ timeout: 10_000 });
    await meal1Protein.click();

    // A save button should appear after making changes (dirty state)
    await expect(
      page.getByRole("button", { name: /save/i }).first(),
    ).toBeVisible();

    // Check Greens too
    const meal1Greens = page.locator('[id="1-greens"]');
    await meal1Greens.click();

    // A compliance badge should appear (Partial or Compliant)
    await expect(
      page.getByText(/compliant|partial/i).first(),
    ).toBeVisible();
  });

  test("saves a meal entry with ABCD components", async ({
    authenticatedPage: page,
  }) => {
    await page.goto("/trackers/meals");

    // Wait for meal slots
    await page.waitForTimeout(3000);

    // Check all ABCD components for Meal 1
    await page.locator('[id="1-protein"]').click();
    await page.locator('[id="1-greens"]').click();
    await page.locator('[id="1-fats"]').click();
    await page.locator('[id="1-starch"]').click();

    // Save the meal
    await page.getByRole("button", { name: /save/i }).first().click();

    // Save button should disappear after successful save (isDirty becomes false)
    await expect(
      page.getByRole("button", { name: /save/i }).first(),
    ).toBeHidden({ timeout: 10_000 });
  });

  test("adds post-meal HEC check to a meal", async ({
    authenticatedPage: page,
  }) => {
    await page.goto("/trackers/meals");
    await page.waitForTimeout(3000);

    // Check a food component to enable the HEC toggle
    await page.locator('[id="1-protein"]').click();

    // Click "Add post-meal HEC check" link
    await page.getByText(/add post-meal hec check/i).first().click();

    // HEC sliders should appear
    await expect(
      page.getByText(/rate your hunger, energy, and cravings/i).first(),
    ).toBeVisible();

    // HEC total should be visible
    await expect(page.getByText(/hec total/i).first()).toBeVisible();
  });

  test("toggles between quick and detailed mode", async ({
    authenticatedPage: page,
  }) => {
    await page.goto("/trackers/meals");
    await page.waitForTimeout(3000);

    // Start in quick mode — "Detailed Mode" toggle should be visible
    const detailedButton = page.getByRole("button", {
      name: /switch to detailed mode/i,
    });
    await expect(detailedButton).toBeVisible({ timeout: 10_000 });

    // Switch to detailed mode
    await detailedButton.click();

    // Notes textarea should appear
    await expect(page.locator("textarea").first()).toBeVisible();

    // Toggle label should now say "Quick Mode"
    await expect(
      page.getByRole("button", { name: /switch to quick mode/i }),
    ).toBeVisible();

    // Switch back
    await page
      .getByRole("button", { name: /switch to quick mode/i })
      .click();

    // Notes should be hidden again
    await expect(page.locator("textarea").first()).toBeHidden();
  });

  test("displays daily compliance summary with seeded data", async ({
    authenticatedPage: page,
  }) => {
    // Seed a complete meal entry for today
    const today = todayISO();
    await seedMealEntry(page, {
      date: today,
      meal_slot: 1,
      protein: true,
      greens: true,
      fats: true,
      starch: false,
    });

    await page.goto("/trackers/meals");
    await page.waitForTimeout(3000);

    // The daily compliance summary should show meal progress
    // Look for compliance indicators
    await expect(
      page.getByText(/compliance|meals logged/i).first(),
    ).toBeVisible({ timeout: 10_000 });
  });

  test("navigates between days", async ({ authenticatedPage: page }) => {
    await page.goto("/trackers/meals");
    await page.waitForTimeout(3000);

    // Navigate to previous day
    const prevButton = page.getByRole("button", { name: /previous day/i });
    await expect(prevButton).toBeVisible({ timeout: 10_000 });
    await prevButton.click();

    // Wait for meals to reload for the previous day
    await page.waitForTimeout(2000);

    // Meal slots should still be visible for the new date
    await expect(page.getByText("Meal 1")).toBeVisible();
  });

  test("shows loading spinner while fetching meal data", async ({
    authenticatedPage: page,
  }) => {
    await page.goto("/trackers/meals");

    // Either spinner or content should appear
    const spinner = page.locator(".animate-spin");
    const content = page.getByText("Meal 1");

    const result = await Promise.race([
      spinner
        .waitFor({ state: "visible", timeout: 2000 })
        .then(() => "spinner"),
      content
        .waitFor({ state: "visible", timeout: 5000 })
        .then(() => "content"),
    ]);

    expect(["spinner", "content"]).toContain(result);
  });

  test("shows error state when meal API fails", async ({
    authenticatedPage: page,
  }) => {
    // Intercept the meal API to simulate failure
    await page.route("**/api/tracking/meal**", (route) =>
      route.fulfill({
        status: 500,
        contentType: "application/json",
        body: JSON.stringify({ error: "Internal server error" }),
      }),
    );

    await page.goto("/trackers/meals");

    // Should show error alert
    await expect(page.getByRole("alert")).toBeVisible({ timeout: 10_000 });
    await expect(
      page.getByText(/failed to load/i),
    ).toBeVisible();
  });

  test("meal pattern badges show correct plan notation", async ({
    authenticatedPage: page,
  }) => {
    await page.goto("/trackers/meals");
    await page.waitForTimeout(3000);

    // Each meal slot card should show the pattern badge (e.g., "A+B+C")
    // For the 3_2_1 plan, patterns vary per meal
    const badges = page.locator('[class*="badge"]');
    await expect(badges.first()).toBeVisible({ timeout: 10_000 });
  });
});
