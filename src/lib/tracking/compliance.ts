/**
 * Eating plan compliance calculation logic.
 *
 * Each eating plan defines a set of expected meal patterns.
 * Compliance = % of expected meals logged with the correct component pattern.
 *
 * Plans:
 *   3:2:1 (Standard): 3 meals + optional snack. 2 meals A+B+C+D, 1 meal A+B only.
 *   4:2:2 (Exerciser): 4 meals + optional snack. 2 meals A+B only, 2 meals A+B+D.
 *   3:3  (Maintenance): 3 meals + optional snack. All 3 meals A+B+C+D.
 *
 * A = Protein, B = Greens, C = Fats, D = Starch
 *
 * Calendar color coding:
 *   green  = 100% compliance
 *   yellow = partial (1-99%)
 *   red    = not logged (0% or no meals)
 *   gray   = future date
 */

export type EatingPlan = "3_2_1" | "4_2_2" | "3_3";

/** Pattern describing which meal components are required */
export interface MealPattern {
  protein: boolean;
  greens: boolean;
  fats: boolean;
  starch: boolean;
}

/** A logged meal's component data */
export interface MealComponents {
  mealSlot: number;
  protein: boolean;
  greens: boolean;
  fats: boolean;
  starch: boolean;
}

/** Result of daily compliance calculation */
export interface DailyComplianceResult {
  date: string;
  plan: EatingPlan;
  totalExpectedMeals: number;
  compliantMeals: number;
  percentage: number;
  calendarColor: CalendarColor;
}

/** Result of weekly compliance calculation */
export interface WeeklyComplianceResult {
  startDate: string;
  endDate: string;
  plan: EatingPlan;
  dailyResults: DailyComplianceResult[];
  overallPercentage: number;
  daysTracked: number;
  daysFullyCompliant: number;
}

export type CalendarColor = "green" | "yellow" | "red" | "gray";

/** Plan rule: defines expected meal patterns for each eating plan */
export interface PlanRules {
  /** Total expected meals (excluding snack) */
  expectedMealCount: number;
  /** Required patterns for meals, sorted by specificity (most restrictive first) */
  mealPatterns: MealPattern[];
}

const PLAN_RULES: Record<EatingPlan, PlanRules> = {
  // 3:2:1: 3 meals. 2 meals A+B+C+D, 1 meal A+B only
  "3_2_1": {
    expectedMealCount: 3,
    mealPatterns: [
      { protein: true, greens: true, fats: true, starch: true },
      { protein: true, greens: true, fats: true, starch: true },
      { protein: true, greens: true, fats: false, starch: false },
    ],
  },
  // 4:2:2: 4 meals. 2 meals A+B only, 2 meals A+B+D
  "4_2_2": {
    expectedMealCount: 4,
    mealPatterns: [
      { protein: true, greens: true, fats: false, starch: true },
      { protein: true, greens: true, fats: false, starch: true },
      { protein: true, greens: true, fats: false, starch: false },
      { protein: true, greens: true, fats: false, starch: false },
    ],
  },
  // 3:3: 3 meals. All 3 A+B+C+D
  "3_3": {
    expectedMealCount: 3,
    mealPatterns: [
      { protein: true, greens: true, fats: true, starch: true },
      { protein: true, greens: true, fats: true, starch: true },
      { protein: true, greens: true, fats: true, starch: true },
    ],
  },
};

/**
 * Resolve the plan rules for a given eating plan string.
 * Unknown plans default to 3:2:1 (standard).
 */
export function getPlanRules(plan: string | null | undefined): PlanRules {
  if (plan && plan in PLAN_RULES) {
    return PLAN_RULES[plan as EatingPlan];
  }
  return PLAN_RULES["3_2_1"];
}

/**
 * Resolve an eating plan string to a valid EatingPlan, defaulting to 3_2_1.
 */
export function resolveEatingPlan(plan: string | null | undefined): EatingPlan {
  if (plan && plan in PLAN_RULES) {
    return plan as EatingPlan;
  }
  return "3_2_1";
}

/**
 * Check if a meal matches a specific required pattern.
 *
 * A meal is compliant with a pattern when it has all required components set to true.
 * Having extra components beyond the pattern does not cause non-compliance.
 */
export function isMealCompliantWithPattern(
  meal: MealComponents,
  pattern: MealPattern,
): boolean {
  if (pattern.protein && !meal.protein) return false;
  if (pattern.greens && !meal.greens) return false;
  if (pattern.fats && !meal.fats) return false;
  if (pattern.starch && !meal.starch) return false;
  return true;
}

/**
 * Calculate daily compliance for a set of logged meals against an eating plan.
 *
 * Uses a greedy matching algorithm: for each pattern (most restrictive first),
 * find the best matching meal. This maximizes the number of compliant meals.
 *
 * Snacks (mealSlot === 5) are excluded from compliance calculation
 * (snack is optional and does not penalize).
 *
 * Extra meals beyond the expected count do not penalize compliance.
 */
export function calculateDailyCompliance(
  date: string,
  meals: MealComponents[],
  plan: string | null | undefined,
): DailyComplianceResult {
  const resolvedPlan = resolveEatingPlan(plan);
  const rules = getPlanRules(resolvedPlan);

  // Filter out snacks (slot 5) - snacks don't count toward compliance
  const regularMeals = meals.filter((m) => m.mealSlot !== 5);

  if (regularMeals.length === 0) {
    return {
      date,
      plan: resolvedPlan,
      totalExpectedMeals: rules.expectedMealCount,
      compliantMeals: 0,
      percentage: 0,
      calendarColor: "red",
    };
  }

  // Greedy matching: try to match each pattern to an available meal
  // Sort patterns by restrictiveness (more required components first) for better matching
  const sortedPatterns = [...rules.mealPatterns].sort((a, b) => {
    const countA = [a.protein, a.greens, a.fats, a.starch].filter(Boolean).length;
    const countB = [b.protein, b.greens, b.fats, b.starch].filter(Boolean).length;
    return countB - countA;
  });

  const usedMealIndices = new Set<number>();
  let compliantCount = 0;

  for (const pattern of sortedPatterns) {
    for (let i = 0; i < regularMeals.length; i++) {
      if (usedMealIndices.has(i)) continue;
      if (isMealCompliantWithPattern(regularMeals[i], pattern)) {
        usedMealIndices.add(i);
        compliantCount++;
        break;
      }
    }
  }

  const percentage = Math.round((compliantCount / rules.expectedMealCount) * 100);

  let calendarColor: CalendarColor;
  if (percentage === 100) {
    calendarColor = "green";
  } else if (percentage > 0) {
    calendarColor = "yellow";
  } else {
    calendarColor = "red";
  }

  return {
    date,
    plan: resolvedPlan,
    totalExpectedMeals: rules.expectedMealCount,
    compliantMeals: compliantCount,
    percentage,
    calendarColor,
  };
}

/**
 * Determine calendar color for a date.
 *
 * Future dates are always gray.
 * Past/present dates use compliance-based coloring:
 *   green = 100%, yellow = partial, red = not logged
 */
export function getCalendarColor(
  date: string,
  meals: MealComponents[],
  plan: string | null | undefined,
  today?: string,
): CalendarColor {
  const todayStr = today ?? new Date().toISOString().split("T")[0];

  if (date > todayStr) {
    return "gray";
  }

  const result = calculateDailyCompliance(date, meals, plan);
  return result.calendarColor;
}

/**
 * Calculate weekly compliance across multiple days.
 *
 * Groups meals by date and computes per-day compliance, then
 * averages across days that have at least one logged meal.
 *
 * Days with no logged meals count as 0% in the overall average.
 */
export function calculateWeeklyCompliance(
  startDate: string,
  endDate: string,
  mealsByDate: Map<string, MealComponents[]>,
  plan: string | null | undefined,
): WeeklyComplianceResult {
  const resolvedPlan = resolveEatingPlan(plan);
  const dailyResults: DailyComplianceResult[] = [];

  // Iterate through each day in the range
  const start = new Date(startDate + "T00:00:00Z");
  const end = new Date(endDate + "T00:00:00Z");
  const current = new Date(start);

  while (current <= end) {
    const dateStr = current.toISOString().split("T")[0];
    const meals = mealsByDate.get(dateStr) ?? [];
    const dayResult = calculateDailyCompliance(dateStr, meals, resolvedPlan);
    dailyResults.push(dayResult);
    current.setUTCDate(current.getUTCDate() + 1);
  }

  const totalDays = dailyResults.length;
  const daysTracked = dailyResults.filter((d) => {
    const meals = mealsByDate.get(d.date) ?? [];
    return meals.filter((m) => m.mealSlot !== 5).length > 0;
  }).length;
  const daysFullyCompliant = dailyResults.filter((d) => d.percentage === 100).length;

  const overallPercentage =
    totalDays > 0
      ? Math.round(dailyResults.reduce((sum, d) => sum + d.percentage, 0) / totalDays)
      : 0;

  return {
    startDate,
    endDate,
    plan: resolvedPlan,
    dailyResults,
    overallPercentage,
    daysTracked,
    daysFullyCompliant,
  };
}
