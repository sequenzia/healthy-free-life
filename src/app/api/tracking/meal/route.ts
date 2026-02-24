import { NextRequest, NextResponse } from "next/server";

import { auth } from "@/auth";
import {
  validateMealEntry,
  upsertMealEntry,
  getMealsByDate,
  getMealsByDateRange,
} from "@/lib/tracking/meal-queries";
import type { MealEntryInput } from "@/lib/tracking/meal-queries";

export async function POST(request: NextRequest): Promise<NextResponse> {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const input: MealEntryInput = {
    date: body.date as string,
    mealSlot: body.meal_slot as number,
    protein: body.protein as boolean,
    greens: body.greens as boolean,
    fats: body.fats as boolean,
    starch: body.starch as boolean,
    hecHunger: body.hec_hunger as number | undefined,
    hecEnergy: body.hec_energy as number | undefined,
    hecCravings: body.hec_cravings as number | undefined,
    notes: body.notes as string | undefined,
  };

  const errors = validateMealEntry(input);
  if (errors.length > 0) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: "Invalid meal entry",
          details: errors,
        },
      },
      { status: 400 },
    );
  }

  try {
    const entry = await upsertMealEntry(session.user.id, input);

    const hecTotal =
      entry.hecHunger != null && entry.hecEnergy != null && entry.hecCravings != null
        ? entry.hecHunger + entry.hecEnergy + entry.hecCravings
        : null;

    return NextResponse.json({
      id: entry.id,
      date: entry.date,
      meal_slot: entry.mealSlot,
      protein: entry.protein,
      greens: entry.greens,
      fats: entry.fats,
      starch: entry.starch,
      hec_hunger: entry.hecHunger,
      hec_energy: entry.hecEnergy,
      hec_cravings: entry.hecCravings,
      hec_total: hecTotal,
      notes: entry.notes,
      created_at: entry.createdAt.toISOString(),
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to save meal entry" },
      { status: 500 },
    );
  }
}

export async function GET(request: NextRequest): Promise<NextResponse> {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const date = searchParams.get("date");
  const startDate = searchParams.get("start_date");
  const endDate = searchParams.get("end_date");

  const dateRegex = /^\d{4}-\d{2}-\d{2}$/;

  try {
    // Single date query
    if (date) {
      if (!dateRegex.test(date)) {
        return NextResponse.json(
          { error: "Invalid date format. Use YYYY-MM-DD" },
          { status: 400 },
        );
      }

      const meals = await getMealsByDate(session.user.id, date);
      return NextResponse.json({
        date,
        meals: meals.map(formatMealEntry),
      });
    }

    // Date range query
    if (startDate && endDate) {
      if (!dateRegex.test(startDate) || !dateRegex.test(endDate)) {
        return NextResponse.json(
          { error: "Invalid date format. Use YYYY-MM-DD for start_date and end_date" },
          { status: 400 },
        );
      }

      if (startDate > endDate) {
        return NextResponse.json(
          { error: "start_date must be before or equal to end_date" },
          { status: 400 },
        );
      }

      const meals = await getMealsByDateRange(session.user.id, startDate, endDate);
      return NextResponse.json({
        start_date: startDate,
        end_date: endDate,
        meals: meals.map(formatMealEntry),
      });
    }

    // No parameters - return today's meals
    const today = new Date().toISOString().split("T")[0];
    const meals = await getMealsByDate(session.user.id, today);
    return NextResponse.json({
      date: today,
      meals: meals.map(formatMealEntry),
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to retrieve meal entries" },
      { status: 500 },
    );
  }
}

function formatMealEntry(entry: {
  id: string;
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
}) {
  const hecTotal =
    entry.hecHunger != null && entry.hecEnergy != null && entry.hecCravings != null
      ? entry.hecHunger + entry.hecEnergy + entry.hecCravings
      : null;

  return {
    id: entry.id,
    date: entry.date,
    meal_slot: entry.mealSlot,
    protein: entry.protein,
    greens: entry.greens,
    fats: entry.fats,
    starch: entry.starch,
    hec_hunger: entry.hecHunger,
    hec_energy: entry.hecEnergy,
    hec_cravings: entry.hecCravings,
    hec_total: hecTotal,
    notes: entry.notes,
    created_at: entry.createdAt.toISOString(),
  };
}
