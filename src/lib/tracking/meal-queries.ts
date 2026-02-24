import { and, between, eq, sql } from "drizzle-orm";

import { db } from "@/db";
import { mealEntries } from "@/db/schema";

export interface MealEntryInput {
  date: string;
  mealSlot: number;
  protein: boolean;
  greens: boolean;
  fats: boolean;
  starch: boolean;
  hecHunger?: number | null;
  hecEnergy?: number | null;
  hecCravings?: number | null;
  notes?: string | null;
}

export interface MealEntryRow {
  id: string;
  userId: string;
  date: string;
  mealSlot: number;
  protein: boolean;
  greens: boolean;
  fats: boolean;
  starch: boolean;
  hecHunger: number | null;
  hecEnergy: number | null;
  hecCravings: number | null;
  notes: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface DaySummary {
  date: string;
  totalMeals: number;
  compliantMeals: number;
  hasSnack: boolean;
}

export interface ValidationError {
  field: string;
  message: string;
}

/**
 * Validate a meal entry input. Returns an array of field errors (empty if valid).
 */
export function validateMealEntry(input: MealEntryInput): ValidationError[] {
  const errors: ValidationError[] = [];

  // Validate meal_slot range
  if (!Number.isInteger(input.mealSlot) || input.mealSlot < 1 || input.mealSlot > 5) {
    errors.push({ field: "meal_slot", message: "Must be an integer between 1 and 5" });
  }

  // Validate date format (YYYY-MM-DD)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.date)) {
    errors.push({ field: "date", message: "Must be in YYYY-MM-DD format" });
  } else {
    const parsed = new Date(input.date + "T00:00:00Z");
    if (isNaN(parsed.getTime())) {
      errors.push({ field: "date", message: "Invalid date" });
    } else {
      // Prevent future date entries
      const today = new Date();
      const todayStr = today.toISOString().split("T")[0];
      if (input.date > todayStr) {
        errors.push({ field: "date", message: "Future date entries are not allowed" });
      }
    }
  }

  // Validate HEC scores (1-10 each, optional)
  if (input.hecHunger != null) {
    if (!Number.isInteger(input.hecHunger) || input.hecHunger < 1 || input.hecHunger > 10) {
      errors.push({ field: "hec_hunger", message: "Must be an integer between 1 and 10" });
    }
  }
  if (input.hecEnergy != null) {
    if (!Number.isInteger(input.hecEnergy) || input.hecEnergy < 1 || input.hecEnergy > 10) {
      errors.push({ field: "hec_energy", message: "Must be an integer between 1 and 10" });
    }
  }
  if (input.hecCravings != null) {
    if (!Number.isInteger(input.hecCravings) || input.hecCravings < 1 || input.hecCravings > 10) {
      errors.push({ field: "hec_cravings", message: "Must be an integer between 1 and 10" });
    }
  }

  // Validate boolean fields
  if (typeof input.protein !== "boolean") {
    errors.push({ field: "protein", message: "Must be a boolean" });
  }
  if (typeof input.greens !== "boolean") {
    errors.push({ field: "greens", message: "Must be a boolean" });
  }
  if (typeof input.fats !== "boolean") {
    errors.push({ field: "fats", message: "Must be a boolean" });
  }
  if (typeof input.starch !== "boolean") {
    errors.push({ field: "starch", message: "Must be a boolean" });
  }

  return errors;
}

/**
 * Create or update a meal entry (upsert on user_id + date + meal_slot).
 */
export async function upsertMealEntry(
  userId: string,
  input: MealEntryInput,
): Promise<MealEntryRow> {
  const [result] = await db
    .insert(mealEntries)
    .values({
      userId,
      date: input.date,
      mealSlot: input.mealSlot,
      protein: input.protein,
      greens: input.greens,
      fats: input.fats,
      starch: input.starch,
      hecHunger: input.hecHunger ?? null,
      hecEnergy: input.hecEnergy ?? null,
      hecCravings: input.hecCravings ?? null,
      notes: input.notes ?? null,
    })
    .onConflictDoUpdate({
      target: [mealEntries.userId, mealEntries.date, mealEntries.mealSlot],
      set: {
        protein: input.protein,
        greens: input.greens,
        fats: input.fats,
        starch: input.starch,
        hecHunger: input.hecHunger ?? null,
        hecEnergy: input.hecEnergy ?? null,
        hecCravings: input.hecCravings ?? null,
        notes: input.notes ?? null,
        updatedAt: new Date(),
      },
    })
    .returning();

  return result as MealEntryRow;
}

/**
 * Get all meal entries for a specific date.
 */
export async function getMealsByDate(
  userId: string,
  date: string,
): Promise<MealEntryRow[]> {
  const results = await db
    .select()
    .from(mealEntries)
    .where(and(eq(mealEntries.userId, userId), eq(mealEntries.date, date)))
    .orderBy(mealEntries.mealSlot);

  return results as MealEntryRow[];
}

/**
 * Get all meal entries for a date range (inclusive).
 */
export async function getMealsByDateRange(
  userId: string,
  startDate: string,
  endDate: string,
): Promise<MealEntryRow[]> {
  const results = await db
    .select()
    .from(mealEntries)
    .where(
      and(
        eq(mealEntries.userId, userId),
        between(mealEntries.date, startDate, endDate),
      ),
    )
    .orderBy(mealEntries.date, mealEntries.mealSlot);

  return results as MealEntryRow[];
}

/**
 * Get monthly summary for calendar view.
 * Returns per-day summary with meal counts and compliance status.
 */
export async function getMonthlySummary(
  userId: string,
  year: number,
  month: number,
): Promise<DaySummary[]> {
  const startDate = `${year}-${String(month).padStart(2, "0")}-01`;
  const lastDay = new Date(year, month, 0).getDate();
  const endDate = `${year}-${String(month).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`;

  const results = await db
    .select({
      date: mealEntries.date,
      totalMeals: sql<number>`count(*)::int`,
      compliantMeals: sql<number>`count(*) filter (where ${mealEntries.protein} = true and ${mealEntries.greens} = true)::int`,
      hasSnack: sql<boolean>`bool_or(${mealEntries.mealSlot} = 5)`,
    })
    .from(mealEntries)
    .where(
      and(
        eq(mealEntries.userId, userId),
        between(mealEntries.date, startDate, endDate),
      ),
    )
    .groupBy(mealEntries.date)
    .orderBy(mealEntries.date);

  return results.map((r) => ({
    date: r.date,
    totalMeals: r.totalMeals,
    compliantMeals: r.compliantMeals,
    hasSnack: r.hasSnack ?? false,
  }));
}
