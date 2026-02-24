"use client";

import { useState, useCallback, useEffect } from "react";
import { ArrowLeft, RotateCcw, ChevronRight, Check, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";
import {
  getRootNode,
  getDecisionTreeNode,
  getTotalQuestionSteps,
  type DecisionTreeNode,
} from "@/lib/aim/decision-tree";
import { SCENARIO_LABELS } from "@/lib/tracking/aim-constants";
import { ScenarioBadge } from "./scenario-badge";
import { ModificationStepsList, type StepItem } from "./modification-steps-list";

interface DecisionTreeProps {
  className?: string;
}

interface HistoryEntry {
  nodeId: string;
  selectedOptionIndex: number;
}

/**
 * Interactive AIM decision tree wizard.
 *
 * Multi-step flow with branching questions leading to 4 scenarios.
 * Features: visual progress indicator, explanations at each node,
 * modification steps at the end, mark tried steps, back/restart, mobile-friendly.
 */
export function DecisionTree({ className }: DecisionTreeProps) {
  const rootNode = getRootNode();
  const totalSteps = getTotalQuestionSteps();

  const [currentNodeId, setCurrentNodeId] = useState(rootNode.id);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [steps, setSteps] = useState<StepItem[]>([]);
  const [isLoadingSteps, setIsLoadingSteps] = useState(false);
  const [stepsError, setStepsError] = useState<string | null>(null);

  const currentNode = getDecisionTreeNode(currentNodeId);

  // Compute current step number (1-indexed) for questions
  const currentQuestionStep = history.length + 1;

  // Fetch modification steps when we reach a result node
  useEffect(() => {
    if (currentNode?.type === "result" && currentNode.scenario) {
      setIsLoadingSteps(true);
      setStepsError(null);
      fetch(`/api/tracking/aim/steps?scenario=${currentNode.scenario}`)
        .then((res) => {
          if (!res.ok) throw new Error("Failed to fetch steps");
          return res.json();
        })
        .then((data) => {
          setSteps(data.steps ?? []);
        })
        .catch(() => {
          setStepsError("Unable to load modification steps.");
        })
        .finally(() => {
          setIsLoadingSteps(false);
        });
    }
  }, [currentNode?.type, currentNode?.scenario]);

  const handleSelectOption = useCallback(
    (optionIndex: number, nextNodeId: string) => {
      setHistory((prev) => [
        ...prev,
        { nodeId: currentNodeId, selectedOptionIndex: optionIndex },
      ]);
      setCurrentNodeId(nextNodeId);
    },
    [currentNodeId],
  );

  const handleBack = useCallback(() => {
    if (history.length === 0) return;
    const previousEntry = history[history.length - 1];
    setHistory((prev) => prev.slice(0, -1));
    setCurrentNodeId(previousEntry.nodeId);
    setSteps([]);
    setStepsError(null);
  }, [history]);

  const handleRestart = useCallback(() => {
    setCurrentNodeId(rootNode.id);
    setHistory([]);
    setSteps([]);
    setStepsError(null);
  }, [rootNode.id]);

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
      setSteps((prev) =>
        prev.map((s) => (s.id === stepId ? { ...s, tried } : s)),
      );
    },
    [],
  );

  if (!currentNode) {
    return null;
  }

  const isResult = currentNode.type === "result";
  const isFirstStep = history.length === 0;

  return (
    <div className={cn("space-y-4", className)} data-testid="decision-tree">
      {/* Progress indicator */}
      <div className="space-y-2" data-testid="progress-indicator">
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <span>
            {isResult
              ? "Result"
              : `Question ${currentQuestionStep} of ${totalSteps}`}
          </span>
          {!isFirstStep && (
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="xs"
                onClick={handleBack}
                data-testid="back-button"
              >
                <ArrowLeft className="size-3" />
                Back
              </Button>
              <Button
                variant="ghost"
                size="xs"
                onClick={handleRestart}
                data-testid="restart-button"
              >
                <RotateCcw className="size-3" />
                Restart
              </Button>
            </div>
          )}
        </div>

        {/* Progress bar */}
        <div
          className="h-2 w-full rounded-full bg-muted overflow-hidden"
          role="progressbar"
          aria-valuenow={isResult ? 100 : ((currentQuestionStep - 1) / totalSteps) * 100}
          aria-valuemin={0}
          aria-valuemax={100}
          data-testid="progress-bar"
        >
          <div
            className={cn(
              "h-full rounded-full transition-all duration-300",
              isResult ? "bg-green-500" : "bg-primary",
            )}
            style={{
              width: isResult
                ? "100%"
                : `${((currentQuestionStep - 1) / totalSteps) * 100}%`,
            }}
          />
        </div>

        {/* Step indicators */}
        <div className="flex items-center gap-1" data-testid="step-indicators">
          {Array.from({ length: totalSteps }, (_, i) => {
            const stepNum = i + 1;
            const isCompleted = stepNum < currentQuestionStep || isResult;
            const isCurrent = stepNum === currentQuestionStep && !isResult;

            return (
              <div key={stepNum} className="flex items-center gap-1">
                <div
                  className={cn(
                    "flex size-6 items-center justify-center rounded-full text-xs font-medium transition-colors",
                    isCompleted
                      ? "bg-primary text-primary-foreground"
                      : isCurrent
                        ? "border-2 border-primary text-primary"
                        : "border border-muted-foreground/30 text-muted-foreground",
                  )}
                  data-testid={`step-indicator-${stepNum}`}
                >
                  {isCompleted ? <Check className="size-3" /> : stepNum}
                </div>
                {i < totalSteps - 1 && (
                  <div
                    className={cn(
                      "h-0.5 w-4 sm:w-8 transition-colors",
                      isCompleted
                        ? "bg-primary"
                        : "bg-muted-foreground/20",
                    )}
                  />
                )}
              </div>
            );
          })}

          {/* Result indicator */}
          <div className="flex items-center gap-1">
            <div
              className={cn(
                "h-0.5 w-4 sm:w-8 transition-colors",
                isResult ? "bg-primary" : "bg-muted-foreground/20",
              )}
            />
            <div
              className={cn(
                "flex size-6 items-center justify-center rounded-full text-xs font-medium transition-colors",
                isResult
                  ? "bg-green-500 text-white"
                  : "border border-muted-foreground/30 text-muted-foreground",
              )}
              data-testid="step-indicator-result"
            >
              {isResult ? <Check className="size-3" /> : "!"}
            </div>
          </div>
        </div>
      </div>

      {/* Question or Result card */}
      {currentNode.type === "question" ? (
        <QuestionCard
          node={currentNode}
          onSelectOption={handleSelectOption}
        />
      ) : (
        <ResultCard
          node={currentNode}
          steps={steps}
          isLoadingSteps={isLoadingSteps}
          stepsError={stepsError}
          onToggleStep={handleToggleStep}
          onRestart={handleRestart}
        />
      )}
    </div>
  );
}

/** Question step card with option buttons */
function QuestionCard({
  node,
  onSelectOption,
}: {
  node: DecisionTreeNode;
  onSelectOption: (index: number, nextNodeId: string) => void;
}) {
  return (
    <Card data-testid="question-card">
      <CardHeader>
        <CardTitle className="text-lg">{node.title}</CardTitle>
        <CardDescription className="flex items-start gap-2 pt-1">
          <Info className="mt-0.5 size-4 shrink-0 text-blue-500" />
          <span>{node.explanation}</span>
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-3" data-testid="question-options">
          {node.options?.map((option, index) => (
            <button
              key={option.nextNodeId}
              type="button"
              className="w-full rounded-lg border border-border bg-card p-4 text-left transition-colors hover:border-primary hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              onClick={() => onSelectOption(index, option.nextNodeId)}
              data-testid={`option-${index}`}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium">{option.label}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {option.description}
                  </p>
                </div>
                <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
              </div>
            </button>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

/** Result card with scenario info and modification steps */
function ResultCard({
  node,
  steps,
  isLoadingSteps,
  stepsError,
  onToggleStep,
  onRestart,
}: {
  node: DecisionTreeNode;
  steps: StepItem[];
  isLoadingSteps: boolean;
  stepsError: string | null;
  onToggleStep: (stepId: string, tried: boolean) => Promise<void>;
  onRestart: () => void;
}) {
  const scenario = node.scenario;
  const scenarioLabel = scenario
    ? SCENARIO_LABELS[scenario]
    : node.title;

  return (
    <div className="space-y-4" data-testid="result-card">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between flex-wrap gap-2">
            <CardTitle className="text-lg">{node.title}</CardTitle>
            {scenario && <ScenarioBadge scenario={scenario} />}
          </div>
          <CardDescription className="pt-1">
            {scenarioLabel}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div
            className="rounded-lg bg-muted/50 p-4 text-sm text-muted-foreground"
            data-testid="result-explanation"
          >
            {node.explanation}
          </div>
        </CardContent>
      </Card>

      {/* Modification steps */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Modification Steps</CardTitle>
          <CardDescription>
            Follow these steps in order. Mark each one as you try it.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoadingSteps ? (
            <div
              className="flex items-center justify-center py-4"
              data-testid="steps-loading"
            >
              <div className="size-5 animate-spin rounded-full border-2 border-muted-foreground border-t-transparent" />
            </div>
          ) : stepsError ? (
            <p
              className="text-sm text-destructive py-2"
              data-testid="steps-error"
            >
              {stepsError}
            </p>
          ) : (
            <ModificationStepsList
              steps={steps}
              onToggleStep={onToggleStep}
            />
          )}
        </CardContent>
      </Card>

      {/* Restart action */}
      <div className="flex justify-center pt-2">
        <Button
          variant="outline"
          onClick={onRestart}
          data-testid="restart-from-result"
        >
          <RotateCcw className="size-4" />
          Start Over
        </Button>
      </div>
    </div>
  );
}
