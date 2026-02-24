"use client";

import { useState, useEffect, useCallback } from "react";
import { Loader2, List, LayoutGrid } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DaySelector, getToday } from "./day-selector";
import { MealSlotCard } from "./meal-slot-card";
import { DailyComplianceSummary } from "./daily-compliance-summary";
import {
  type EatingPlan,
  getPlanRules,
  type MealPattern,
} from "@/lib/tracking/compliance";

interface MealEntry {
  id: string;
  date: string;
  meal_slot: number;
  protein: boolean;
  greens: boolean;
  fats: boolean;
  starch: boolean;
  hec_hunger: number | null;
  hec_energy: number | null;
  hec_cravings: number | null;
  notes: string | null;
}

interface MealTrackerViewProps {
  eatingPlan: EatingPlan;
}

/** Get slot labels for a given plan */
function getSlotLabels(plan: EatingPlan): { slot: number; label: string; pattern: MealPattern }[] {
  const rules = getPlanRules(plan);
  const slots: { slot: number; label: string; pattern: MealPattern }[] = [];

  for (let i = 0; i < rules.mealPatterns.length; i++) {
    slots.push({
      slot: i + 1,
      label: `Meal ${i + 1}`,
      pattern: rules.mealPatterns[i],
    });
  }

  return slots;
}

export function MealTrackerView({ eatingPlan }: MealTrackerViewProps) {
  const [selectedDate, setSelectedDate] = useState(getToday);
  const [meals, setMeals] = useState<MealEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isDetailed, setIsDetailed] = useState(false);

  const rules = getPlanRules(eatingPlan);
  const slotConfigs = getSlotLabels(eatingPlan);

  const fetchMeals = useCallback(async (date: string) => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/tracking/meal?date=${date}`);
      if (!res.ok) throw new Error("Failed to load meals");

      const data = await res.json();
      setMeals(data.meals ?? []);
    } catch {
      setError("Failed to load meal data. Please refresh the page.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMeals(selectedDate);
  }, [selectedDate, fetchMeals]);

  function handleDateChange(date: string) {
    setSelectedDate(date);
  }

  function handleSaved() {
    fetchMeals(selectedDate);
  }

  function getMealData(slot: number) {
    const entry = meals.find((m) => m.meal_slot === slot);
    if (!entry) return undefined;
    return {
      protein: entry.protein,
      greens: entry.greens,
      fats: entry.fats,
      starch: entry.starch,
      hecHunger: entry.hec_hunger,
      hecEnergy: entry.hec_energy,
      hecCravings: entry.hec_cravings,
      notes: entry.notes,
    };
  }

  // Build summary data from fetched meals
  const summaryMeals = meals.map((m) => ({
    mealSlot: m.meal_slot,
    protein: m.protein,
    greens: m.greens,
    fats: m.fats,
    starch: m.starch,
    hecHunger: m.hec_hunger,
    hecEnergy: m.hec_energy,
    hecCravings: m.hec_cravings,
  }));

  return (
    <div className="space-y-6">
      {/* Day navigation */}
      <div className="flex items-center justify-center">
        <DaySelector
          selectedDate={selectedDate}
          onDateChange={handleDateChange}
        />
      </div>

      {/* Quick/Detailed mode toggle */}
      <div className="flex items-center justify-end">
        <Button
          variant="outline"
          size="sm"
          onClick={() => setIsDetailed(!isDetailed)}
          aria-label={isDetailed ? "Switch to quick mode" : "Switch to detailed mode"}
        >
          {isDetailed ? (
            <>
              <LayoutGrid className="mr-2 size-4" />
              Quick Mode
            </>
          ) : (
            <>
              <List className="mr-2 size-4" />
              Detailed Mode
            </>
          )}
        </Button>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="size-6 animate-spin text-muted-foreground" />
        </div>
      ) : error ? (
        <div
          className="rounded-md border border-destructive/50 bg-destructive/10 px-4 py-3 text-sm text-destructive"
          role="alert"
        >
          {error}
        </div>
      ) : (
        <>
          {/* Daily compliance summary */}
          <DailyComplianceSummary
            plan={eatingPlan}
            meals={summaryMeals}
            totalExpectedMeals={rules.expectedMealCount}
          />

          {/* Meal slot cards */}
          <div className="space-y-4">
            {slotConfigs.map((config) => (
              <MealSlotCard
                key={`${selectedDate}-${config.slot}`}
                date={selectedDate}
                mealSlot={config.slot}
                label={config.label}
                pattern={config.pattern}
                initialData={getMealData(config.slot)}
                isDetailed={isDetailed}
                onSaved={handleSaved}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
