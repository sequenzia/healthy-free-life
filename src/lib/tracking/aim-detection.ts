import { and, desc, eq } from "drizzle-orm";

import { db } from "@/db";
import { bodyMeasurements } from "@/db/schema/body-measurement";
import { notifications } from "@/db/schema/notification";
import { weeklyAssessments } from "@/db/schema/weekly-assessment";

import {
  type AimDetectionResult,
  SCENARIO_LABELS,
  COACH_ALERT_THRESHOLD,
  isHecInCheck,
  isLosing,
  classifyScenario,
  countConsecutiveNonIdealWeeks,
  isPreparePhaseWeek,
} from "./aim-constants";

// Re-export everything from aim-constants for backward compatibility
export {
  type AimScenario,
  type AimDetectionResult,
  SCENARIO_LABELS,
  HEC_IN_CHECK_THRESHOLD,
  COACH_ALERT_THRESHOLD,
  PREPARE_PHASE_WEEKS,
  isHecInCheck,
  isLosing,
  classifyScenario,
  countConsecutiveNonIdealWeeks,
  isPreparePhaseWeek,
} from "./aim-constants";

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
