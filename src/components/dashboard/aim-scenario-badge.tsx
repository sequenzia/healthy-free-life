"use client";

import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { CurrentScenario } from "@/lib/tracking/dashboard";

interface AimScenarioBadgeProps {
  scenario: CurrentScenario | null;
}

function getScenarioStyles(scenarioNumber: number): {
  badgeClass: string;
  indicatorClass: string;
  sentiment: string;
} {
  switch (scenarioNumber) {
    case 1:
      return {
        badgeClass:
          "bg-green-100 text-green-800 border-green-200 dark:bg-green-900/30 dark:text-green-400 dark:border-green-800",
        indicatorClass: "bg-green-500",
        sentiment: "Ideal",
      };
    case 2:
      return {
        badgeClass:
          "bg-yellow-100 text-yellow-800 border-yellow-200 dark:bg-yellow-900/30 dark:text-yellow-400 dark:border-yellow-800",
        indicatorClass: "bg-yellow-500",
        sentiment: "Adjust diet",
      };
    case 3:
      return {
        badgeClass:
          "bg-orange-100 text-orange-800 border-orange-200 dark:bg-orange-900/30 dark:text-orange-400 dark:border-orange-800",
        indicatorClass: "bg-orange-500",
        sentiment: "Adjust lifestyle",
      };
    case 4:
      return {
        badgeClass:
          "bg-red-100 text-red-800 border-red-200 dark:bg-red-900/30 dark:text-red-400 dark:border-red-800",
        indicatorClass: "bg-red-500",
        sentiment: "Needs attention",
      };
    default:
      return {
        badgeClass:
          "bg-muted text-muted-foreground border-border",
        indicatorClass: "bg-muted-foreground",
        sentiment: "Unknown",
      };
  }
}

function EmptyState() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>AIM Scenario</CardTitle>
        <CardDescription>Your current metabolic assessment</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex items-center justify-center py-6" role="status">
          <p className="text-sm text-muted-foreground">
            No scenario data yet. Complete assessments with body measurements to
            determine your AIM scenario.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

export function AimScenarioBadge({ scenario }: AimScenarioBadgeProps) {
  if (!scenario) {
    return <EmptyState />;
  }

  const { badgeClass, indicatorClass, sentiment } = getScenarioStyles(
    scenario.number,
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle>AIM Scenario</CardTitle>
        <CardDescription>Your current metabolic assessment</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col items-center gap-3">
          <div className="flex items-center gap-2">
            <div
              className={cn(
                "h-3 w-3 rounded-full animate-pulse",
                indicatorClass,
              )}
              aria-hidden="true"
            />
            <Badge
              variant="outline"
              className={cn("text-sm px-3 py-1", badgeClass)}
            >
              Scenario {scenario.number}
            </Badge>
          </div>
          <p className="text-center text-sm font-medium">{scenario.label}</p>
          <div className="flex items-center gap-4 text-xs text-muted-foreground">
            <span>{sentiment}</span>
            <span className="text-foreground font-medium">
              {scenario.weeks_in_scenario}{" "}
              {scenario.weeks_in_scenario === 1 ? "week" : "weeks"} in this
              scenario
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
