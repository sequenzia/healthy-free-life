"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";

interface DaySelectorProps {
  selectedDate: string;
  onDateChange: (date: string) => void;
}

function formatDateLabel(dateStr: string): string {
  const date = new Date(dateStr + "T00:00:00");
  return date.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

function offsetDate(dateStr: string, days: number): string {
  const date = new Date(dateStr + "T00:00:00");
  date.setDate(date.getDate() + days);
  return date.toISOString().split("T")[0];
}

function getToday(): string {
  return new Date().toISOString().split("T")[0];
}

export function DaySelector({ selectedDate, onDateChange }: DaySelectorProps) {
  const today = getToday();
  const isToday = selectedDate === today;
  const isFuture = selectedDate >= today;

  return (
    <div className="flex items-center gap-2">
      <Button
        variant="outline"
        size="icon"
        onClick={() => onDateChange(offsetDate(selectedDate, -1))}
        aria-label="Previous day"
      >
        <ChevronLeft className="size-4" />
      </Button>
      <div className="min-w-[220px] text-center">
        <span className="text-sm font-medium">
          {formatDateLabel(selectedDate)}
        </span>
        {isToday && (
          <span className="ml-2 text-xs text-muted-foreground">(Today)</span>
        )}
      </div>
      <Button
        variant="outline"
        size="icon"
        onClick={() => onDateChange(offsetDate(selectedDate, 1))}
        disabled={isFuture}
        aria-label="Next day"
        title={isFuture ? "Cannot navigate to future dates" : undefined}
      >
        <ChevronRight className="size-4" />
      </Button>
    </div>
  );
}

export { getToday, offsetDate, formatDateLabel };
