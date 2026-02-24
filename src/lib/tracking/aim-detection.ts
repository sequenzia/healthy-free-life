import { and, desc, eq, sql } from "drizzle-orm";

import { db } from "@/db";
import { bodyMeasurements } from "@/db/schema/body-measurement";
import { notifications } from "@/db/schema/notification";
import { weeklyAssessments } from "@/db/schema/weekly-assessment";

/** AIM scenario number (1-4). */
export type AimScenario = 1 | 2 | 3 | 4;

/** Labels for each AIM scenario. */
export const SCENARIO_LABELS: Record<AimScenario, string> = {
  1: "HEC in check. Losing inches/weight.",
  2: "HEC in check. Not losing inches/weight.",
  3: "HEC not in check. Losing inches/weight.",
  4: "HEC not in check. Not losing inches/weight.",
};

/** Threshold for HEC "in check" status. */
const HEC_IN_CHECK_THRESHOLD = 15;

/** Number of consecutive non-ideal weeks that triggers a coach notification. */
const COACH_ALERT_THRESHOLD = 3;

/** Number of initial "Prepare phase" weeks where scenario detection is informational only. */
const PREPARE_PHASE_WEEKS = 4;

export interface AimDetectionResult {
  scenario: AimScenario;
  label: string;
  hecInCheck: boolean;
  losing: boolean;
  isPreparePhase: boolean;
  consecutiveNonIdealWeeks: number;
  coachAlertTriggered: boolean;
}

/**
 * Determine whether HEC is "in check" based on total HEC score.
 * If totalHec is null (incomplete assessment), HEC is considered NOT in check.
 */
export function isHecInCheck(totalHec: number | null): boolean {
  if (totalHec === null) return false;
  return totalHec >= HEC_IN_CHECK_THRESHOLD;
}

/**
 * Determine whether the user is "losing" by comparing current vs previous measurements.
 *
 * "Losing" means: current total inches < previous total inches OR current weight < previous weight.
 * Equal values count as "not losing".
 * If there is no previous measurement, or both comparisons are impossible (null values), returns false.
 */
export function isLosing(
  current: { totalInches: string | null; weight: string | null },
  previous: { totalInches: string | null; weight: string | null } | null,
): boolean {
  if (!previous) return false;

  const currentInches = current.totalInches !== null ? parseFloat(current.totalInches) : null;
  const previousInches = previous.totalInches !== null ? parseFloat(previous.totalInches) : null;
  const currentWeight = current.weight !== null ? parseFloat(current.weight) : null;
  const previousWeight = previous.weight !== null ? parseFloat(previous.weight) : null;

  if (currentInches !== null && previousInches !== null && currentInches < previousInches) {
    return true;
  }

  if (currentWeight !== null && previousWeight !== null && currentWeight < previousWeight) {
    return true;
  }

  return false;
}

/**
 * Classify the AIM scenario based on HEC status and losing status.
 */
export function classifyScenario(hecInCheck: boolean, losing: boolean): AimScenario {
  if (hecInCheck && losing) return 1;
  if (hecInCheck && !losing) return 2;
  if (!hecInCheck && losing) return 3;
  return 4;
}

/**
 * Count consecutive non-ideal weeks (scenario != 1) from the most recent assessment backward.
 * The current assessment's scenario is included in the count.
 */
export function countConsecutiveNonIdealWeeks(
  scenarios: (number | null)[],
): number {
  let count = 0;
  for (const scenario of scenarios) {
    if (scenario === null || scenario !== 1) {
      count++;
    } else {
      break;
    }
  }
  return count;
}

/**
 * Determine whether a given weekOf date falls within the prepare phase
 * (first N weeks of a user's assessments).
 */
export function isPreparePhaseWeek(
  weekOf: string,
  allWeekDates: string[],
): boolean {
  if (allWeekDates.length === 0) return true;

  const sorted = [...allWeekDates].sort();
  const index = sorted.indexOf(weekOf);

  if (index === -1) {
    // Not in the list — if it would be before the 4th week, it's prepare phase
    const withNew = [...sorted, weekOf].sort();
    const newIndex = withNew.indexOf(weekOf);
    return newIndex < PREPARE_PHASE_WEEKS;
  }

  return index < PREPARE_PHASE_WEEKS;
}

/**
 * Run full AIM scenario detection for a user's weekly assessment.
 *
 * 1. Looks up the assessment and its HEC total
 * 2. Looks up current + previous body measurements to determine "losing" status
 * 3. Classifies the scenario (1-4)
 * 4. Stores the scenario on the assessment record
 * 5. Counts consecutive non-ideal weeks
 * 6. Triggers a coach notification at 3+ consecutive non-ideal weeks
 */
export async function runAimDetection(
  userId: string,
  weekOf: string,
): Promise<AimDetectionResult> {
  // Fetch the current assessment
  const [assessment] = await db
    .select({
      id: weeklyAssessments.id,
      totalHec: weeklyAssessments.totalHec,
    })
    .from(weeklyAssessments)
    .where(
      and(
        eq(weeklyAssessments.userId, userId),
        eq(weeklyAssessments.weekOf, weekOf),
      ),
    )
    .limit(1);

  if (!assessment) {
    throw new Error(`No assessment found for user ${userId} week ${weekOf}`);
  }

  // Fetch current and previous body measurements (ordered desc by week)
  const measurements = await db
    .select({
      weekOf: bodyMeasurements.weekOf,
      totalInches: bodyMeasurements.totalInches,
      weight: bodyMeasurements.weight,
    })
    .from(bodyMeasurements)
    .where(eq(bodyMeasurements.userId, userId))
    .orderBy(desc(bodyMeasurements.weekOf))
    .limit(20);

  const currentMeasurement = measurements.find((m) => m.weekOf === weekOf) ?? null;
  const previousMeasurement = measurements.find((m) => m.weekOf < weekOf) ?? null;

  // Determine HEC in check and losing status
  const hecInCheck = isHecInCheck(assessment.totalHec);
  const losing = currentMeasurement
    ? isLosing(currentMeasurement, previousMeasurement)
    : false;

  // Classify scenario
  const scenario = classifyScenario(hecInCheck, losing);

  // Store scenario on the assessment
  await db
    .update(weeklyAssessments)
    .set({ scenario })
    .where(eq(weeklyAssessments.id, assessment.id));

  // Determine prepare phase status
  const allAssessmentWeeks = await db
    .select({ weekOf: weeklyAssessments.weekOf })
    .from(weeklyAssessments)
    .where(eq(weeklyAssessments.userId, userId))
    .orderBy(weeklyAssessments.weekOf);

  const allWeekDates = allAssessmentWeeks.map((a) => a.weekOf);
  const preparePhase = isPreparePhaseWeek(weekOf, allWeekDates);

  // Get recent scenarios for consecutive non-ideal tracking (most recent first)
  const recentAssessments = await db
    .select({ scenario: weeklyAssessments.scenario })
    .from(weeklyAssessments)
    .where(eq(weeklyAssessments.userId, userId))
    .orderBy(desc(weeklyAssessments.weekOf))
    .limit(20);

  // The current assessment's scenario was just updated; use our computed value
  const scenarioList = recentAssessments.map((a, i) =>
    i === 0 ? scenario : a.scenario,
  );
  const consecutiveNonIdealWeeks = countConsecutiveNonIdealWeeks(scenarioList);

  // Trigger coach notification if 3+ consecutive non-ideal weeks (not during prepare phase)
  let coachAlertTriggered = false;
  if (consecutiveNonIdealWeeks >= COACH_ALERT_THRESHOLD && !preparePhase) {
    await db.insert(notifications).values({
      userId,
      type: "alert",
      title: "User needs attention",
      body: `User has been in a non-ideal AIM scenario for ${consecutiveNonIdealWeeks} consecutive weeks (currently Scenario ${scenario}: ${SCENARIO_LABELS[scenario]}).`,
    });
    coachAlertTriggered = true;
  }

  return {
    scenario,
    label: SCENARIO_LABELS[scenario],
    hecInCheck,
    losing,
    isPreparePhase: preparePhase,
    consecutiveNonIdealWeeks,
    coachAlertTriggered,
  };
}
