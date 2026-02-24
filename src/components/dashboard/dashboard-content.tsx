"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";

import type { DashboardData } from "@/lib/tracking/dashboard";
import { DateRangeFilter } from "./date-range-filter";
import { HecTrendCard } from "./hec-trend-card";
import { MeasurementTrendCard } from "./measurement-trend-card";
import { VitalityRadarCard } from "./vitality-radar-card";
import { VitalityTrendCard } from "./vitality-trend-card";
import { MealComplianceCalendar } from "./meal-compliance-calendar";
import { AimScenarioBadge } from "./aim-scenario-badge";
import { WeekSummaryCard } from "./week-summary-card";

function LazySection({
  children,
  fallback,
}: {
  children: React.ReactNode;
  fallback?: React.ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: "100px" },
    );

    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref}>
      {isVisible
        ? children
        : fallback ?? (
            <div className="h-[300px] animate-pulse rounded-xl border bg-muted/50" />
          )}
    </div>
  );
}

export function DashboardContent() {
  const [weeks, setWeeks] = useState("12");
  const [data, setData] = useState<DashboardData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchDashboard = useCallback(async (weeksValue: string) => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/tracking/dashboard?weeks=${weeksValue}`);
      if (!res.ok) {
        throw new Error("Failed to load dashboard data");
      }
      const json = await res.json();
      setData(json);
    } catch {
      setError("Failed to load dashboard data. Please refresh the page.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboard(weeks);
  }, [fetchDashboard, weeks]);

  function handleDateRangeChange(value: string) {
    setWeeks(value);
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-24" role="status">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        <span className="sr-only">Loading dashboard...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center py-24" role="alert">
        <p className="text-sm text-destructive">{error}</p>
      </div>
    );
  }

  if (!data) {
    return null;
  }

  return (
    <div className="space-y-6">
      {/* Header with date range filter */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Your health tracking overview
          </p>
        </div>
        <DateRangeFilter value={weeks} onChange={handleDateRangeChange} />
      </div>

      {/* Above the fold: Summary + AIM Scenario + Meal Compliance */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        <WeekSummaryCard
          latestAssessment={data.latest_assessment}
          mealCompliance={data.meal_compliance}
          currentScenario={data.current_scenario}
          hecTrend={data.hec_trend}
          measurementTrend={data.measurement_trend}
        />
        <AimScenarioBadge scenario={data.current_scenario} />
        <MealComplianceCalendar data={data.meal_compliance} />
      </div>

      {/* Below the fold: Charts - lazy loaded */}
      <div className="grid gap-6 lg:grid-cols-2">
        <LazySection>
          <HecTrendCard data={data.hec_trend} />
        </LazySection>
        <LazySection>
          <MeasurementTrendCard data={data.measurement_trend} />
        </LazySection>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <LazySection>
          <VitalityRadarCard data={data.vitality_latest} />
        </LazySection>
        <LazySection>
          <VitalityTrendCard data={data.vitality_trend} />
        </LazySection>
      </div>
    </div>
  );
}
