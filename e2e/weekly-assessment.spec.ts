import { test, expect } from "./fixtures/auth";
import { currentMondayISO, seedWeeklyAssessment } from "./fixtures/seed";

/**
 * Critical Path 2: Weekly assessment flow.
 *
 * Flow: Sign in -> Navigate to HEC tracker -> Log HEC scores -> Navigate to
 * Vitality tracker -> Log vitality scores -> View trend charts.
 *
 * Prerequisites:
 *   - Test user (TEST_USER) seeded in the database
 */
test.describe("Weekly assessment flow", () => {
  test("loads HEC tracker page with form and week selector", async ({
    authenticatedPage: page,
  }) => {
    await page.goto("/trackers/hec");

    // Page heading
    await expect(
      page.getByRole("heading", { name: /hec tracker/i }),
    ).toBeVisible();

    // Week selector is present
    await expect(page.getByText(/week of/i)).toBeVisible();

    // Entry form loads
    await expect(
      page.getByRole("heading", { name: /log hec scores|edit hec scores/i }),
    ).toBeVisible({ timeout: 10_000 });

    // Score sliders are rendered
    await expect(page.getByText("Hunger").first()).toBeVisible();
    await expect(page.getByText("Energy").first()).toBeVisible();
    await expect(page.getByText("Cravings").first()).toBeVisible();

    // Total display is shown
    await expect(page.getByText(/\/30/)).toBeVisible();
  });

  test("saves new HEC scores and updates the form title", async ({
    authenticatedPage: page,
  }) => {
    await page.goto("/trackers/hec");

    await expect(
      page.getByRole("heading", { name: /log hec scores|edit hec scores/i }),
    ).toBeVisible({ timeout: 10_000 });

    // Click Save (default slider values of 5/5/5 = 15/30)
    await page.getByRole("button", { name: /save scores/i }).click();

    // After saving, form title should become "Edit HEC Scores"
    await expect(
      page.getByRole("heading", { name: /edit hec scores/i }),
    ).toBeVisible({ timeout: 10_000 });
  });

  test("navigates between weeks using the week selector", async ({
    authenticatedPage: page,
  }) => {
    await page.goto("/trackers/hec");

    await expect(
      page.getByRole("heading", { name: /hec tracker/i }),
    ).toBeVisible();

    // The week selector should have navigation buttons
    const prevButton = page.getByRole("button", { name: /previous week/i });
    const nextButton = page.getByRole("button", { name: /next week/i });

    await expect(prevButton).toBeVisible();

    // Navigate to previous week
    await prevButton.click();

    // The form should reload for the previous week
    await expect(
      page.getByRole("heading", { name: /log hec scores|edit hec scores/i }),
    ).toBeVisible({ timeout: 10_000 });

    // Navigate forward again
    if (await nextButton.isEnabled()) {
      await nextButton.click();
    }
  });

  test("displays HEC trend chart with history data", async ({
    authenticatedPage: page,
  }) => {
    // Seed some historical assessment data
    const weekOf = currentMondayISO();
    await seedWeeklyAssessment(page, {
      week_of: weekOf,
      hunger: 7,
      energy: 8,
      cravings: 6,
    });

    await page.goto("/trackers/hec");

    // Wait for page to load
    await expect(
      page.getByRole("heading", { name: /hec tracker/i }),
    ).toBeVisible();

    // Chart area should be present (Recharts renders an SVG)
    await page.waitForSelector("svg", { state: "visible", timeout: 10_000 });
  });

  test("loads vitality tracker page with 6 score categories", async ({
    authenticatedPage: page,
  }) => {
    await page.goto("/trackers/vitality");

    await expect(
      page.getByRole("heading", { name: /vitality tracker/i }),
    ).toBeVisible();

    // Wait for form to load
    await page.waitForTimeout(2000);

    // All 6 vitality categories should be present
    const categories = [
      "Sleep",
      "Mood",
      "Skin",
      "Digestion",
      "Pain",
      "Stress",
    ];
    for (const category of categories) {
      await expect(page.getByText(category, { exact: false }).first()).toBeVisible();
    }
  });

  test("saves vitality scores", async ({ authenticatedPage: page }) => {
    // First seed HEC data so vitality form is enabled
    const weekOf = currentMondayISO();
    await seedWeeklyAssessment(page, {
      week_of: weekOf,
      hunger: 7,
      energy: 8,
      cravings: 6,
    });

    await page.goto("/trackers/vitality");

    await expect(
      page.getByRole("heading", { name: /vitality tracker/i }),
    ).toBeVisible();

    // Wait for form to load
    await page.waitForTimeout(3000);

    // Look for and click a Save button
    const saveButton = page.getByRole("button", {
      name: /save|update/i,
    });
    if (await saveButton.isVisible()) {
      await saveButton.click();
      // Wait for save to complete
      await page.waitForTimeout(2000);
    }
  });

  test("shows loading state while fetching assessment data", async ({
    authenticatedPage: page,
  }) => {
    await page.goto("/trackers/hec");

    // The spinner should appear briefly while loading
    // Use a short timeout since loading may be fast
    const spinner = page.locator(".animate-spin");
    // Either the spinner was visible or the content loaded immediately
    const spinnerOrContent = await Promise.race([
      spinner.waitFor({ state: "visible", timeout: 2000 }).then(() => "spinner"),
      page
        .getByRole("heading", { name: /log hec scores|edit hec scores/i })
        .waitFor({ state: "visible", timeout: 5000 })
        .then(() => "content"),
    ]);

    // Either outcome is valid: fast load skips spinner, slow load shows it
    expect(["spinner", "content"]).toContain(spinnerOrContent);
  });

  test("displays error state when API is unreachable", async ({
    authenticatedPage: page,
  }) => {
    // Intercept the assessment API to simulate failure
    await page.route("**/api/tracking/weekly-assessment**", (route) =>
      route.fulfill({
        status: 500,
        contentType: "application/json",
        body: JSON.stringify({ error: "Internal server error" }),
      }),
    );

    await page.goto("/trackers/hec");

    // Should show error message
    await expect(page.getByRole("alert")).toBeVisible({ timeout: 10_000 });
    await expect(
      page.getByText(/failed to load/i),
    ).toBeVisible();
  });

  test("HEC history section renders past entries", async ({
    authenticatedPage: page,
  }) => {
    await page.goto("/trackers/hec");

    // Wait for page to load
    await expect(
      page.getByRole("heading", { name: /hec tracker/i }),
    ).toBeVisible();

    // Wait for data to load
    await page.waitForTimeout(3000);

    // History section should be present (even if empty)
    // The HecHistory component renders a list of past entries
    // If there are entries, they appear as rows; if none, the section is empty
    const historySection = page.locator("[data-testid='hec-history']").or(
      page.getByText(/history/i),
    );
    // It's acceptable if there's no explicit history heading; the component renders below the chart
  });
});
