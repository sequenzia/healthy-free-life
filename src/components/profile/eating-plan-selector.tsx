"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";

type EatingPlan = "3_2_1" | "4_2_2" | "3_3";

interface EatingPlanOption {
  value: EatingPlan;
  label: string;
  description: string;
}

const EATING_PLAN_OPTIONS: EatingPlanOption[] = [
  {
    value: "3_2_1",
    label: "3:2:1 (Standard)",
    description:
      "3 meals total. 2 meals with protein, greens, fats, and starch. 1 meal with protein and greens only (no starch). Plus 1 protein-rich snack.",
  },
  {
    value: "4_2_2",
    label: "4:2:2 (Exerciser)",
    description:
      "4 meals total. 2 meals with protein and greens only. 2 meals with protein, greens, and a small starch. Plus an optional snack.",
  },
  {
    value: "3_3",
    label: "3:3 (Weight Maintenance)",
    description:
      "3 meals total. All 3 meals include protein, greens, fats, and starch. Plus a protein snack.",
  },
];

interface EatingPlanSelectorProps {
  currentPlan: EatingPlan;
  onPlanChange: (plan: EatingPlan) => Promise<void>;
}

export function EatingPlanSelector({
  currentPlan,
  onPlanChange,
}: EatingPlanSelectorProps) {
  const [selectedPlan, setSelectedPlan] = useState<EatingPlan>(currentPlan);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handlePlanChange(value: string) {
    const newPlan = value as EatingPlan;
    setSelectedPlan(newPlan);
    setIsSaving(true);
    setError(null);

    try {
      await onPlanChange(newPlan);
    } catch {
      setSelectedPlan(currentPlan);
      setError("Failed to save eating plan. Please try again.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <CardTitle>Eating Plan</CardTitle>
          {isSaving && (
            <Loader2
              className="size-4 animate-spin text-muted-foreground"
              data-testid="eating-plan-saving"
            />
          )}
        </div>
        <CardDescription>
          Choose the eating plan that matches your goals. Changes take effect
          immediately for future meal tracking. Historical data is preserved
          with its original plan context.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <RadioGroup
          value={selectedPlan}
          onValueChange={handlePlanChange}
          disabled={isSaving}
          className="space-y-4"
          data-testid="eating-plan-selector"
        >
          {EATING_PLAN_OPTIONS.map((option) => (
            <div
              key={option.value}
              className="flex items-start space-x-3 rounded-lg border p-4 transition-colors hover:bg-muted/50 has-[button[data-state=checked]]:border-primary has-[button[data-state=checked]]:bg-primary/5"
            >
              <RadioGroupItem
                value={option.value}
                id={`plan-${option.value}`}
                className="mt-0.5"
              />
              <div className="flex-1 space-y-1">
                <Label
                  htmlFor={`plan-${option.value}`}
                  className="cursor-pointer font-medium"
                >
                  {option.label}
                </Label>
                <p className="text-sm text-muted-foreground">
                  {option.description}
                </p>
              </div>
            </div>
          ))}
        </RadioGroup>
        {error && (
          <p className="mt-3 text-sm text-destructive" data-testid="eating-plan-error">
            {error}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
