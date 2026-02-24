import { and, desc, eq, sql, between } from "drizzle-orm";

import { db } from "@/db";
import { weeklyAssessments } from "@/db/schema/weekly-assessment";
import { bodyMeasurements } from "@/db/schema/body-measurement";
import { mealEntries } from "@/db/schema/meal-entry";
import { computeHecStatus, type HecStatus } from "./weekly-assessment";

// --- Response types ---

export interface CurrentScenario {
  number: number;
  label: string;
  weeks_in_scenario: number;
}

export interface LatestAssessment {
  id: string;
  week_of: string;
  hunger: number | null;
  energy: number | null;
  cravings: number | null;
  total_hec: number | null;
  hec_status: HecStatus;
  sleep: number | null;
  mood: number | null;
  skin: number | null;
  digestion: number | null;
  pain: number | null;
  stress_management: number | null;
  total_vitality: number | null;
  scenario: number | null;
  created_at: string;
}

export interface HecTrendPoint {
  week_of: string;
  total_hec: number | null;
}

export interface MeasurementTrendPoint {
  week_of: string;
  weight: number | null;
  total_inches: number | null;
}

export interface VitalityLatest {
  sleep: number | null;
  mood: number | null;
  skin: number | null;
  digestion: number | null;
  pain: number | null;
  stress_management: number | null;
}

export interface VitalityTrendPoint {
  week_of: string;
  total_vitality: number | null;
  sleep: number | null;
  mood: number | null;
  skin: number | null;
  digestion: number | null;
  pain: number | null;
  stress_management: number | null;
}

export interface MealCompliance {
  this_week: number | null;
  last_week: number | null;
}

export interface DashboardData {
  current_scenario: CurrentScenario | null;
  latest_assessment: LatestAssessment | null;
  hec_trend: HecTrendPoint[];
  measurement_trend: MeasurementTrendPoint[];
  vitality_latest: VitalityLatest | null;
  vitality_trend: VitalityTrendPoint[];
  meal_compliance: MealCompliance;
}

// --- Scenario label lookup ---

const SCENARIO_LABELS: Record<number, string> = {
  1: "HEC in check. Losing inches/weight.",
  2: "HEC in check. Not losing inches/weight.",
  3: "HEC not in check. Losing inches/weight.",
  4: "HEC not in check. Not losing inches/weight.",
};

// --- Helper: compute Monday-based week boundaries ---

function getWeekBoundaries(): { thisWeekStart: string; thisWeekEnd: string; lastWeekStart: string; lastWeekEnd: string } {
  const now = new Date();
  const today = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));

  // Get the Monday of the current week
  const dayOfWeek = today.getUTCDay(); // 0=Sun, 1=Mon, ..., 6=Sat
  const daysFromMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
  const thisMonday = new Date(today);
  thisMonday.setUTCDate(today.getUTCDate() - daysFromMonday);

  const thisSunday = new Date(thisMonday);
  thisSunday.setUTCDate(thisMonday.getUTCDate() + 6);

  const lastMonday = new Date(thisMonday);
  lastMonday.setUTCDate(thisMonday.getUTCDate() - 7);

  const lastSunday = new Date(thisMonday);
  lastSunday.setUTCDate(thisMonday.getUTCDate() - 1);

  const fmt = (d: Date): string =>
    `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(d.getUTCDate()).padStart(2, "0")}`;

  return {
    thisWeekStart: fmt(thisMonday),
    thisWeekEnd: fmt(thisSunday),
    lastWeekStart: fmt(lastMonday),
    lastWeekEnd: fmt(lastSunday),
  };
}

function parseNumeric(value: string | null | undefined): number | null {
  if (value === null || value === undefined) return null;
  const n = parseFloat(value);
  return isNaN(n) ? null : n;
}

// --- Main aggregation function ---

/**
 * Fetch aggregated dashboard data for a user.
 * Runs queries in parallel to minimize latency.
 * No N+1: each data section is a single query.
 */
export async function getDashboardData(
  userId: string,
  weeks: number = 12,
): Promise<DashboardData> {
  const [assessments, measurements, mealComplianceResult] = await Promise.all([
    // 1. Fetch weekly assessments (for latest, HEC trend, vitality, scenario)
    db
      .select()
      .from(weeklyAssessments)
      .where(eq(weeklyAssessments.userId, userId))
      .orderBy(desc(weeklyAssessments.weekOf))
      .limit(weeks),

    // 2. Fetch body measurements (for measurement trend)
    db
      .select({
        weekOf: bodyMeasurements.weekOf,
        weight: bodyMeasurements.weight,
        totalInches: bodyMeasurements.totalInches,
      })
      .from(bodyMeasurements)
      .where(eq(bodyMeasurements.userId, userId))
      .orderBy(desc(bodyMeasurements.weekOf))
      .limit(weeks),

    // 3. Fetch meal compliance for this week and last week
    fetchMealCompliance(userId),
  ]);

  // Process latest assessment
  const latest = assessments.length > 0 ? assessments[0] : null;

  const latestAssessment: LatestAssessment | null = latest
    ? {
        id: latest.id,
        week_of: latest.weekOf,
        hunger: latest.hunger,
        energy: latest.energy,
        cravings: latest.cravings,
        total_hec: latest.totalHec,
        hec_status: latest.totalHec !== null ? computeHecStatus(latest.totalHec) : "out_of_check",
        sleep: latest.sleep,
        mood: latest.mood,
        skin: latest.skin,
        digestion: latest.digestion,
        pain: latest.pain,
        stress_management: latest.stressManagement,
        total_vitality: latest.totalVitality,
        scenario: latest.scenario,
        created_at: latest.createdAt instanceof Date ? latest.createdAt.toISOString() : String(latest.createdAt),
      }
    : null;

  // Compute current scenario with consecutive weeks count
  const currentScenario = computeCurrentScenario(assessments);

  // Build HEC trend (ascending order for charting)
  const hecTrend: HecTrendPoint[] = assessments
    .map((a) => ({
      week_of: a.weekOf,
      total_hec: a.totalHec,
    }))
    .reverse();

  // Build measurement trend (ascending order for charting)
  const measurementTrend: MeasurementTrendPoint[] = measurements
    .map((m) => ({
      week_of: m.weekOf,
      weight: parseNumeric(m.weight),
      total_inches: parseNumeric(m.totalInches),
    }))
    .reverse();

  // Extract vitality from the latest assessment
  const vitalityLatest: VitalityLatest | null = latest
    ? {
        sleep: latest.sleep,
        mood: latest.mood,
        skin: latest.skin,
        digestion: latest.digestion,
        pain: latest.pain,
        stress_management: latest.stressManagement,
      }
    : null;

  // Build vitality trend (ascending order for charting)
  const vitalityTrend: VitalityTrendPoint[] = assessments
    .map((a) => ({
      week_of: a.weekOf,
      total_vitality: a.totalVitality,
      sleep: a.sleep,
      mood: a.mood,
      skin: a.skin,
      digestion: a.digestion,
      pain: a.pain,
      stress_management: a.stressManagement,
    }))
    .reverse();

  return {
    current_scenario: currentScenario,
    latest_assessment: latestAssessment,
    hec_trend: hecTrend,
    measurement_trend: measurementTrend,
    vitality_latest: vitalityLatest,
    vitality_trend: vitalityTrend,
    meal_compliance: mealComplianceResult,
  };
}

/**
 * Compute the current scenario and how many consecutive weeks the user
 * has been in that scenario (scanning from most recent backward).
 */
function computeCurrentScenario(
  assessments: (typeof weeklyAssessments.$inferSelect)[],
): CurrentScenario | null {
  if (assessments.length === 0) return null;

  const latest = assessments[0];
  if (latest.scenario === null || latest.scenario === undefined) return null;

  const currentNumber = latest.scenario;
  let weeksCount = 1;

  for (let i = 1; i < assessments.length; i++) {
    if (assessments[i].scenario === currentNumber) {
      weeksCount++;
    } else {
      break;
    }
  }

  return {
    number: currentNumber,
    label: SCENARIO_LABELS[currentNumber] ?? `Scenario ${currentNumber}`,
    weeks_in_scenario: weeksCount,
  };
}

/**
 * Fetch meal compliance for this week and last week in a single query.
 * Compliance = (meals with protein AND greens) / total meals.
 */
async function fetchMealCompliance(userId: string): Promise<MealCompliance> {
  const { thisWeekStart, thisWeekEnd, lastWeekStart, lastWeekEnd } = getWeekBoundaries();

  const results = await db
    .select({
      period: sql<string>`CASE
        WHEN ${mealEntries.date} >= ${thisWeekStart} AND ${mealEntries.date} <= ${thisWeekEnd} THEN 'this_week'
        WHEN ${mealEntries.date} >= ${lastWeekStart} AND ${mealEntries.date} <= ${lastWeekEnd} THEN 'last_week'
      END`.as("period"),
      totalMeals: sql<number>`count(*)::int`,
      compliantMeals: sql<number>`count(*) filter (where ${mealEntries.protein} = true and ${mealEntries.greens} = true)::int`,
    })
    .from(mealEntries)
    .where(
      and(
        eq(mealEntries.userId, userId),
        between(mealEntries.date, lastWeekStart, thisWeekEnd),
      ),
    )
    .groupBy(sql`CASE
      WHEN ${mealEntries.date} >= ${thisWeekStart} AND ${mealEntries.date} <= ${thisWeekEnd} THEN 'this_week'
      WHEN ${mealEntries.date} >= ${lastWeekStart} AND ${mealEntries.date} <= ${lastWeekEnd} THEN 'last_week'
    END`);

  let thisWeekCompliance: number | null = null;
  let lastWeekCompliance: number | null = null;

  for (const row of results) {
    const ratio = row.totalMeals > 0
      ? Math.round((row.compliantMeals / row.totalMeals) * 100) / 100
      : null;

    if (row.period === "this_week") {
      thisWeekCompliance = ratio;
    } else if (row.period === "last_week") {
      lastWeekCompliance = ratio;
    }
  }

  return {
    this_week: thisWeekCompliance,
    last_week: lastWeekCompliance,
  };
}
