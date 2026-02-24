import { test, expect } from "@playwright/test";
import { TEST_INVITATION } from "./fixtures/auth";

/**
 * Critical Path 1: Registration to first tracking entry.
 *
 * Flow: Invitation link -> Register -> Dashboard -> Navigate to tracker -> Submit first entry.
 *
 * Prerequisites:
 *   - Test DB seeded with a pending invitation for TEST_INVITATION.email / TEST_INVITATION.token
 *   - No existing user with TEST_INVITATION.email
 */
test.describe("Registration to first tracking entry", () => {
  test.describe.configure({ mode: "serial" });

  test("displays invite-only message without a token", async ({ page }) => {
    await page.goto("/auth/register");

    await expect(page.getByRole("heading", { name: /invite only/i })).toBeVisible();
    await expect(
      page.getByText(/you need a valid invitation link/i),
    ).toBeVisible();

    // "Back to sign in" link is present
    await expect(
      page.getByRole("link", { name: /back to sign in/i }),
    ).toBeVisible();
  });

  test("validates invitation token on mount", async ({ page }) => {
    await page.goto(`/auth/register?token=${TEST_INVITATION.token}`);

    // Should show loading state first
    await expect(page.getByText(/validating your invitation/i)).toBeVisible();

    // Then either show the form (valid) or an error state
    // For a valid token, we expect the registration form
    await expect(
      page.getByRole("heading", { name: /create your account/i }),
    ).toBeVisible({ timeout: 10_000 });

    // Email field should be pre-filled and disabled
    const emailInput = page.locator('[id="reg-email"]');
    await expect(emailInput).toBeVisible();
    await expect(emailInput).toBeDisabled();
    await expect(emailInput).toHaveValue(TEST_INVITATION.email);
  });

  test("shows error for invalid invitation token", async ({ page }) => {
    await page.goto("/auth/register?token=completely-invalid-token-xyz");

    // Wait for validation
    await expect(page.getByText(/validating your invitation/i)).toBeVisible();

    // Should show invalid/expired state
    await expect(
      page.getByRole("heading", { name: /invalid invitation/i }),
    ).toBeVisible({ timeout: 10_000 });
  });

  test("shows error for expired invitation token", async ({ page }) => {
    // Requires a seeded expired token: "e2e-expired-token"
    await page.goto("/auth/register?token=e2e-expired-token");

    await expect(
      page.getByRole("heading", { name: /invitation expired/i }),
    ).toBeVisible({ timeout: 10_000 });
  });

  test("validates password matching on registration form", async ({
    page,
  }) => {
    await page.goto(`/auth/register?token=${TEST_INVITATION.token}`);

    await expect(
      page.getByRole("heading", { name: /create your account/i }),
    ).toBeVisible({ timeout: 10_000 });

    // Fill form with mismatched passwords
    await page.fill('[id="reg-name"]', "Test User");
    await page.fill('[id="reg-password"]', "Password123!");
    await page.fill('[id="reg-confirm-password"]', "DifferentPassword456!");

    await page.getByRole("button", { name: /create account/i }).click();

    // Should show password mismatch error
    await expect(page.getByText(/passwords do not match/i)).toBeVisible();
  });

  test("completes registration with valid credentials", async ({ page }) => {
    await page.goto(`/auth/register?token=${TEST_INVITATION.token}`);

    await expect(
      page.getByRole("heading", { name: /create your account/i }),
    ).toBeVisible({ timeout: 10_000 });

    // Fill in registration form
    await page.fill('[id="reg-name"]', "E2E New User");
    await page.fill('[id="reg-password"]', "SecurePassword123!");
    await page.fill('[id="reg-confirm-password"]', "SecurePassword123!");

    await page.getByRole("button", { name: /create account/i }).click();

    // Should show submitting state
    await expect(page.getByText(/creating account/i)).toBeVisible();

    // Should show success and redirect to dashboard
    await page.waitForURL("**/dashboard**", { timeout: 15_000 });
  });

  test("navigates from dashboard to HEC tracker and submits first entry", async ({
    page,
  }) => {
    // Sign in as the newly registered user
    await page.goto("/auth/sign-in");
    await page.fill('[id="email"]', TEST_INVITATION.email);
    await page.fill('[id="password"]', "SecurePassword123!");
    await page.getByRole("button", { name: /sign in/i }).click();
    await page.waitForURL("**/dashboard**", { timeout: 15_000 });

    // Navigate to the HEC tracker
    await page.goto("/trackers/hec");

    // Wait for the tracker page to load
    await expect(
      page.getByRole("heading", { name: /hec tracker/i }),
    ).toBeVisible({ timeout: 10_000 });

    // Wait for the entry form to load (after API call)
    await expect(
      page.getByRole("heading", { name: /log hec scores/i }),
    ).toBeVisible({ timeout: 10_000 });

    // The sliders should be visible with default values
    await expect(page.getByText(/hunger/i).first()).toBeVisible();
    await expect(page.getByText(/energy/i).first()).toBeVisible();
    await expect(page.getByText(/cravings/i).first()).toBeVisible();

    // Submit the HEC scores using the Save button
    await page.getByRole("button", { name: /save scores/i }).click();

    // Should show loading state during save
    // After save, the form title should change to "Edit HEC Scores"
    await expect(
      page.getByRole("heading", { name: /edit hec scores/i }),
    ).toBeVisible({ timeout: 10_000 });
  });

  test("shows auth method selector on registration page", async ({
    page,
  }) => {
    await page.goto(`/auth/register?token=${TEST_INVITATION.token}`);

    await expect(
      page.getByRole("heading", { name: /create your account/i }),
    ).toBeVisible({ timeout: 10_000 });

    // Auth method buttons should be visible
    await expect(
      page.getByRole("button", { name: /email & password/i }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: /google/i }),
    ).toBeVisible();

    // Switch to Google tab
    await page.getByRole("button", { name: /google/i }).click();

    // Should show Google sign-up button
    await expect(
      page.getByRole("button", { name: /sign up with google/i }),
    ).toBeVisible();
  });
});
