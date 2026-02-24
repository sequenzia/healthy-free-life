"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { CalendarColor } from "@/lib/tracking/compliance";

interface DaySummaryResponse {
  date: string;
  totalMeals: number;
  compliantMeals: number;
  hasSnack: boolean;
}

interface MonthlyResponse {
  year: number;
  month: number;
  days: DaySummaryResponse[];
}

interface ComplianceCalendarProps {
  /** Expected meal count for the user's plan (used to determine 100% compliance) */
  expectedMealCount: number;
  /** Callback when a day is clicked; receives the date string (YYYY-MM-DD) */
  onDayClick?: (date: string) => void;
  /** Override today's date (YYYY-MM-DD) for testing */
  today?: string;
  /** Override initial year for testing */
  initialYear?: number;
  /** Override initial month (1-12) for testing */
  initialMonth?: number;
}

interface DayCellData {
  date: string;
  day: number;
  color: CalendarColor;
  isToday: boolean;
  isFuture: boolean;
  percentage: number | null;
}

const WEEKDAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

function getToday(): string {
  return new Date().toISOString().split("T")[0];
}

function formatMonthYear(year: number, month: number): string {
  return `${MONTH_NAMES[month - 1]} ${year}`;
}

/** Get the number of days in a month (1-indexed month) */
function getDaysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
}

/** Get the day of week (0=Sun) for the first day of a month */
function getFirstDayOfWeek(year: number, month: number): number {
  return new Date(year, month - 1, 1).getDay();
}

/** Format a date as YYYY-MM-DD */
function formatDate(year: number, month: number, day: number): string {
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

/** Determine the calendar color for a day based on compliance data */
function getDayColor(
  dateStr: string,
  todayStr: string,
  summary: DaySummaryResponse | undefined,
  expectedMealCount: number,
): { color: CalendarColor; percentage: number | null } {
  if (dateStr > todayStr) {
    return { color: "gray", percentage: null };
  }

  if (!summary || summary.totalMeals === 0) {
    return { color: "red", percentage: null };
  }

  const percentage = expectedMealCount > 0
    ? Math.round((summary.compliantMeals / expectedMealCount) * 100)
    : 0;

  if (percentage >= 100) {
    return { color: "green", percentage: 100 };
  }
  if (percentage > 0) {
    return { color: "yellow", percentage };
  }
  return { color: "red", percentage: 0 };
}

const COLOR_CLASSES: Record<CalendarColor, string> = {
  green: "bg-green-500 text-white hover:bg-green-600 dark:bg-green-600 dark:hover:bg-green-700",
  yellow: "bg-yellow-500 text-white hover:bg-yellow-600 dark:bg-yellow-600 dark:hover:bg-yellow-700",
  red: "bg-red-500 text-white hover:bg-red-600 dark:bg-red-600 dark:hover:bg-red-700",
  gray: "bg-muted text-muted-foreground",
};

export function ComplianceCalendar({
  expectedMealCount,
  onDayClick,
  today: todayOverride,
  initialYear,
  initialMonth,
}: ComplianceCalendarProps) {
  const today = todayOverride ?? getToday();
  const [year, setYear] = useState(() => {
    if (initialYear) return initialYear;
    return parseInt(today.split("-")[0], 10);
  });
  const [month, setMonth] = useState(() => {
    if (initialMonth) return initialMonth;
    return parseInt(today.split("-")[1], 10);
  });
  const [data, setData] = useState<MonthlyResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchSummary = useCallback(async (y: number, m: number) => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/tracking/meal/summary?year=${y}&month=${m}`);
      if (!res.ok) throw new Error("Failed to load compliance data");
      const json: MonthlyResponse = await res.json();
      setData(json);
    } catch {
      setError("Failed to load compliance calendar. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSummary(year, month);
  }, [year, month, fetchSummary]);

  function goToPreviousMonth() {
    if (month === 1) {
      setYear((y) => y - 1);
      setMonth(12);
    } else {
      setMonth((m) => m - 1);
    }
  }

  const todayYear = parseInt(today.split("-")[0], 10);
  const todayMonth = parseInt(today.split("-")[1], 10);

  function goToNextMonth() {
    // Prevent navigating beyond current month
    if (year > todayYear || (year === todayYear && month >= todayMonth)) {
      return;
    }

    if (month === 12) {
      setYear((y) => y + 1);
      setMonth(1);
    } else {
      setMonth((m) => m + 1);
    }
  }

  const isCurrentMonth = year === todayYear && month === todayMonth;

  // Build the day summary lookup
  const summaryByDate = useMemo(() => {
    const map = new Map<string, DaySummaryResponse>();
    if (data?.days) {
      for (const day of data.days) {
        map.set(day.date, day);
      }
    }
    return map;
  }, [data]);

  // Build the calendar grid cells
  const calendarCells = useMemo((): (DayCellData | null)[] => {
    const daysInMonth = getDaysInMonth(year, month);
    const firstDow = getFirstDayOfWeek(year, month);
    const cells: (DayCellData | null)[] = [];

    // Leading empty cells for days before the 1st
    for (let i = 0; i < firstDow; i++) {
      cells.push(null);
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const dateStr = formatDate(year, month, day);
      const isToday = dateStr === today;
      const isFuture = dateStr > today;
      const summary = summaryByDate.get(dateStr);
      const { color, percentage } = getDayColor(dateStr, today, summary, expectedMealCount);

      cells.push({
        date: dateStr,
        day,
        color,
        isToday,
        isFuture,
        percentage,
      });
    }

    return cells;
  }, [year, month, today, summaryByDate, expectedMealCount]);

  // Compute monthly stats
  const stats = useMemo(() => {
    const pastDays = calendarCells.filter(
      (c): c is DayCellData => c !== null && !c.isFuture,
    );
    const totalDays = pastDays.length;
    const fullyCompliant = pastDays.filter((d) => d.color === "green").length;
    const partial = pastDays.filter((d) => d.color === "yellow").length;
    const notLogged = pastDays.filter((d) => d.color === "red").length;

    const averageCompliance = totalDays > 0
      ? Math.round(
          pastDays.reduce((sum, d) => sum + (d.percentage ?? 0), 0) / totalDays,
        )
      : 0;

    return {
      totalDays,
      fullyCompliant,
      partial,
      notLogged,
      averageCompliance,
    };
  }, [calendarCells]);

  function handleDayClick(cell: DayCellData) {
    if (cell.isFuture) return;
    onDayClick?.(cell.date);
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Monthly Compliance</CardTitle>
            <CardDescription>Track your daily meal plan adherence</CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="icon"
              onClick={goToPreviousMonth}
              aria-label="Previous month"
            >
              <ChevronLeft className="size-4" />
            </Button>
            <span className="min-w-[140px] text-center text-sm font-medium">
              {formatMonthYear(year, month)}
            </span>
            <Button
              variant="outline"
              size="icon"
              onClick={goToNextMonth}
              disabled={isCurrentMonth}
              aria-label="Next month"
              title={isCurrentMonth ? "Cannot navigate to future months" : undefined}
            >
              <ChevronRight className="size-4" />
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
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
            {/* Calendar grid */}
            <div
              className="grid grid-cols-7 gap-1"
              role="grid"
              aria-label="Monthly compliance calendar"
            >
              {/* Weekday headers */}
              {WEEKDAY_LABELS.map((label) => (
                <div
                  key={label}
                  className="py-1 text-center text-xs font-medium text-muted-foreground"
                  role="columnheader"
                >
                  {label}
                </div>
              ))}

              {/* Day cells */}
              {calendarCells.map((cell, index) =>
                cell === null ? (
                  <div key={`empty-${index}`} className="aspect-square" />
                ) : (
                  <button
                    key={cell.date}
                    type="button"
                    className={cn(
                      "relative flex aspect-square items-center justify-center rounded-md text-sm font-medium transition-colors",
                      COLOR_CLASSES[cell.color],
                      cell.isToday && "ring-2 ring-primary ring-offset-2 ring-offset-background",
                      !cell.isFuture && onDayClick && "cursor-pointer",
                      cell.isFuture && "cursor-default opacity-50",
                    )}
                    onClick={() => handleDayClick(cell)}
                    disabled={cell.isFuture}
                    aria-label={`${cell.date}: ${cell.isFuture ? "Future" : cell.percentage !== null ? `${cell.percentage}% compliance` : "Not logged"}`}
                    title={cell.isFuture ? "Future date" : cell.percentage !== null ? `${cell.percentage}% compliance` : "Not logged"}
                    role="gridcell"
                  >
                    {cell.day}
                  </button>
                ),
              )}
            </div>

            {/* Legend */}
            <div className="mt-4 flex flex-wrap items-center justify-center gap-3 text-xs text-muted-foreground sm:gap-4">
              <div className="flex items-center gap-1.5">
                <div className="size-3 rounded-full bg-green-500" />
                <span>100%</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="size-3 rounded-full bg-yellow-500" />
                <span>Partial</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="size-3 rounded-full bg-red-500" />
                <span>Not logged</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="size-3 rounded-full bg-muted border" />
                <span>Future</span>
              </div>
            </div>

            {/* Monthly stats */}
            <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-green-700 dark:text-green-400">
                  {stats.averageCompliance}%
                </div>
                <div className="text-xs text-muted-foreground">Avg Compliance</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-green-700 dark:text-green-400">
                  {stats.fullyCompliant}
                </div>
                <div className="text-xs text-muted-foreground">Fully Compliant</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-yellow-700 dark:text-yellow-400">
                  {stats.partial}
                </div>
                <div className="text-xs text-muted-foreground">Partial Days</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-red-700 dark:text-red-400">
                  {stats.notLogged}
                </div>
                <div className="text-xs text-muted-foreground">Not Logged</div>
              </div>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
