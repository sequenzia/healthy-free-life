"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  formatWeekLabel,
  getCurrentWeekMonday,
  isFutureWeek,
  offsetWeek,
} from "./week-utils";

interface WeekSelectorProps {
  selectedWeek: string;
  onWeekChange: (weekOf: string) => void;
}

export function WeekSelector({
  selectedWeek,
  onWeekChange,
}: WeekSelectorProps) {
  const currentMonday = getCurrentWeekMonday();
  const isCurrentWeek = selectedWeek === currentMonday;
  const nextWeek = offsetWeek(selectedWeek, 1);
  const canGoForward = !isFutureWeek(nextWeek);

  return (
    <div className="flex items-center gap-2">
      <Button
        variant="outline"
        size="icon"
        onClick={() => onWeekChange(offsetWeek(selectedWeek, -1))}
        aria-label="Previous week"
      >
        <ChevronLeft className="size-4" />
      </Button>
      <div className="min-w-[180px] text-center">
        <span className="text-sm font-medium">
          {formatWeekLabel(selectedWeek)}
        </span>
        {isCurrentWeek && (
          <span className="ml-2 text-xs text-muted-foreground">(Current)</span>
        )}
      </div>
      <Button
        variant="outline"
        size="icon"
        onClick={() => onWeekChange(nextWeek)}
        disabled={!canGoForward}
        aria-label="Next week"
        title={!canGoForward ? "Cannot navigate to future weeks" : undefined}
      >
        <ChevronRight className="size-4" />
      </Button>
    </div>
  );
}
