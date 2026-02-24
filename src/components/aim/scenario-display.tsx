"use client";

import { useState, useEffect, useCallback } from "react";
import { Loader2 } from "lucide-react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { SCENARIO_LABELS } from "@/lib/tracking/aim-detection";

import { ScenarioBadge } from "./scenario-badge";
import { ModificationStepsList, type StepItem } from "./modification-steps-list";

interface ScenarioData {
  number: number;
  label: string;
  weeks_in_scenario: number;
}

interface ScenarioDisplayProps {
  scenario: ScenarioData | null;
  className?: string;
}

/**
 * Main AIM scenario display component.
 * Shows the scenario badge, label, weeks count, and modification steps.
 * Appears after assessment; shows onboarding state when no scenario exists.
 */
export function ScenarioDisplay({
  scenario,
  className,
}: ScenarioDisplayProps) {
  const [steps, setSteps] = useState<StepItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchSteps = useCallback(async (scenarioNum: number) => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await fetch(
        `/api/tracking/aim/steps?scenario=${scenarioNum}`,
      );
      if (!response.ok) {
        throw new Error("Failed to fetch steps");
      }
      const data = await response.json();
      setSteps(data.steps);
    } catch {
      setError("Unable to load modification steps.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (scenario) {
      fetchSteps(scenario.number);
    } else {
      setSteps([]);
    }
  }, [scenario, fetchSteps]);

  const handleToggleStep = useCallback(
    async (stepId: string, tried: boolean) => {
      const response = await fetch("/api/tracking/aim/steps", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stepId, tried }),
      });
      if (!response.ok) {
        throw new Error("Failed to update step");
      }
      // Update local state after successful API call
      setSteps((prev) =>
        prev.map((s) => (s.id === stepId ? { ...s, tried } : s)),
      );
    },
    [],
  );

  // No scenario yet - show onboarding message
  if (!scenario) {
    return (
      <Card className={cn(className)} data-testid="aim-onboarding">
        <CardHeader>
          <CardTitle className="text-base">AIM Scenario</CardTitle>
          <CardDescription>
            Complete your first weekly assessment to see your AIM scenario and
            personalized modification guidance.
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  const scenarioLabel =
    SCENARIO_LABELS[scenario.number as 1 | 2 | 3 | 4] ?? scenario.label;

  return (
    <Card className={cn(className)} data-testid="aim-scenario-display">
      <CardHeader>
        <div className="flex items-center justify-between flex-wrap gap-2">
          <CardTitle className="text-base">AIM Scenario</CardTitle>
          <ScenarioBadge
            scenario={scenario.number}
            weeksInScenario={scenario.weeks_in_scenario}
          />
        </div>
        <CardDescription>{scenarioLabel}</CardDescription>
      </CardHeader>
      <CardContent>
        <h4 className="text-sm font-medium mb-3">Modification Steps</h4>
        {isLoading ? (
          <div
            className="flex items-center justify-center py-4"
            data-testid="steps-loading"
          >
            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
          </div>
        ) : error ? (
          <p
            className="text-sm text-destructive py-2"
            data-testid="steps-error"
          >
            {error}
          </p>
        ) : (
          <ModificationStepsList
            steps={steps}
            onToggleStep={handleToggleStep}
          />
        )}
      </CardContent>
    </Card>
  );
}
