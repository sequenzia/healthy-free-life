"use client";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { MealCompliance } from "@/lib/tracking/dashboard";

interface MealComplianceCalendarProps {
  data: MealCompliance;
}

function getComplianceColor(value: number | null): string {
  if (value === null) return "bg-muted";
  if (value >= 1) return "bg-green-500 dark:bg-green-600";
  if (value > 0) return "bg-yellow-500 dark:bg-yellow-600";
  return "bg-red-500 dark:bg-red-600";
}

function getComplianceLabel(value: number | null): string {
  if (value === null) return "No data";
  return `${Math.round(value * 100)}%`;
}

function getComplianceTextColor(value: number | null): string {
  if (value === null) return "text-muted-foreground";
  if (value >= 1) return "text-green-700 dark:text-green-400";
  if (value > 0) return "text-yellow-700 dark:text-yellow-400";
  return "text-red-700 dark:text-red-400";
}

function EmptyState() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Meal Compliance</CardTitle>
        <CardDescription>Weekly eating plan adherence</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex items-center justify-center py-12" role="status">
          <p className="text-sm text-muted-foreground">
            No meal data yet. Start logging meals to see your compliance.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

export function MealComplianceCalendar({ data }: MealComplianceCalendarProps) {
  if (data.this_week === null && data.last_week === null) {
    return <EmptyState />;
  }

  const weeks = [
    { label: "Last Week", value: data.last_week },
    { label: "This Week", value: data.this_week },
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle>Meal Compliance</CardTitle>
        <CardDescription>Weekly eating plan adherence</CardDescription>
      </CardHeader>
      <CardContent>
        <div
          className="grid grid-cols-2 gap-4"
          role="group"
          aria-label="Meal compliance summary"
        >
          {weeks.map(({ label, value }) => (
            <div
              key={label}
              className="flex flex-col items-center gap-2 rounded-lg border p-4"
            >
              <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                {label}
              </span>
              <div
                className={cn(
                  "flex h-16 w-16 items-center justify-center rounded-full",
                  getComplianceColor(value),
                )}
                role="meter"
                aria-valuenow={value !== null ? Math.round(value * 100) : 0}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label={`${label} compliance: ${getComplianceLabel(value)}`}
              >
                <span className="text-sm font-bold text-white">
                  {getComplianceLabel(value)}
                </span>
              </div>
              <span
                className={cn(
                  "text-sm font-semibold",
                  getComplianceTextColor(value),
                )}
              >
                {value === null
                  ? "Not tracked"
                  : value >= 1
                    ? "Fully compliant"
                    : value > 0
                      ? "Partial"
                      : "Not compliant"}
              </span>
            </div>
          ))}
        </div>
        <div className="mt-4 flex items-center justify-center gap-4 text-xs text-muted-foreground">
          <div className="flex items-center gap-1.5">
            <div className="h-3 w-3 rounded-full bg-green-500" />
            <span>100%</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="h-3 w-3 rounded-full bg-yellow-500" />
            <span>Partial</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="h-3 w-3 rounded-full bg-red-500" />
            <span>0%</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="h-3 w-3 rounded-full bg-muted" />
            <span>No data</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
