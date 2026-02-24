/**
 * Test data seed helpers for E2E tests.
 *
 * These helpers call the application's API to set up test data.
 * A test database with seeded admin + invitation data is required.
 *
 * Seed script (run before E2E suite):
 *   1. Create test admin user in users table
 *   2. Create invitation for TEST_INVITATION.email with TEST_INVITATION.token
 *   3. Create test user (TEST_USER) for authenticated-flow tests
 */

import type { Page } from "@playwright/test";

/** ISO date string for "today" in YYYY-MM-DD format */
export function todayISO(): string {
  const d = new Date();
  return d.toISOString().split("T")[0];
}

/** ISO date string for the Monday of the current week */
export function currentMondayISO(): string {
  const d = new Date();
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  const monday = new Date(d.setDate(diff));
  return monday.toISOString().split("T")[0];
}

/**
 * Seed a meal entry via the API (requires authenticated session).
 */
export async function seedMealEntry(
  page: Page,
  data: {
    date: string;
    meal_slot: number;
    protein: boolean;
    greens: boolean;
    fats: boolean;
    starch: boolean;
    hec_hunger?: number;
    hec_energy?: number;
    hec_cravings?: number;
    notes?: string;
  },
): Promise<void> {
  const response = await page.request.post("/api/tracking/meal", {
    data,
    headers: { "Content-Type": "application/json" },
  });
  if (!response.ok()) {
    throw new Error(
      `Failed to seed meal entry: ${response.status()} ${await response.text()}`,
    );
  }
}

/**
 * Seed a weekly HEC assessment via the API (requires authenticated session).
 */
export async function seedWeeklyAssessment(
  page: Page,
  data: {
    week_of: string;
    hunger: number;
    energy: number;
    cravings: number;
    sleep?: number;
    mood?: number;
    skin?: number;
    digestion?: number;
    pain?: number;
    stress_management?: number;
  },
): Promise<void> {
  const response = await page.request.post(
    "/api/tracking/weekly-assessment",
    {
      data,
      headers: { "Content-Type": "application/json" },
    },
  );
  if (!response.ok()) {
    throw new Error(
      `Failed to seed weekly assessment: ${response.status()} ${await response.text()}`,
    );
  }
}

/**
 * Seed a body measurement entry via the API (requires authenticated session).
 */
export async function seedBodyMeasurement(
  page: Page,
  data: {
    week_of: string;
    weight?: number;
    waist?: number;
    hips?: number;
    chest?: number;
    left_arm?: number;
    right_arm?: number;
    left_thigh?: number;
    right_thigh?: number;
  },
): Promise<void> {
  const response = await page.request.post(
    "/api/tracking/body-measurement",
    {
      data,
      headers: { "Content-Type": "application/json" },
    },
  );
  if (!response.ok()) {
    throw new Error(
      `Failed to seed body measurement: ${response.status()} ${await response.text()}`,
    );
  }
}
