"use client";

import { useState, useCallback } from "react";
import { Check, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface StepItem {
  id: string;
  order: number;
  title: string;
  description: string;
  tried: boolean;
}

interface ModificationStepsListProps {
  steps: StepItem[];
  onToggleStep: (stepId: string, tried: boolean) => Promise<void>;
  className?: string;
}

/**
 * Ordered list of modification steps for a scenario.
 * Users can mark steps as tried; completion persists via the API.
 */
export function ModificationStepsList({
  steps,
  onToggleStep,
  className,
}: ModificationStepsListProps) {
  const [loadingSteps, setLoadingSteps] = useState<Set<string>>(new Set());
  const [optimisticState, setOptimisticState] = useState<Map<string, boolean>>(
    new Map(),
  );

  const handleToggle = useCallback(
    async (stepId: string, currentTried: boolean) => {
      const newTried = !currentTried;

      setLoadingSteps((prev) => new Set(prev).add(stepId));
      setOptimisticState((prev) => new Map(prev).set(stepId, newTried));

      try {
        await onToggleStep(stepId, newTried);
      } catch {
        // Revert optimistic update on failure
        setOptimisticState((prev) => {
          const next = new Map(prev);
          next.delete(stepId);
          return next;
        });
      } finally {
        setLoadingSteps((prev) => {
          const next = new Set(prev);
          next.delete(stepId);
          return next;
        });
      }
    },
    [onToggleStep],
  );

  if (steps.length === 0) {
    return null;
  }

  return (
    <ol
      className={cn("space-y-3", className)}
      data-testid="modification-steps-list"
    >
      {steps.map((step) => {
        const isLoading = loadingSteps.has(step.id);
        const tried = optimisticState.has(step.id)
          ? optimisticState.get(step.id)!
          : step.tried;

        return (
          <li
            key={step.id}
            className={cn(
              "flex items-start gap-3 rounded-lg border p-3 transition-colors",
              tried
                ? "border-green-200 bg-green-50 dark:border-green-800 dark:bg-green-900/20"
                : "border-border bg-card",
            )}
            data-testid={`step-${step.id}`}
          >
            <Button
              variant="ghost"
              size="icon"
              className={cn(
                "mt-0.5 h-6 w-6 shrink-0 rounded-full border",
                tried
                  ? "border-green-500 bg-green-500 text-white hover:bg-green-600 hover:border-green-600"
                  : "border-muted-foreground/30 hover:border-muted-foreground",
              )}
              onClick={() => handleToggle(step.id, tried)}
              disabled={isLoading}
              aria-label={tried ? `Unmark "${step.title}" as tried` : `Mark "${step.title}" as tried`}
              data-testid={`step-toggle-${step.id}`}
            >
              {isLoading ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : tried ? (
                <Check className="h-3 w-3" />
              ) : null}
            </Button>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-muted-foreground">
                  Step {step.order}
                </span>
              </div>
              <p
                className={cn(
                  "text-sm font-medium",
                  tried && "text-muted-foreground line-through",
                )}
              >
                {step.title}
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">
                {step.description}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
