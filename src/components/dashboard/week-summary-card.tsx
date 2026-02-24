"use client";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type {
  LatestAssessment,
  MealCompliance,
  CurrentScenario,
  HecTrendPoint,
  MeasurementTrendPoint,
} from "@/lib/tracking/dashboard";

interface WeekSummaryCardProps {
  latestAssessment: LatestAssessment | null;
  mealCompliance: MealCompliance;
  currentScenario: CurrentScenario | null;
  hecTrend: HecTrendPoint[];
  measurementTrend: MeasurementTrendPoint[];
}

interface MetricItem {
  label: string;
  current: string;
  previous: string;
  changeDirection: "up" | "down" | "flat" | "na";
  changeIsPositive: boolean;
}

function getChangeArrow(direction: "up" | "down" | "flat" | "na"): string {
  switch (direction) {
    case "up":
      return "^";
    case "down":
      return "v";
    case "flat":
      return "=";
    case "na":
      return "--";
  }
}

function computeHecChange(hecTrend: HecTrendPoint[]): MetricItem {
  const recent = hecTrend.length >= 1 ? hecTrend[hecTrend.length - 1] : null;
  const previous = hecTrend.length >= 2 ? hecTrend[hecTrend.length - 2] : null;

  const currentVal = recent?.total_hec;
  const previousVal = previous?.total_hec;

  if (currentVal === null || currentVal === undefined) {
    return {
      label: "HEC Score",
      current: "--",
      previous: previousVal !== null && previousVal !== undefined ? String(previousVal) : "--",
      changeDirection: "na",
      changeIsPositive: false,
    };
  }

  let direction: "up" | "down" | "flat" | "na" = "na";
  let isPositive = false;

  if (previousVal !== null && previousVal !== undefined) {
    if (currentVal > previousVal) {
      direction = "up";
      isPositive = true; // Higher HEC is better
    } else if (currentVal < previousVal) {
      direction = "down";
      isPositive = false;
    } else {
      direction = "flat";
      isPositive = true;
    }
  }

  return {
    label: "HEC Score",
    current: String(currentVal),
    previous: previousVal !== null && previousVal !== undefined ? String(previousVal) : "--",
    changeDirection: direction,
    changeIsPositive: isPositive,
  };
}

function computeWeightChange(measurementTrend: MeasurementTrendPoint[]): MetricItem {
  const recent = measurementTrend.length >= 1 ? measurementTrend[measurementTrend.length - 1] : null;
  const previous = measurementTrend.length >= 2 ? measurementTrend[measurementTrend.length - 2] : null;

  const currentVal = recent?.weight;
  const previousVal = previous?.weight;

  if (currentVal === null || currentVal === undefined) {
    return {
      label: "Weight",
      current: "--",
      previous: previousVal !== null && previousVal !== undefined ? `${previousVal} lbs` : "--",
      changeDirection: "na",
      changeIsPositive: false,
    };
  }

  let direction: "up" | "down" | "flat" | "na" = "na";
  let isPositive = false;

  if (previousVal !== null && previousVal !== undefined) {
    if (currentVal < previousVal) {
      direction = "down";
      isPositive = true; // Lower weight is goal
    } else if (currentVal > previousVal) {
      direction = "up";
      isPositive = false;
    } else {
      direction = "flat";
      isPositive = true;
    }
  }

  return {
    label: "Weight",
    current: `${currentVal} lbs`,
    previous: previousVal !== null && previousVal !== undefined ? `${previousVal} lbs` : "--",
    changeDirection: direction,
    changeIsPositive: isPositive,
  };
}

function computeComplianceChange(mealCompliance: MealCompliance): MetricItem {
  const currentVal = mealCompliance.this_week;
  const previousVal = mealCompliance.last_week;

  if (currentVal === null) {
    return {
      label: "Meal Compliance",
      current: "--",
      previous: previousVal !== null ? `${Math.round(previousVal * 100)}%` : "--",
      changeDirection: "na",
      changeIsPositive: false,
    };
  }

  let direction: "up" | "down" | "flat" | "na" = "na";
  let isPositive = false;

  if (previousVal !== null) {
    if (currentVal > previousVal) {
      direction = "up";
      isPositive = true;
    } else if (currentVal < previousVal) {
      direction = "down";
      isPositive = false;
    } else {
      direction = "flat";
      isPositive = true;
    }
  }

  return {
    label: "Meal Compliance",
    current: `${Math.round(currentVal * 100)}%`,
    previous: previousVal !== null ? `${Math.round(previousVal * 100)}%` : "--",
    changeDirection: direction,
    changeIsPositive: isPositive,
  };
}

function EmptyState() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Week-over-Week Summary</CardTitle>
        <CardDescription>Key metrics compared to last week</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex items-center justify-center py-6" role="status">
          <p className="text-sm text-muted-foreground">
            No data yet. Start tracking to see your weekly summary.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

export function WeekSummaryCard({
  latestAssessment,
  mealCompliance,
  currentScenario,
  hecTrend,
  measurementTrend,
}: WeekSummaryCardProps) {
  // If there's no assessment and no meal data, show empty state
  if (!latestAssessment && mealCompliance.this_week === null && mealCompliance.last_week === null) {
    return <EmptyState />;
  }

  const metrics: MetricItem[] = [
    computeHecChange(hecTrend),
    computeWeightChange(measurementTrend),
    computeComplianceChange(mealCompliance),
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle>Week-over-Week Summary</CardTitle>
        <CardDescription>Key metrics compared to last week</CardDescription>
      </CardHeader>
      <CardContent>
        <div
          className="grid gap-4"
          role="table"
          aria-label="Weekly metrics comparison"
        >
          <div className="grid grid-cols-4 gap-2 text-xs font-medium text-muted-foreground uppercase tracking-wider" role="row">
            <span role="columnheader">Metric</span>
            <span role="columnheader" className="text-right">This Week</span>
            <span role="columnheader" className="text-right">Last Week</span>
            <span role="columnheader" className="text-center">Change</span>
          </div>
          {metrics.map((metric) => (
            <div
              key={metric.label}
              className="grid grid-cols-4 gap-2 items-center border-t pt-3"
              role="row"
            >
              <span className="text-sm font-medium" role="cell">
                {metric.label}
              </span>
              <span className="text-sm text-right font-semibold" role="cell">
                {metric.current}
              </span>
              <span className="text-sm text-right text-muted-foreground" role="cell">
                {metric.previous}
              </span>
              <span
                className={cn(
                  "text-sm text-center font-medium",
                  metric.changeDirection === "na"
                    ? "text-muted-foreground"
                    : metric.changeIsPositive
                      ? "text-green-600 dark:text-green-400"
                      : "text-red-600 dark:text-red-400",
                )}
                role="cell"
                aria-label={`Change: ${metric.changeDirection}`}
              >
                {getChangeArrow(metric.changeDirection)}
              </span>
            </div>
          ))}
          {currentScenario && (
            <div className="border-t pt-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">AIM Scenario</span>
                <span className="text-sm font-semibold">
                  Scenario {currentScenario.number}
                </span>
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                {currentScenario.label} ({currentScenario.weeks_in_scenario}{" "}
                {currentScenario.weeks_in_scenario === 1 ? "week" : "weeks"})
              </p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
