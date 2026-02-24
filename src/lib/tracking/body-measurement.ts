import { desc, eq, sql } from "drizzle-orm";

import { db } from "@/db";
import { bodyMeasurements } from "@/db/schema/body-measurement";

import { isValidMondayDate } from "./weekly-assessment";

/** Measurement fields that contribute to total_inches (excludes weight). */
const INCH_FIELDS = [
  "bust",
  "waist",
  "hips",
  "chest",
  "upperArmLeft",
  "upperArmRight",
  "thighLeft",
  "thighRight",
] as const;

/** All numeric measurement fields including weight. */
const ALL_MEASUREMENT_FIELDS = ["weight", ...INCH_FIELDS] as const;

export interface BodyMeasurementInput {
  week_of: string;
  weight?: number | null;
  bust?: number | null;
  waist?: number | null;
  hips?: number | null;
  chest?: number | null;
  upper_arm_left?: number | null;
  upper_arm_right?: number | null;
  thigh_left?: number | null;
  thigh_right?: number | null;
}

export interface MeasurementValidationError {
  field: string;
  message: string;
}

export interface MeasurementValidationWarning {
  field: string;
  message: string;
}

export interface MeasurementValidationResult {
  errors: MeasurementValidationError[];
  warnings: MeasurementValidationWarning[];
}

export interface ChangeFromPrevious {
  weight: number | null;
  total_inches: number | null;
  direction: "losing" | "gaining" | "maintaining" | null;
}

export interface BodyMeasurementResponse {
  id: string;
  week_of: string;
  weight: number | null;
  bust: number | null;
  waist: number | null;
  hips: number | null;
  chest: number | null;
  upper_arm_left: number | null;
  upper_arm_right: number | null;
  thigh_left: number | null;
  thigh_right: number | null;
  total_inches: number | null;
  change_from_previous: ChangeFromPrevious | null;
  created_at: string;
}

/** Map from snake_case input field names to camelCase DB column names. */
const INPUT_TO_DB: Record<string, string> = {
  weight: "weight",
  bust: "bust",
  waist: "waist",
  hips: "hips",
  chest: "chest",
  upper_arm_left: "upperArmLeft",
  upper_arm_right: "upperArmRight",
  thigh_left: "thighLeft",
  thigh_right: "thighRight",
};

/** All snake_case input field names. */
const INPUT_FIELDS = Object.keys(INPUT_TO_DB);

/** Convert a DB row's numeric string fields to numbers. */
function parseNumeric(value: string | null | undefined): number | null {
  if (value === null || value === undefined) return null;
  const n = parseFloat(value);
  return isNaN(n) ? null : n;
}

/** Validate the input body measurement data. Returns errors and warnings. */
export function validateMeasurementInput(
  input: Record<string, unknown>,
): MeasurementValidationResult {
  const errors: MeasurementValidationError[] = [];
  const warnings: MeasurementValidationWarning[] = [];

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
  }

  for (const field of INPUT_FIELDS) {
    const value = input[field];
    if (value === null || value === undefined) continue;

    if (typeof value !== "number" || isNaN(value)) {
      errors.push({
        field,
        message: `${field} must be a valid number`,
      });
      continue;
    }

    if (value === 0) {
      errors.push({
        field,
        message: "Please enter a valid measurement",
      });
      continue;
    }

    if (value < 0) {
      errors.push({
        field,
        message: `${field} must be a positive number`,
      });
      continue;
    }

    if (value > 500) {
      warnings.push({
        field,
        message: "This seems unusually high. Please verify your entry.",
      });
    }
  }

  return { errors, warnings };
}

/** Build Drizzle column data from validated input. */
function buildDbValues(
  input: BodyMeasurementInput,
): Record<string, unknown> {
  const values: Record<string, unknown> = {};

  for (const [snakeField, camelCol] of Object.entries(INPUT_TO_DB)) {
    const value = (input as unknown as Record<string, unknown>)[snakeField];
    if (value !== undefined) {
      values[camelCol] = value === null ? null : String(value);
    }
  }

  return values;
}

/** Compute the change from the previous entry relative to the current. */
function computeChange(
  current: Record<string, unknown>,
  previous: Record<string, unknown> | null,
): ChangeFromPrevious | null {
  if (!previous) return null;

  const currentWeight = parseNumeric(current.weight as string | null);
  const previousWeight = parseNumeric(previous.weight as string | null);
  const currentTotal = parseNumeric(current.totalInches as string | null);
  const previousTotal = parseNumeric(previous.totalInches as string | null);

  const weightChange =
    currentWeight !== null && previousWeight !== null
      ? Math.round((currentWeight - previousWeight) * 10) / 10
      : null;

  const inchesChange =
    currentTotal !== null && previousTotal !== null
      ? Math.round((currentTotal - previousTotal) * 10) / 10
      : null;

  let direction: ChangeFromPrevious["direction"] = null;
  if (weightChange !== null || inchesChange !== null) {
    const combined = (weightChange ?? 0) + (inchesChange ?? 0);
    if (combined < 0) direction = "losing";
    else if (combined > 0) direction = "gaining";
    else direction = "maintaining";
  }

  return { weight: weightChange, total_inches: inchesChange, direction };
}

/** Format a DB row into the API response shape. */
function formatRow(
  row: Record<string, unknown>,
  changeFromPrevious: ChangeFromPrevious | null,
): BodyMeasurementResponse {
  const r = row as Record<string, string | null | undefined | Date>;
  return {
    id: r.id as string,
    week_of: r.weekOf as string,
    weight: parseNumeric(r.weight as string | null),
    bust: parseNumeric(r.bust as string | null),
    waist: parseNumeric(r.waist as string | null),
    hips: parseNumeric(r.hips as string | null),
    chest: parseNumeric(r.chest as string | null),
    upper_arm_left: parseNumeric(r.upperArmLeft as string | null),
    upper_arm_right: parseNumeric(r.upperArmRight as string | null),
    thigh_left: parseNumeric(r.thighLeft as string | null),
    thigh_right: parseNumeric(r.thighRight as string | null),
    total_inches: parseNumeric(r.totalInches as string | null),
    change_from_previous: changeFromPrevious,
    created_at:
      r.createdAt instanceof Date
        ? r.createdAt.toISOString()
        : String(r.createdAt),
  };
}

export interface UpsertResult {
  measurement: BodyMeasurementResponse;
  warnings: MeasurementValidationWarning[];
}

/**
 * Create or update a body measurement entry (upsert on user_id + week_of).
 * Uses Drizzle's onConflictDoUpdate for atomic upsert.
 */
export async function upsertBodyMeasurement(
  userId: string,
  input: BodyMeasurementInput,
): Promise<UpsertResult> {
  const measurementValues = buildDbValues(input);

  const [row] = await db
    .insert(bodyMeasurements)
    .values({
      userId,
      weekOf: input.week_of,
      ...measurementValues,
    } as typeof bodyMeasurements.$inferInsert)
    .onConflictDoUpdate({
      target: [bodyMeasurements.userId, bodyMeasurements.weekOf],
      set: {
        ...measurementValues,
        updatedAt: sql`now()`,
      },
    })
    .returning();

  const result = row as Record<string, unknown>;

  // Find previous entry to compute change
  const entries = await db.query.bodyMeasurements.findMany({
    where: eq(bodyMeasurements.userId, userId),
    orderBy: desc(bodyMeasurements.weekOf),
    limit: 2,
  });

  const previous = (entries as Record<string, unknown>[]).find(
    (e) => e.weekOf !== input.week_of,
  );

  const change = computeChange(result, previous ?? null);
  const validation = validateMeasurementInput(input as unknown as Record<string, unknown>);

  return {
    measurement: formatRow(result, change),
    warnings: validation.warnings,
  };
}

export interface HistoryResult {
  measurements: BodyMeasurementResponse[];
}

/**
 * Retrieve measurement history for a user with computed week-over-week changes.
 * Returns entries in descending order by week.
 */
export async function getBodyMeasurementHistory(
  userId: string,
  weeks: number = 12,
): Promise<HistoryResult> {
  // Fetch one extra entry to compute change for the oldest visible entry
  const entries = await db.query.bodyMeasurements.findMany({
    where: eq(bodyMeasurements.userId, userId),
    orderBy: desc(bodyMeasurements.weekOf),
    limit: weeks + 1,
  });

  const measurements: BodyMeasurementResponse[] = [];
  const rows = entries as Record<string, unknown>[];

  for (let i = 0; i < Math.min(rows.length, weeks); i++) {
    const current = rows[i];
    const previous = i + 1 < rows.length ? rows[i + 1] : null;
    const change = computeChange(current, previous);
    measurements.push(formatRow(current, change));
  }

  return { measurements };
}
