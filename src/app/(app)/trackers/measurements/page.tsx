"use client";

import { useCallback, useEffect, useState } from "react";

import {
  MeasurementForm,
  MeasurementHistory,
  MeasurementCharts,
  WeekSelector,
  getCurrentMonday,
} from "@/components/trackers/measurements";
import type {
  BodyMeasurementResponse,
  MeasurementValidationWarning,
} from "@/lib/tracking/body-measurement";

export default function MeasurementsPage() {
  const [selectedWeek, setSelectedWeek] = useState(getCurrentMonday);
  const [measurements, setMeasurements] = useState<BodyMeasurementResponse[]>(
    [],
  );
  const [loading, setLoading] = useState(true);

  const fetchHistory = useCallback(async () => {
    try {
      const res = await fetch("/api/tracking/body-measurement?weeks=52");
      if (!res.ok) return;
      const data = await res.json();
      setMeasurements(data.measurements ?? []);
    } catch {
      // Silently fail — data will just be empty
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  const existingData =
    measurements.find((m) => m.week_of === selectedWeek) ?? null;

  const handleSave = async (
    weekOf: string,
    data: Record<string, number | null>,
  ): Promise<{
    success: boolean;
    warnings?: MeasurementValidationWarning[];
    error?: string;
  }> => {
    try {
      const res = await fetch("/api/tracking/body-measurement", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ week_of: weekOf, ...data }),
      });

      if (!res.ok) {
        const body = await res.json().catch(() => null);
        const message =
          body?.error?.message ?? body?.error ?? "Failed to save measurements.";
        return { success: false, error: message };
      }

      const result = await res.json();

      // Refresh history to include updated/new entry
      await fetchHistory();

      return {
        success: true,
        warnings: result.warnings,
      };
    } catch {
      return { success: false, error: "Failed to save. Please try again." };
    }
  };

  const handleEditWeek = (weekOf: string) => {
    setSelectedWeek(weekOf);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Body Measurements
        </h1>
        <p className="mt-1 text-muted-foreground">
          Log and track your body measurements over time.
        </p>
      </div>

      <WeekSelector
        selectedWeek={selectedWeek}
        onWeekChange={setSelectedWeek}
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-6">
          <MeasurementForm
            weekOf={selectedWeek}
            existingData={existingData}
            onSave={handleSave}
          />
        </div>

        <div className="space-y-6">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <p className="text-sm text-muted-foreground">Loading data...</p>
            </div>
          ) : (
            <>
              <MeasurementCharts measurements={measurements} />
              <MeasurementHistory
                measurements={measurements}
                onEditWeek={handleEditWeek}
              />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
