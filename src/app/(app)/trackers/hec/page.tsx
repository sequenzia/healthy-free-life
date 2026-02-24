"use client";

import { useEffect, useState, useCallback } from "react";
import { Loader2 } from "lucide-react";
import {
  HecEntryForm,
  HecHistory,
  HecTrendChart,
  WeekSelector,
} from "@/components/trackers/hec";
import type { HecHistoryEntry } from "@/components/trackers/hec";
import { getCurrentWeekMonday } from "@/components/trackers/hec/week-utils";

interface AssessmentResponse {
  weekOf: string;
  hunger: number | null;
  energy: number | null;
  cravings: number | null;
  totalHec: number | null;
}

export default function HecTrackerPage() {
  const [selectedWeek, setSelectedWeek] = useState(getCurrentWeekMonday);
  const [history, setHistory] = useState<HecHistoryEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchHistory = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/tracking/weekly-assessment?weeks=52");
      if (!res.ok) throw new Error("Failed to load history");

      const data = await res.json();
      const entries: HecHistoryEntry[] = (data.assessments ?? []).map(
        (a: AssessmentResponse) => ({
          weekOf: a.weekOf,
          hunger: a.hunger,
          energy: a.energy,
          cravings: a.cravings,
          totalHec: a.totalHec,
        }),
      );
      setHistory(entries);
    } catch {
      setError("Failed to load HEC history. Please refresh the page.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  const currentEntry = history.find((e) => e.weekOf === selectedWeek);

  function handleWeekChange(weekOf: string) {
    setSelectedWeek(weekOf);
  }

  function handleSaved() {
    fetchHistory();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">HEC Tracker</h1>
        <p className="mt-1 text-muted-foreground">
          Track your weekly Hunger, Energy, and Cravings scores to monitor your
          metabolic balance.
        </p>
      </div>

      <div className="flex items-center justify-center">
        <WeekSelector
          selectedWeek={selectedWeek}
          onWeekChange={handleWeekChange}
        />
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
          <HecEntryForm
            weekOf={selectedWeek}
            initialHunger={currentEntry?.hunger ?? undefined}
            initialEnergy={currentEntry?.energy ?? undefined}
            initialCravings={currentEntry?.cravings ?? undefined}
            onSaved={handleSaved}
          />

          <HecTrendChart entries={history} />

          <HecHistory
            entries={history}
            onSelectWeek={handleWeekChange}
            selectedWeek={selectedWeek}
          />
        </>
      )}
    </div>
  );
}
