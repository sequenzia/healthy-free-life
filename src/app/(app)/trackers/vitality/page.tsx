"use client";

import { useEffect, useState, useCallback } from "react";
import { Loader2 } from "lucide-react";
import {
  VitalityEntryForm,
  VitalityRadarChart,
  VitalityTrendChart,
  VitalityHistory,
} from "@/components/trackers/vitality";
import type {
  VitalityScores,
  VitalityHistoryEntry,
} from "@/components/trackers/vitality";
import { WeekSelector } from "@/components/trackers/hec";
import { getCurrentWeekMonday } from "@/components/trackers/hec/week-utils";

interface AssessmentResponse {
  weekOf: string;
  hunger: number | null;
  energy: number | null;
  cravings: number | null;
  sleep: number | null;
  mood: number | null;
  skin: number | null;
  digestion: number | null;
  pain: number | null;
  stressManagement: number | null;
  totalVitality: number | null;
  totalHec: number | null;
}

export default function VitalityPage() {
  const [selectedWeek, setSelectedWeek] = useState(getCurrentWeekMonday);
  const [history, setHistory] = useState<VitalityHistoryEntry[]>([]);
  const [hecWeeks, setHecWeeks] = useState<Set<string>>(new Set());
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchHistory = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/tracking/weekly-assessment?weeks=52");
      if (!res.ok) throw new Error("Failed to load history");

      const data = await res.json();
      const assessments: AssessmentResponse[] = data.assessments ?? [];

      const entries: VitalityHistoryEntry[] = assessments.map((a) => ({
        weekOf: a.weekOf,
        sleep: a.sleep,
        mood: a.mood,
        skin: a.skin,
        digestion: a.digestion,
        pain: a.pain,
        stressManagement: a.stressManagement,
        totalVitality: a.totalVitality,
      }));

      const weeksWithHec = new Set<string>(
        assessments
          .filter(
            (a) =>
              a.hunger !== null && a.energy !== null && a.cravings !== null,
          )
          .map((a) => a.weekOf),
      );

      setHistory(entries);
      setHecWeeks(weeksWithHec);
    } catch {
      setError("Failed to load vitality history. Please refresh the page.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  const currentEntry = history.find((e) => e.weekOf === selectedWeek);
  const hasVitalityData =
    currentEntry !== undefined &&
    [
      currentEntry.sleep,
      currentEntry.mood,
      currentEntry.skin,
      currentEntry.digestion,
      currentEntry.pain,
      currentEntry.stressManagement,
    ].some((v) => v !== null);

  const initialScores: VitalityScores | undefined = hasVitalityData
    ? {
        sleep: currentEntry!.sleep,
        mood: currentEntry!.mood,
        skin: currentEntry!.skin,
        digestion: currentEntry!.digestion,
        pain: currentEntry!.pain,
        stressManagement: currentEntry!.stressManagement,
      }
    : undefined;

  // Filter history to only entries with at least one vitality score set
  const vitalityHistory = history.filter((e) =>
    [e.sleep, e.mood, e.skin, e.digestion, e.pain, e.stressManagement].some(
      (v) => v !== null,
    ),
  );

  function handleWeekChange(weekOf: string) {
    setSelectedWeek(weekOf);
  }

  function handleSaved() {
    fetchHistory();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Vitality Tracker</h1>
        <p className="mt-1 text-muted-foreground">
          Rate your wellness across 6 categories to monitor your overall vitality
          and track improvements over time.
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
          <VitalityEntryForm
            weekOf={selectedWeek}
            initialScores={initialScores}
            hasHecData={hecWeeks.has(selectedWeek)}
            onSaved={handleSaved}
          />

          <div className="grid gap-6 lg:grid-cols-2">
            <VitalityRadarChart
              entry={hasVitalityData ? currentEntry : undefined}
            />
            <VitalityTrendChart entries={vitalityHistory} />
          </div>

          <VitalityHistory
            entries={vitalityHistory}
            onSelectWeek={handleWeekChange}
            selectedWeek={selectedWeek}
          />
        </>
      )}
    </div>
  );
}
