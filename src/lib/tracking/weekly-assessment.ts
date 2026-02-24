import { and, desc, eq, sql } from "drizzle-orm";

import { db } from "@/db";
import { weeklyAssessments } from "@/db/schema/weekly-assessment";

export type HecStatus = "out_of_check" | "good" | "great";

export interface WeeklyAssessmentInput {
  week_of: string;
  hunger: number;
  energy: number;
  cravings: number;
  sleep?: number | null;
  mood?: number | null;
  skin?: number | null;
  digestion?: number | null;
  pain?: number | null;
  stress_management?: number | null;
}

export interface ValidationError {
  field: string;
  message: string;
}

const SCORE_FIELDS = [
  "hunger",
  "energy",
  "cravings",
  "sleep",
  "mood",
  "skin",
  "digestion",
  "pain",
  "stress_management",
] as const;

const HEC_FIELDS = ["hunger", "energy", "cravings"] as const;

/**
 * Compute HEC status from total HEC score.
 * <15 = "out_of_check", 15-20 = "good", 20+ = "great"
 */
export function computeHecStatus(totalHec: number): HecStatus {
  if (totalHec < 15) return "out_of_check";
  if (totalHec <= 20) return "good";
  return "great";
}

/**
 * Validate that a date string is a valid Monday date in YYYY-MM-DD format.
 */
export function isValidMondayDate(dateStr: string): boolean {
  const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
  if (!dateRegex.test(dateStr)) return false;

  const date = new Date(dateStr + "T00:00:00Z");
  if (isNaN(date.getTime())) return false;

  // Verify the date components match (catches invalid dates like 2026-02-30)
  const [year, month, day] = dateStr.split("-").map(Number);
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() + 1 !== month ||
    date.getUTCDate() !== day
  ) {
    return false;
  }

  // Must be a Monday (getUTCDay: 0=Sun, 1=Mon)
  return date.getUTCDay() === 1;
}

/**
 * Check if the given week_of date is in the future.
 */
export function isFutureWeek(weekOfStr: string): boolean {
  const weekOf = new Date(weekOfStr + "T00:00:00Z");
  const today = new Date();
  // Compare date-only (strip time from today)
  const todayDate = new Date(
    Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()),
  );
  return weekOf > todayDate;
}

/**
 * Validate all fields of a weekly assessment input.
 * Returns an array of validation errors (empty if valid).
 */
export function validateAssessmentInput(
  input: Record<string, unknown>,
): ValidationError[] {
  const errors: ValidationError[] = [];

  // Validate week_of
  if (!input.week_of || typeof input.week_of !== "string") {
    errors.push({
      field: "week_of",
      message: "week_of is required and must be a date string (YYYY-MM-DD)",
    });
  } else if (!isValidMondayDate(input.week_of)) {
    errors.push({
      field: "week_of",
      message: "week_of must be a valid Monday date in YYYY-MM-DD format",
    });
  } else if (isFutureWeek(input.week_of)) {
    errors.push({
      field: "week_of",
      message: "Cannot enter assessments for future weeks",
    });
  }

  // Validate HEC fields (required)
  for (const field of HEC_FIELDS) {
    const value = input[field];
    if (value === undefined || value === null) {
      errors.push({
        field,
        message: `${field} is required`,
      });
    } else if (!Number.isInteger(value) || (value as number) < 1 || (value as number) > 10) {
      errors.push({
        field,
        message: `${field} must be an integer between 1 and 10`,
      });
    }
  }

  // Validate optional vitality fields
  const vitalityFields = SCORE_FIELDS.filter(
    (f) => !HEC_FIELDS.includes(f as (typeof HEC_FIELDS)[number]),
  );
  for (const field of vitalityFields) {
    const value = input[field];
    if (value !== undefined && value !== null) {
      if (!Number.isInteger(value) || (value as number) < 1 || (value as number) > 10) {
        errors.push({
          field,
          message: `${field} must be an integer between 1 and 10`,
        });
      }
    }
  }

  return errors;
}

/**
 * Create or update a weekly assessment (upsert on user_id + week_of).
 */
export async function upsertWeeklyAssessment(
  userId: string,
  input: WeeklyAssessmentInput,
): Promise<typeof weeklyAssessments.$inferSelect> {
  const [result] = await db
    .insert(weeklyAssessments)
    .values({
      userId,
      weekOf: input.week_of,
      hunger: input.hunger,
      energy: input.energy,
      cravings: input.cravings,
      sleep: input.sleep ?? null,
      mood: input.mood ?? null,
      skin: input.skin ?? null,
      digestion: input.digestion ?? null,
      pain: input.pain ?? null,
      stressManagement: input.stress_management ?? null,
    })
    .onConflictDoUpdate({
      target: [weeklyAssessments.userId, weeklyAssessments.weekOf],
      set: {
        hunger: input.hunger,
        energy: input.energy,
        cravings: input.cravings,
        sleep: input.sleep ?? null,
        mood: input.mood ?? null,
        skin: input.skin ?? null,
        digestion: input.digestion ?? null,
        pain: input.pain ?? null,
        stressManagement: input.stress_management ?? null,
        updatedAt: sql`now()`,
      },
    })
    .returning();

  return result;
}

/**
 * Retrieve weekly assessment history for a user.
 * Returns assessments ordered by week_of descending.
 */
export async function getWeeklyAssessmentHistory(
  userId: string,
  weeks: number = 12,
): Promise<
  (typeof weeklyAssessments.$inferSelect & { hecStatus: HecStatus })[]
> {
  const assessments = await db
    .select()
    .from(weeklyAssessments)
    .where(eq(weeklyAssessments.userId, userId))
    .orderBy(desc(weeklyAssessments.weekOf))
    .limit(weeks);

  return assessments.map((a) => ({
    ...a,
    hecStatus: a.totalHec !== null ? computeHecStatus(a.totalHec) : "out_of_check",
  }));
}
