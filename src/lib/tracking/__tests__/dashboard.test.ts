import { describe, expect, it, vi, beforeEach } from "vitest";

// Mock the db module
const mockSelect = vi.fn();
const mockFrom = vi.fn();
const mockWhere = vi.fn();
const mockOrderBy = vi.fn();
const mockLimit = vi.fn();
const mockGroupBy = vi.fn();

const chainMethods = {
  select: (...args: unknown[]) => {
    mockSelect(...args);
    return chainMethods;
  },
  from: (...args: unknown[]) => {
    mockFrom(...args);
    return chainMethods;
  },
  where: (...args: unknown[]) => {
    mockWhere(...args);
    return chainMethods;
  },
  orderBy: (...args: unknown[]) => {
    mockOrderBy(...args);
    return chainMethods;
  },
  limit: (...args: unknown[]) => {
    mockLimit(...args);
    return mockLimit.mockReturnValueOnce([])();
  },
  groupBy: (...args: unknown[]) => {
    return mockGroupBy(...args);
  },
};

vi.mock("@/db", () => ({
  db: {
    select: (...args: unknown[]) => chainMethods.select(...args),
  },
}));

vi.mock("@/db/schema/weekly-assessment", () => ({
  weeklyAssessments: { userId: "userId", weekOf: "weekOf" },
}));

vi.mock("@/db/schema/body-measurement", () => ({
  bodyMeasurements: { userId: "userId", weekOf: "weekOf", weight: "weight", totalInches: "totalInches" },
}));

vi.mock("@/db/schema/meal-entry", () => ({
  mealEntries: { userId: "userId", date: "date", protein: "protein", greens: "greens", mealSlot: "mealSlot" },
}));

// We test the exported utility functions of the dashboard module
// The full getDashboardData function requires real DB, so we focus on
// the computeCurrentScenario logic and response shape

import { getDashboardData } from "../dashboard";

describe("getDashboardData", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Default: all queries return empty
    mockLimit.mockReturnValue([]);
    mockGroupBy.mockReturnValue([]);
  });

  it("returns empty dashboard when user has no data", async () => {
    mockLimit.mockReturnValue([]);

    const result = await getDashboardData("user-1", 12);

    expect(result.current_scenario).toBeNull();
    expect(result.latest_assessment).toBeNull();
    expect(result.hec_trend).toEqual([]);
    expect(result.measurement_trend).toEqual([]);
    expect(result.vitality_latest).toBeNull();
    expect(result.vitality_trend).toEqual([]);
    expect(result.meal_compliance).toEqual({
      this_week: null,
      last_week: null,
    });
  });

  // Regression: fetchMealCompliance uses positional GROUP BY (sql`1`)
  // to avoid duplicate parameter indices that cause a PostgreSQL error.
  // See: duplicate sql`` template tags in SELECT and GROUP BY produce
  // different $N param indices, which PostgreSQL cannot structurally match.
  it("processes meal compliance from grouped query results", async () => {
    mockLimit.mockReturnValue([]);
    mockGroupBy.mockReturnValueOnce([
      { period: "this_week", totalMeals: 10, compliantMeals: 8 },
      { period: "last_week", totalMeals: 12, compliantMeals: 9 },
    ]);

    const result = await getDashboardData("user-1", 12);

    expect(result.meal_compliance.this_week).toBe(0.8);
    expect(result.meal_compliance.last_week).toBe(0.75);
  });

  it("handles partial meal compliance (only current week)", async () => {
    mockLimit.mockReturnValue([]);
    mockGroupBy.mockReturnValueOnce([
      { period: "this_week", totalMeals: 5, compliantMeals: 4 },
    ]);

    const result = await getDashboardData("user-1", 12);

    expect(result.meal_compliance.this_week).toBe(0.8);
    expect(result.meal_compliance.last_week).toBeNull();
  });
});
