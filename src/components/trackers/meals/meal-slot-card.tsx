"use client";

import { useState, useEffect, useCallback } from "react";
import { Loader2, Save, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { HecScoreSlider } from "@/components/trackers/hec/hec-score-slider";
import type { MealPattern } from "@/lib/tracking/compliance";

interface MealData {
  protein: boolean;
  greens: boolean;
  fats: boolean;
  starch: boolean;
  hecHunger: number | null;
  hecEnergy: number | null;
  hecCravings: number | null;
  notes: string | null;
}

interface MealSlotCardProps {
  date: string;
  mealSlot: number;
  label: string;
  pattern: MealPattern;
  initialData?: MealData;
  isDetailed: boolean;
  onSaved: () => void;
}

const COMPONENT_LABELS: Record<string, { label: string; letter: string; description: string }> = {
  protein: { label: "Protein", letter: "A", description: "Lean protein source" },
  greens: { label: "Greens", letter: "B", description: "Vegetables / greens" },
  fats: { label: "Fats", letter: "C", description: "Healthy fats" },
  starch: { label: "Starch", letter: "D", description: "Complex carbs / starch" },
};

const MAX_RETRIES = 3;
const RETRY_DELAYS = [1000, 2000, 4000];

export function MealSlotCard({
  date,
  mealSlot,
  label,
  pattern,
  initialData,
  isDetailed,
  onSaved,
}: MealSlotCardProps) {
  const [protein, setProtein] = useState(initialData?.protein ?? false);
  const [greens, setGreens] = useState(initialData?.greens ?? false);
  const [fats, setFats] = useState(initialData?.fats ?? false);
  const [starch, setStarch] = useState(initialData?.starch ?? false);
  const [hecHunger, setHecHunger] = useState(initialData?.hecHunger ?? 5);
  const [hecEnergy, setHecEnergy] = useState(initialData?.hecEnergy ?? 5);
  const [hecCravings, setHecCravings] = useState(initialData?.hecCravings ?? 5);
  const [notes, setNotes] = useState(initialData?.notes ?? "");
  const [showHec, setShowHec] = useState(
    initialData?.hecHunger != null ||
    initialData?.hecEnergy != null ||
    initialData?.hecCravings != null,
  );
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isDirty, setIsDirty] = useState(false);
  const [hecReminder, setHecReminder] = useState(false);

  // Reset when date/slot or initial data changes
  useEffect(() => {
    setProtein(initialData?.protein ?? false);
    setGreens(initialData?.greens ?? false);
    setFats(initialData?.fats ?? false);
    setStarch(initialData?.starch ?? false);
    setHecHunger(initialData?.hecHunger ?? 5);
    setHecEnergy(initialData?.hecEnergy ?? 5);
    setHecCravings(initialData?.hecCravings ?? 5);
    setNotes(initialData?.notes ?? "");
    setShowHec(
      initialData?.hecHunger != null ||
      initialData?.hecEnergy != null ||
      initialData?.hecCravings != null,
    );
    setError(null);
    setIsDirty(false);
    setHecReminder(false);
  }, [date, mealSlot, initialData]);

  const hasAnyChecked = protein || greens || fats || starch;
  const hasHec =
    initialData?.hecHunger != null ||
    initialData?.hecEnergy != null ||
    initialData?.hecCravings != null;

  // Determine which components are required by the pattern
  const requiredComponents = {
    protein: pattern.protein,
    greens: pattern.greens,
    fats: pattern.fats,
    starch: pattern.starch,
  };

  // Check compliance of current selections against the pattern
  const isCompliant =
    (!pattern.protein || protein) &&
    (!pattern.greens || greens) &&
    (!pattern.fats || fats) &&
    (!pattern.starch || starch);

  const saveMeal = useCallback(
    async (attempt: number = 0): Promise<boolean> => {
      try {
        const body: Record<string, unknown> = {
          date,
          meal_slot: mealSlot,
          protein,
          greens,
          fats,
          starch,
        };

        if (showHec) {
          body.hec_hunger = hecHunger;
          body.hec_energy = hecEnergy;
          body.hec_cravings = hecCravings;
        }

        if (isDetailed && notes.trim()) {
          body.notes = notes.trim();
        }

        const res = await fetch("/api/tracking/meal", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });

        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(
            data.error?.message ?? data.error ?? "Failed to save",
          );
        }

        return true;
      } catch (err) {
        if (attempt < MAX_RETRIES - 1) {
          await new Promise((resolve) =>
            setTimeout(resolve, RETRY_DELAYS[attempt]),
          );
          return saveMeal(attempt + 1);
        }
        throw err;
      }
    },
    [date, mealSlot, protein, greens, fats, starch, showHec, hecHunger, hecEnergy, hecCravings, isDetailed, notes],
  );

  async function handleSave() {
    setIsSaving(true);
    setError(null);
    setHecReminder(false);

    // Gentle HEC reminder if food logged but no HEC
    if (hasAnyChecked && !showHec && !hasHec) {
      setHecReminder(true);
    }

    try {
      await saveMeal(0);
      setIsDirty(false);
      onSaved();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to save. Please try again.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  function markDirty() {
    setIsDirty(true);
  }

  const patternDescription = [
    pattern.protein && "A",
    pattern.greens && "B",
    pattern.fats && "C",
    pattern.starch && "D",
  ]
    .filter(Boolean)
    .join("+");

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CardTitle className="text-base">{label}</CardTitle>
            <Badge variant="outline" className="text-xs">
              {patternDescription}
            </Badge>
          </div>
          {hasAnyChecked && (
            <Badge
              variant="outline"
              className={
                isCompliant
                  ? "bg-green-100 text-green-800 border-green-200 dark:bg-green-900/30 dark:text-green-400 dark:border-green-800"
                  : "bg-yellow-100 text-yellow-800 border-yellow-200 dark:bg-yellow-900/30 dark:text-yellow-400 dark:border-yellow-800"
              }
            >
              {isCompliant ? "Compliant" : "Partial"}
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* ABCD Checkboxes */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {(["protein", "greens", "fats", "starch"] as const).map((key) => {
            const info = COMPONENT_LABELS[key];
            const checked = key === "protein" ? protein : key === "greens" ? greens : key === "fats" ? fats : starch;
            const setter =
              key === "protein"
                ? setProtein
                : key === "greens"
                  ? setGreens
                  : key === "fats"
                    ? setFats
                    : setStarch;
            const isRequired = requiredComponents[key];

            return (
              <div
                key={key}
                className={`flex items-center gap-2 rounded-lg border p-3 transition-colors ${
                  checked
                    ? "border-primary/50 bg-primary/5"
                    : isRequired
                      ? "border-dashed border-muted-foreground/30"
                      : "border-muted"
                }`}
              >
                <Checkbox
                  id={`${mealSlot}-${key}`}
                  checked={checked}
                  onCheckedChange={(val) => {
                    setter(val === true);
                    markDirty();
                  }}
                  disabled={isSaving}
                  aria-label={`${info.label} for ${label}`}
                />
                <Label
                  htmlFor={`${mealSlot}-${key}`}
                  className="cursor-pointer text-sm leading-tight"
                >
                  <span className="font-semibold">{info.letter}</span>{" "}
                  <span className="text-muted-foreground">{info.label}</span>
                  {isRequired && (
                    <span className="ml-1 text-xs text-primary">*</span>
                  )}
                </Label>
              </div>
            );
          })}
        </div>

        {/* Post-meal HEC toggle */}
        {hasAnyChecked && (
          <div className="space-y-3">
            <button
              type="button"
              onClick={() => {
                setShowHec(!showHec);
                markDirty();
              }}
              className="text-sm font-medium text-primary hover:underline"
            >
              {showHec ? "Hide post-meal HEC" : "Add post-meal HEC check"}
            </button>

            {showHec && (
              <div className="space-y-4 rounded-lg border bg-muted/30 p-4">
                <p className="text-xs text-muted-foreground">
                  Rate your Hunger, Energy, and Cravings after this meal (1-10).
                </p>
                <HecScoreSlider
                  label="Hunger"
                  description="How well-managed is your hunger after this meal?"
                  lowLabel="1 - Still starving"
                  highLabel="10 - Satisfied"
                  value={hecHunger}
                  onChange={(v) => {
                    setHecHunger(v);
                    markDirty();
                  }}
                  disabled={isSaving}
                />
                <HecScoreSlider
                  label="Energy"
                  description="How are your energy levels after this meal?"
                  lowLabel="1 - Crashed"
                  highLabel="10 - Energized"
                  value={hecEnergy}
                  onChange={(v) => {
                    setHecEnergy(v);
                    markDirty();
                  }}
                  disabled={isSaving}
                />
                <HecScoreSlider
                  label="Cravings"
                  description="How are your cravings after this meal?"
                  lowLabel="1 - Intense cravings"
                  highLabel="10 - No cravings"
                  value={hecCravings}
                  onChange={(v) => {
                    setHecCravings(v);
                    markDirty();
                  }}
                  disabled={isSaving}
                />
                <div className="text-right text-sm font-medium">
                  HEC Total: {hecHunger + hecEnergy + hecCravings}/30
                </div>
              </div>
            )}
          </div>
        )}

        {/* Notes (detailed mode only) */}
        {isDetailed && (
          <div className="space-y-2">
            <Label htmlFor={`notes-${mealSlot}`} className="text-sm">
              Notes
            </Label>
            <Textarea
              id={`notes-${mealSlot}`}
              placeholder="What did you eat? Any observations..."
              value={notes}
              onChange={(e) => {
                setNotes(e.target.value);
                markDirty();
              }}
              disabled={isSaving}
              className="min-h-[60px]"
            />
          </div>
        )}

        {/* Gentle HEC reminder */}
        {hecReminder && !showHec && (
          <div className="flex items-center gap-2 rounded-md border border-blue-200 bg-blue-50 px-3 py-2 text-xs text-blue-700 dark:border-blue-800 dark:bg-blue-900/20 dark:text-blue-400">
            <AlertCircle className="size-3.5 shrink-0" />
            Consider adding a post-meal HEC check to track how this meal affects you.
          </div>
        )}

        {/* Error */}
        {error && (
          <div
            className="rounded-md border border-destructive/50 bg-destructive/10 px-4 py-3 text-sm text-destructive"
            role="alert"
          >
            {error}
          </div>
        )}

        {/* Save button */}
        {isDirty && (
          <div className="flex justify-end">
            <Button
              onClick={handleSave}
              disabled={isSaving}
              size="sm"
            >
              {isSaving ? (
                <Loader2 className="mr-2 size-4 animate-spin" />
              ) : (
                <Save className="mr-2 size-4" />
              )}
              Save
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
