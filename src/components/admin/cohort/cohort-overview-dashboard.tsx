"use client";

import { useEffect, useState, useCallback } from "react";
import { Loader2, Users } from "lucide-react";

import { CohortSelector } from "./cohort-selector";
import { SummaryMetricCards } from "./summary-metric-cards";
import { ScenarioDistributionChart } from "./scenario-distribution-chart";
import { UserListTable } from "./user-list-table";
import { AlertsSection } from "./alerts-section";

interface Cohort {
  id: string;
  name: string;
  startDate: string;
}

interface CohortOverviewData {
  cohort: {
    id: string;
    name: string;
    startDate: string;
  };
  totalUsers: number;
  activeThisWeek: number;
  averageHec: number;
  averageCompliance: number;
  scenarioDistribution: {
    scenario1: number;
    scenario2: number;
    scenario3: number;
    scenario4: number;
  };
  engagement: {
    percentTrackedThisWeek: number;
    usersTrackedThisWeek: number;
  };
  alerts: Array<{
    userId: string;
    userName: string;
    type: string;
    message: string;
    createdAt: string;
  }>;
}

interface CohortUser {
  id: string;
  name: string;
  email: string;
  status: "invited" | "active" | "inactive";
  enrolledAt: string | null;
}

export function CohortOverviewDashboard() {
  const [cohorts, setCohorts] = useState<Cohort[]>([]);
  const [selectedCohortId, setSelectedCohortId] = useState<string>("");
  const [overview, setOverview] = useState<CohortOverviewData | null>(null);
  const [cohortUsers, setCohortUsers] = useState<CohortUser[]>([]);
  const [isLoadingCohorts, setIsLoadingCohorts] = useState(true);
  const [isLoadingOverview, setIsLoadingOverview] = useState(false);
  const [isLoadingUsers, setIsLoadingUsers] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fetch cohort list on mount
  useEffect(() => {
    async function fetchCohorts() {
      setIsLoadingCohorts(true);
      try {
        const res = await fetch("/api/admin/users?action=cohorts");
        const data = await res.json();
        const cohortList: Cohort[] = data.cohorts ?? [];
        setCohorts(cohortList);
        if (cohortList.length > 0) {
          setSelectedCohortId(cohortList[0].id);
        }
      } catch {
        setError("Failed to load cohorts");
      } finally {
        setIsLoadingCohorts(false);
      }
    }
    fetchCohorts();
  }, []);

  // Fetch overview data when selected cohort changes
  const fetchOverview = useCallback(async (cohortId: string) => {
    if (!cohortId) return;
    setIsLoadingOverview(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/admin/cohort/${cohortId}/overview`,
      );
      if (!res.ok) {
        const errData = await res.json();
        setError(errData.error?.message ?? "Failed to load cohort overview");
        setOverview(null);
        return;
      }
      const data: CohortOverviewData = await res.json();
      setOverview(data);
    } catch {
      setError("Failed to load cohort overview");
      setOverview(null);
    } finally {
      setIsLoadingOverview(false);
    }
  }, []);

  // Fetch cohort users when selected cohort changes
  const fetchUsers = useCallback(async (cohortId: string) => {
    if (!cohortId) return;
    setIsLoadingUsers(true);
    try {
      const params = new URLSearchParams({
        cohortId,
        pageSize: "200",
        status: "all",
      });
      const res = await fetch(`/api/admin/users?${params.toString()}`);
      const data = await res.json();
      setCohortUsers(
        (data.users ?? []).map(
          (u: {
            id: string;
            name: string;
            email: string;
            status: "invited" | "active" | "inactive";
            enrolledAt: string | null;
          }) => ({
            id: u.id,
            name: u.name,
            email: u.email,
            status: u.status,
            enrolledAt: u.enrolledAt,
          }),
        ),
      );
    } catch {
      setCohortUsers([]);
    } finally {
      setIsLoadingUsers(false);
    }
  }, []);

  useEffect(() => {
    if (selectedCohortId) {
      fetchOverview(selectedCohortId);
      fetchUsers(selectedCohortId);
    }
  }, [selectedCohortId, fetchOverview, fetchUsers]);

  function handleCohortChange(cohortId: string) {
    setSelectedCohortId(cohortId);
    setOverview(null);
    setCohortUsers([]);
  }

  // No cohorts state
  if (!isLoadingCohorts && cohorts.length === 0) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Cohort Management
          </h1>
          <p className="mt-2 text-muted-foreground">
            View and manage program cohorts and their analytics.
          </p>
        </div>
        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed py-16 text-center">
          <Users className="mb-4 size-12 text-muted-foreground" />
          <h2 className="text-lg font-semibold">No Cohorts Yet</h2>
          <p className="mt-2 max-w-md text-sm text-muted-foreground">
            No cohorts have been created. Create a cohort first, then assign
            users to it to see analytics and manage participants here.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header with cohort selector */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Cohort Management
          </h1>
          <p className="mt-1 text-muted-foreground">
            View and manage program cohorts and their analytics.
          </p>
        </div>
        <CohortSelector
          cohorts={cohorts}
          selectedCohortId={selectedCohortId}
          onCohortChange={handleCohortChange}
          isLoading={isLoadingCohorts}
        />
      </div>

      {/* Error state */}
      {error && (
        <div
          className="rounded-md border border-destructive/50 bg-destructive/10 px-4 py-3 text-sm text-destructive"
          role="alert"
        >
          {error}
        </div>
      )}

      {/* Loading state */}
      {(isLoadingCohorts || isLoadingOverview) && !overview ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="size-6 animate-spin text-muted-foreground" />
        </div>
      ) : overview ? (
        <>
          {/* Summary metric cards */}
          <SummaryMetricCards
            totalUsers={overview.totalUsers}
            activeThisWeek={overview.activeThisWeek}
            averageHec={overview.averageHec}
            averageCompliance={overview.averageCompliance}
            engagementPercent={overview.engagement.percentTrackedThisWeek}
          />

          {/* Charts and alerts row */}
          <div className="grid gap-6 lg:grid-cols-2">
            <ScenarioDistributionChart
              distribution={overview.scenarioDistribution}
            />
            <AlertsSection alerts={overview.alerts} />
          </div>

          {/* User list */}
          <UserListTable users={cohortUsers} isLoading={isLoadingUsers} />
        </>
      ) : null}
    </div>
  );
}
