"use client";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export interface ScenarioBadgeProps {
  scenario: number;
  weeksInScenario?: number;
  className?: string;
}

const SCENARIO_COLORS: Record<number, string> = {
  1: "bg-green-100 text-green-800 border-green-200 dark:bg-green-900/30 dark:text-green-400 dark:border-green-800",
  2: "bg-yellow-100 text-yellow-800 border-yellow-200 dark:bg-yellow-900/30 dark:text-yellow-400 dark:border-yellow-800",
  3: "bg-orange-100 text-orange-800 border-orange-200 dark:bg-orange-900/30 dark:text-orange-400 dark:border-orange-800",
  4: "bg-red-100 text-red-800 border-red-200 dark:bg-red-900/30 dark:text-red-400 dark:border-red-800",
};

const SCENARIO_SHORT_LABELS: Record<number, string> = {
  1: "Scenario 1 - On Track",
  2: "Scenario 2 - Adjust Diet",
  3: "Scenario 3 - Stabilize",
  4: "Scenario 4 - Reset",
};

/**
 * Color-coded badge displaying the current AIM scenario (1-4).
 * Green for scenario 1, yellow for 2, orange for 3, red for 4.
 */
export function ScenarioBadge({
  scenario,
  weeksInScenario,
  className,
}: ScenarioBadgeProps) {
  const colorClass = SCENARIO_COLORS[scenario] ?? SCENARIO_COLORS[4];
  const label = SCENARIO_SHORT_LABELS[scenario] ?? `Scenario ${scenario}`;

  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <Badge
        variant="outline"
        className={cn(colorClass, "text-sm font-medium")}
        data-testid="scenario-badge"
      >
        {label}
      </Badge>
      {weeksInScenario !== undefined && weeksInScenario > 0 && (
        <span
          className="text-xs text-muted-foreground"
          data-testid="weeks-in-scenario"
        >
          {weeksInScenario} {weeksInScenario === 1 ? "week" : "weeks"}
        </span>
      )}
    </span>
  );
}
