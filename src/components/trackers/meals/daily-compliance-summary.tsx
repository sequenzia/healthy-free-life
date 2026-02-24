"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { EatingPlan } from "@/lib/tracking/compliance";

interface MealSummaryData {
  mealSlot: number;
  protein: boolean;
  greens: boolean;
  fats: boolean;
  starch: boolean;
  hecHunger: number | null;
  hecEnergy: number | null;
  hecCravings: number | null;
}

interface DailyComplianceSummaryProps {
  plan: EatingPlan;
  meals: MealSummaryData[];
  totalExpectedMeals: number;
}

const PLAN_LABELS: Record<EatingPlan, string> = {
  "3_2_1": "3:2:1 Standard",
  "4_2_2": "4:2:2 Exerciser",
  "3_3": "3:3 Maintenance",
};

export function DailyComplianceSummary({
  plan,
  meals,
  totalExpectedMeals,
}: DailyComplianceSummaryProps) {
  // Filter out snacks (slot 5)
  const regularMeals = meals.filter((m) => m.mealSlot !== 5);
  const mealsLogged = regularMeals.length;

  // Count meals with all required components (any checked)
  const mealsWithFood = regularMeals.filter(
    (m) => m.protein || m.greens || m.fats || m.starch,
  ).length;

  // Count meals with HEC logged
  const mealsWithHec = meals.filter(
    (m) => m.hecHunger != null && m.hecEnergy != null && m.hecCravings != null,
  ).length;

  // Average HEC score across meals that have HEC
  const hecMeals = meals.filter(
    (m) => m.hecHunger != null && m.hecEnergy != null && m.hecCravings != null,
  );
  const avgHec =
    hecMeals.length > 0
      ? Math.round(
          hecMeals.reduce(
            (sum, m) => sum + (m.hecHunger ?? 0) + (m.hecEnergy ?? 0) + (m.hecCravings ?? 0),
            0,
          ) / hecMeals.length,
        )
      : null;

  // Compliance percentage (simple: meals logged / expected)
  const percentage =
    totalExpectedMeals > 0
      ? Math.round((mealsWithFood / totalExpectedMeals) * 100)
      : 0;

  const colorClass =
    percentage === 100
      ? "text-green-700 dark:text-green-400"
      : percentage > 0
        ? "text-yellow-700 dark:text-yellow-400"
        : "text-muted-foreground";

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-base">Daily Summary</CardTitle>
          <Badge variant="outline" className="text-xs">
            {PLAN_LABELS[plan]}
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div className="text-center">
            <div className={`text-2xl font-bold ${colorClass}`}>
              {percentage}%
            </div>
            <div className="text-xs text-muted-foreground">Compliance</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold">
              {mealsWithFood}/{totalExpectedMeals}
            </div>
            <div className="text-xs text-muted-foreground">Meals Logged</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold">
              {mealsWithHec}/{mealsLogged || totalExpectedMeals}
            </div>
            <div className="text-xs text-muted-foreground">HEC Checks</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold">
              {avgHec != null ? `${avgHec}/30` : "--"}
            </div>
            <div className="text-xs text-muted-foreground">Avg HEC</div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
