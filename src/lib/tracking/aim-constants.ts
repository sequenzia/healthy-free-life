/**
 * Pure AIM types, constants, and helper functions.
 *
 * This module is safe to import in client components and Edge Runtime
 * because it has zero database or Node.js-specific dependencies.
 */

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
export const HEC_IN_CHECK_THRESHOLD = 15;

/** Number of consecutive non-ideal weeks that triggers a coach notification. */
export const COACH_ALERT_THRESHOLD = 3;

/** Number of initial "Prepare phase" weeks where scenario detection is informational only. */
export const PREPARE_PHASE_WEEKS = 4;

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
