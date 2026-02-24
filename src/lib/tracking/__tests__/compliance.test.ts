import { describe, expect, it } from "vitest";

import {
  calculateDailyCompliance,
  calculateWeeklyCompliance,
  getCalendarColor,
  getPlanRules,
  isMealCompliantWithPattern,
  resolveEatingPlan,
} from "../compliance";
import type { MealComponents, MealPattern } from "../compliance";

// -- Helper factories --

function makeMeal(
  slot: number,
  components: { protein?: boolean; greens?: boolean; fats?: boolean; starch?: boolean } = {},
): MealComponents {
  return {
    mealSlot: slot,
    protein: components.protein ?? false,
    greens: components.greens ?? false,
    fats: components.fats ?? false,
    starch: components.starch ?? false,
  };
}

/** A+B+C+D meal */
function fullMeal(slot: number): MealComponents {
  return makeMeal(slot, { protein: true, greens: true, fats: true, starch: true });
}

/** A+B only meal */
function abMeal(slot: number): MealComponents {
  return makeMeal(slot, { protein: true, greens: true });
}

/** A+B+D meal (no fats) */
function abdMeal(slot: number): MealComponents {
  return makeMeal(slot, { protein: true, greens: true, starch: true });
}

/** Snack slot (slot 5) with protein */
function snack(): MealComponents {
  return makeMeal(5, { protein: true });
}

// =========================================================================
// resolveEatingPlan
// =========================================================================

describe("resolveEatingPlan", () => {
  it("returns the plan when valid", () => {
    expect(resolveEatingPlan("3_2_1")).toBe("3_2_1");
    expect(resolveEatingPlan("4_2_2")).toBe("4_2_2");
    expect(resolveEatingPlan("3_3")).toBe("3_3");
  });

  it("defaults to 3_2_1 for null/undefined", () => {
    expect(resolveEatingPlan(null)).toBe("3_2_1");
    expect(resolveEatingPlan(undefined)).toBe("3_2_1");
  });

  it("defaults to 3_2_1 for unknown plan string", () => {
    expect(resolveEatingPlan("unknown")).toBe("3_2_1");
    expect(resolveEatingPlan("5_5_5")).toBe("3_2_1");
    expect(resolveEatingPlan("")).toBe("3_2_1");
  });
});

// =========================================================================
// getPlanRules
// =========================================================================

describe("getPlanRules", () => {
  it("returns 3 expected meals for 3_2_1", () => {
    const rules = getPlanRules("3_2_1");
    expect(rules.expectedMealCount).toBe(3);
    expect(rules.mealPatterns).toHaveLength(3);
  });

  it("returns 4 expected meals for 4_2_2", () => {
    const rules = getPlanRules("4_2_2");
    expect(rules.expectedMealCount).toBe(4);
    expect(rules.mealPatterns).toHaveLength(4);
  });

  it("returns 3 expected meals for 3_3", () => {
    const rules = getPlanRules("3_3");
    expect(rules.expectedMealCount).toBe(3);
    expect(rules.mealPatterns).toHaveLength(3);
  });

  it("defaults to 3_2_1 rules for unknown plan", () => {
    const rules = getPlanRules("unknown");
    expect(rules.expectedMealCount).toBe(3);
    expect(rules.mealPatterns).toHaveLength(3);
  });

  it("defaults to 3_2_1 rules for null", () => {
    const rules = getPlanRules(null);
    expect(rules.expectedMealCount).toBe(3);
  });
});

// =========================================================================
// isMealCompliantWithPattern
// =========================================================================

describe("isMealCompliantWithPattern", () => {
  const fullPattern: MealPattern = { protein: true, greens: true, fats: true, starch: true };
  const abPattern: MealPattern = { protein: true, greens: true, fats: false, starch: false };
  const abdPattern: MealPattern = { protein: true, greens: true, fats: false, starch: true };

  it("full meal matches A+B+C+D pattern", () => {
    expect(isMealCompliantWithPattern(fullMeal(1), fullPattern)).toBe(true);
  });

  it("A+B meal matches A+B pattern", () => {
    expect(isMealCompliantWithPattern(abMeal(1), abPattern)).toBe(true);
  });

  it("A+B+D meal matches A+B+D pattern", () => {
    expect(isMealCompliantWithPattern(abdMeal(1), abdPattern)).toBe(true);
  });

  it("A+B meal does NOT match A+B+C+D pattern (missing fats + starch)", () => {
    expect(isMealCompliantWithPattern(abMeal(1), fullPattern)).toBe(false);
  });

  it("extra components do not cause non-compliance", () => {
    // Full meal has fats and starch, but A+B pattern does not require them
    expect(isMealCompliantWithPattern(fullMeal(1), abPattern)).toBe(true);
  });

  it("empty meal fails any pattern requiring components", () => {
    const emptyMeal = makeMeal(1);
    expect(isMealCompliantWithPattern(emptyMeal, abPattern)).toBe(false);
  });
});

// =========================================================================
// calculateDailyCompliance - 3:2:1 plan
// =========================================================================

describe("calculateDailyCompliance - 3:2:1 plan", () => {
  const date = "2026-02-20";
  const plan = "3_2_1";

  it("returns 100% for fully compliant day (2 full meals + 1 A+B meal)", () => {
    const meals = [fullMeal(1), fullMeal(2), abMeal(3)];
    const result = calculateDailyCompliance(date, meals, plan);
    expect(result.percentage).toBe(100);
    expect(result.compliantMeals).toBe(3);
    expect(result.totalExpectedMeals).toBe(3);
    expect(result.calendarColor).toBe("green");
    expect(result.plan).toBe("3_2_1");
  });

  it("returns 100% when snack is included (snack does not affect compliance)", () => {
    const meals = [fullMeal(1), fullMeal(2), abMeal(3), snack()];
    const result = calculateDailyCompliance(date, meals, plan);
    expect(result.percentage).toBe(100);
    expect(result.compliantMeals).toBe(3);
  });

  it("returns partial when only some meals are compliant", () => {
    // 1 full meal + 1 A+B meal = 2 out of 3 patterns matched
    const meals = [fullMeal(1), abMeal(2)];
    const result = calculateDailyCompliance(date, meals, plan);
    expect(result.percentage).toBe(67); // 2/3 rounded
    expect(result.compliantMeals).toBe(2);
    expect(result.calendarColor).toBe("yellow");
  });

  it("returns 0% when no meals are logged", () => {
    const result = calculateDailyCompliance(date, [], plan);
    expect(result.percentage).toBe(0);
    expect(result.compliantMeals).toBe(0);
    expect(result.calendarColor).toBe("red");
  });

  it("returns 0% when only a snack is logged (no regular meals)", () => {
    const result = calculateDailyCompliance(date, [snack()], plan);
    expect(result.percentage).toBe(0);
    expect(result.calendarColor).toBe("red");
  });

  it("handles incomplete meal (no checkboxes) as non-compliant", () => {
    const meals = [makeMeal(1), makeMeal(2), makeMeal(3)];
    const result = calculateDailyCompliance(date, meals, plan);
    expect(result.percentage).toBe(0);
    expect(result.calendarColor).toBe("red");
  });

  it("extra meals beyond expected count do not penalize", () => {
    // 4 meals logged, only 3 expected - extra meal is fine
    const meals = [fullMeal(1), fullMeal(2), abMeal(3), fullMeal(4)];
    const result = calculateDailyCompliance(date, meals, plan);
    expect(result.percentage).toBe(100);
    expect(result.compliantMeals).toBe(3);
  });

  it("returns 33% when only 1 meal matches a pattern", () => {
    // Only 1 A+B meal, nothing else
    const meals = [abMeal(1)];
    const result = calculateDailyCompliance(date, meals, plan);
    expect(result.percentage).toBe(33); // 1/3
    expect(result.calendarColor).toBe("yellow");
  });
});

// =========================================================================
// calculateDailyCompliance - 4:2:2 plan
// =========================================================================

describe("calculateDailyCompliance - 4:2:2 plan", () => {
  const date = "2026-02-20";
  const plan = "4_2_2";

  it("returns 100% for fully compliant day (2 A+B meals + 2 A+B+D meals)", () => {
    const meals = [abdMeal(1), abdMeal(2), abMeal(3), abMeal(4)];
    const result = calculateDailyCompliance(date, meals, plan);
    expect(result.percentage).toBe(100);
    expect(result.compliantMeals).toBe(4);
    expect(result.totalExpectedMeals).toBe(4);
    expect(result.calendarColor).toBe("green");
  });

  it("returns partial for incomplete compliance", () => {
    // Only 2 A+B meals, missing the 2 A+B+D meals
    const meals = [abMeal(1), abMeal(2)];
    const result = calculateDailyCompliance(date, meals, plan);
    expect(result.percentage).toBe(50); // 2/4
    expect(result.calendarColor).toBe("yellow");
  });

  it("snack does not affect compliance", () => {
    const meals = [abdMeal(1), abdMeal(2), abMeal(3), abMeal(4), snack()];
    const result = calculateDailyCompliance(date, meals, plan);
    expect(result.percentage).toBe(100);
  });
});

// =========================================================================
// calculateDailyCompliance - 3:3 plan
// =========================================================================

describe("calculateDailyCompliance - 3:3 plan", () => {
  const date = "2026-02-20";
  const plan = "3_3";

  it("returns 100% for fully compliant day (3 full meals)", () => {
    const meals = [fullMeal(1), fullMeal(2), fullMeal(3)];
    const result = calculateDailyCompliance(date, meals, plan);
    expect(result.percentage).toBe(100);
    expect(result.compliantMeals).toBe(3);
    expect(result.totalExpectedMeals).toBe(3);
    expect(result.calendarColor).toBe("green");
  });

  it("returns partial when some meals lack components", () => {
    // 2 full meals + 1 A+B meal (missing C+D)
    const meals = [fullMeal(1), fullMeal(2), abMeal(3)];
    const result = calculateDailyCompliance(date, meals, plan);
    expect(result.percentage).toBe(67); // 2/3
    expect(result.calendarColor).toBe("yellow");
  });

  it("returns 0% for no meals", () => {
    const result = calculateDailyCompliance(date, [], plan);
    expect(result.percentage).toBe(0);
    expect(result.calendarColor).toBe("red");
  });
});

// =========================================================================
// Edge cases
// =========================================================================

describe("calculateDailyCompliance - edge cases", () => {
  it("unknown plan defaults to 3_2_1", () => {
    const meals = [fullMeal(1), fullMeal(2), abMeal(3)];
    const result = calculateDailyCompliance("2026-02-20", meals, "unknown_plan");
    expect(result.plan).toBe("3_2_1");
    expect(result.percentage).toBe(100);
    expect(result.totalExpectedMeals).toBe(3);
  });

  it("null plan defaults to 3_2_1", () => {
    const meals = [fullMeal(1), fullMeal(2), abMeal(3)];
    const result = calculateDailyCompliance("2026-02-20", meals, null);
    expect(result.plan).toBe("3_2_1");
    expect(result.percentage).toBe(100);
  });

  it("undefined plan defaults to 3_2_1", () => {
    const meals = [fullMeal(1), fullMeal(2), abMeal(3)];
    const result = calculateDailyCompliance("2026-02-20", meals, undefined);
    expect(result.plan).toBe("3_2_1");
    expect(result.percentage).toBe(100);
  });

  it("greedy matching assigns most restrictive patterns first", () => {
    // For 3_2_1: 2 A+B+C+D patterns and 1 A+B pattern
    // If we have 3 full meals, the greedy matching should assign
    // 2 to the A+B+C+D patterns and 1 to the A+B pattern
    const meals = [fullMeal(1), fullMeal(2), fullMeal(3)];
    const result = calculateDailyCompliance("2026-02-20", meals, "3_2_1");
    // All 3 patterns should be matched (full meals satisfy A+B too)
    expect(result.percentage).toBe(100);
    expect(result.compliantMeals).toBe(3);
  });

  it("snack-only day is red (0%)", () => {
    const result = calculateDailyCompliance("2026-02-20", [snack()], "3_2_1");
    expect(result.percentage).toBe(0);
    expect(result.calendarColor).toBe("red");
  });

  it("multiple snacks do not count as regular meals", () => {
    const meals = [
      makeMeal(5, { protein: true }),
      makeMeal(5, { protein: true, greens: true }),
    ];
    const result = calculateDailyCompliance("2026-02-20", meals, "3_2_1");
    expect(result.percentage).toBe(0);
  });
});

// =========================================================================
// getCalendarColor
// =========================================================================

describe("getCalendarColor", () => {
  it("returns gray for future dates", () => {
    const color = getCalendarColor("2030-12-31", [], "3_2_1", "2026-02-20");
    expect(color).toBe("gray");
  });

  it("returns green for 100% compliant past date", () => {
    const meals = [fullMeal(1), fullMeal(2), abMeal(3)];
    const color = getCalendarColor("2026-02-19", meals, "3_2_1", "2026-02-20");
    expect(color).toBe("green");
  });

  it("returns yellow for partially compliant past date", () => {
    const meals = [fullMeal(1)];
    const color = getCalendarColor("2026-02-19", meals, "3_2_1", "2026-02-20");
    expect(color).toBe("yellow");
  });

  it("returns red for unlogged past date", () => {
    const color = getCalendarColor("2026-02-19", [], "3_2_1", "2026-02-20");
    expect(color).toBe("red");
  });

  it("returns appropriate color for today (not future)", () => {
    const meals = [fullMeal(1), fullMeal(2), abMeal(3)];
    const color = getCalendarColor("2026-02-20", meals, "3_2_1", "2026-02-20");
    expect(color).toBe("green");
  });

  it("handles tomorrow as gray", () => {
    const color = getCalendarColor("2026-02-21", [], "3_2_1", "2026-02-20");
    expect(color).toBe("gray");
  });
});

// =========================================================================
// calculateWeeklyCompliance
// =========================================================================

describe("calculateWeeklyCompliance", () => {
  it("calculates weekly compliance across 7 days", () => {
    const mealsByDate = new Map<string, MealComponents[]>();
    // 3 fully compliant days (Mon, Tue, Wed)
    mealsByDate.set("2026-02-16", [fullMeal(1), fullMeal(2), abMeal(3)]);
    mealsByDate.set("2026-02-17", [fullMeal(1), fullMeal(2), abMeal(3)]);
    mealsByDate.set("2026-02-18", [fullMeal(1), fullMeal(2), abMeal(3)]);
    // 1 partial day (Thu)
    mealsByDate.set("2026-02-19", [fullMeal(1)]);
    // 3 unlogged days (Fri, Sat, Sun)

    const result = calculateWeeklyCompliance("2026-02-16", "2026-02-22", mealsByDate, "3_2_1");

    expect(result.dailyResults).toHaveLength(7);
    expect(result.daysTracked).toBe(4);
    expect(result.daysFullyCompliant).toBe(3);
    expect(result.plan).toBe("3_2_1");
    expect(result.startDate).toBe("2026-02-16");
    expect(result.endDate).toBe("2026-02-22");
    // 3 days at 100% + 1 day at 33% + 3 days at 0% = (300 + 33 + 0) / 7 = ~48%
    expect(result.overallPercentage).toBe(48);
  });

  it("returns 100% overall for all compliant days", () => {
    const mealsByDate = new Map<string, MealComponents[]>();
    for (let d = 16; d <= 22; d++) {
      const dateStr = `2026-02-${String(d).padStart(2, "0")}`;
      mealsByDate.set(dateStr, [fullMeal(1), fullMeal(2), abMeal(3)]);
    }

    const result = calculateWeeklyCompliance("2026-02-16", "2026-02-22", mealsByDate, "3_2_1");
    expect(result.overallPercentage).toBe(100);
    expect(result.daysFullyCompliant).toBe(7);
    expect(result.daysTracked).toBe(7);
  });

  it("returns 0% overall for no logged meals", () => {
    const mealsByDate = new Map<string, MealComponents[]>();
    const result = calculateWeeklyCompliance("2026-02-16", "2026-02-22", mealsByDate, "3_2_1");
    expect(result.overallPercentage).toBe(0);
    expect(result.daysTracked).toBe(0);
    expect(result.daysFullyCompliant).toBe(0);
  });

  it("uses resolved plan for all days", () => {
    const mealsByDate = new Map<string, MealComponents[]>();
    mealsByDate.set("2026-02-16", [fullMeal(1), fullMeal(2), fullMeal(3)]);

    const result = calculateWeeklyCompliance("2026-02-16", "2026-02-16", mealsByDate, "3_3");
    expect(result.plan).toBe("3_3");
    expect(result.dailyResults[0].percentage).toBe(100);
  });

  it("handles single-day range", () => {
    const mealsByDate = new Map<string, MealComponents[]>();
    mealsByDate.set("2026-02-20", [fullMeal(1), fullMeal(2), abMeal(3)]);

    const result = calculateWeeklyCompliance("2026-02-20", "2026-02-20", mealsByDate, "3_2_1");
    expect(result.dailyResults).toHaveLength(1);
    expect(result.overallPercentage).toBe(100);
    expect(result.daysTracked).toBe(1);
  });

  it("defaults unknown plan to 3_2_1", () => {
    const mealsByDate = new Map<string, MealComponents[]>();
    mealsByDate.set("2026-02-20", [fullMeal(1), fullMeal(2), abMeal(3)]);

    const result = calculateWeeklyCompliance("2026-02-20", "2026-02-20", mealsByDate, "bad_plan");
    expect(result.plan).toBe("3_2_1");
  });
});

// =========================================================================
// Plan change mid-program
// =========================================================================

describe("plan change mid-program", () => {
  it("different plans can be used for different days independently", () => {
    // Simulate plan change: Mon-Wed on 3_2_1, Thu-Sun on 4_2_2
    // Each day's compliance is calculated independently with its own plan
    const monMeals = [fullMeal(1), fullMeal(2), abMeal(3)];
    const thuMeals = [abdMeal(1), abdMeal(2), abMeal(3), abMeal(4)];

    const monResult = calculateDailyCompliance("2026-02-16", monMeals, "3_2_1");
    const thuResult = calculateDailyCompliance("2026-02-19", thuMeals, "4_2_2");

    expect(monResult.plan).toBe("3_2_1");
    expect(monResult.percentage).toBe(100);
    expect(thuResult.plan).toBe("4_2_2");
    expect(thuResult.percentage).toBe(100);
  });
});

// =========================================================================
// Smart matching tests
// =========================================================================

describe("smart meal-pattern matching", () => {
  it("3_2_1: 3 A+B meals correctly matches 1 to A+B pattern, 0 to A+B+C+D patterns", () => {
    // 3 meals with only protein+greens can only satisfy 1 A+B pattern
    const meals = [abMeal(1), abMeal(2), abMeal(3)];
    const result = calculateDailyCompliance("2026-02-20", meals, "3_2_1");
    // Only 1 pattern (the A+B-only one) can be matched
    expect(result.compliantMeals).toBe(1);
    expect(result.percentage).toBe(33);
  });

  it("3_2_1: mix of full and A+B meals finds optimal assignment", () => {
    // 2 full meals + 1 A+B meal = perfect 3_2_1 compliance
    const meals = [fullMeal(1), abMeal(2), fullMeal(3)];
    const result = calculateDailyCompliance("2026-02-20", meals, "3_2_1");
    expect(result.compliantMeals).toBe(3);
    expect(result.percentage).toBe(100);
  });

  it("4_2_2: A+B+C+D meals satisfy A+B+D patterns (extra fats ok)", () => {
    // Full meals have fats, but 4_2_2 A+B+D patterns don't require fats
    // Extra components do not penalize
    const meals = [fullMeal(1), fullMeal(2), abMeal(3), abMeal(4)];
    const result = calculateDailyCompliance("2026-02-20", meals, "4_2_2");
    expect(result.percentage).toBe(100);
  });
});
