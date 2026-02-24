"use client";

import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";

import { Button } from "@/components/ui/button";

/** Get the Monday of the current week in YYYY-MM-DD format (UTC). */
export function getCurrentMonday(): string {
  const now = new Date();
  const day = now.getUTCDay();
  const diff = day === 0 ? -6 : 1 - day;
  const monday = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + diff),
  );
  return formatDate(monday);
}

/** Get the Monday N weeks before the given Monday date string. */
export function getOffsetMonday(monday: string, offsetWeeks: number): string {
  const date = new Date(monday + "T00:00:00Z");
  date.setUTCDate(date.getUTCDate() + offsetWeeks * 7);
  return formatDate(date);
}

/** Format a Date as YYYY-MM-DD. */
function formatDate(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** Format a Monday date string into a readable label. */
export function formatWeekLabel(monday: string): string {
  const date = new Date(monday + "T00:00:00Z");
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

interface WeekSelectorProps {
  selectedWeek: string;
  onWeekChange: (week: string) => void;
}

export function WeekSelector({
  selectedWeek,
  onWeekChange,
}: WeekSelectorProps) {
  const currentMonday = getCurrentMonday();
  const isCurrentWeek = selectedWeek === currentMonday;

  return (
    <div className="flex items-center gap-2">
      <Button
        variant="outline"
        size="icon-sm"
        onClick={() => onWeekChange(getOffsetMonday(selectedWeek, -1))}
        aria-label="Previous week"
      >
        <ChevronLeftIcon className="size-4" />
      </Button>
      <span className="min-w-[140px] text-center text-sm font-medium">
        Week of {formatWeekLabel(selectedWeek)}
      </span>
      <Button
        variant="outline"
        size="icon-sm"
        onClick={() => onWeekChange(getOffsetMonday(selectedWeek, 1))}
        disabled={isCurrentWeek}
        aria-label="Next week"
      >
        <ChevronRightIcon className="size-4" />
      </Button>
    </div>
  );
}
