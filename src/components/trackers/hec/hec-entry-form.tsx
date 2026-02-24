"use client";

import { useState, useEffect, useCallback } from "react";
import { Loader2, Save, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { HecScoreSlider } from "./hec-score-slider";
import { HecStatusBadge } from "./hec-status-badge";

interface HecEntryFormProps {
  weekOf: string;
  initialHunger?: number;
  initialEnergy?: number;
  initialCravings?: number;
  onSaved: () => void;
}

const MAX_RETRIES = 3;
const RETRY_DELAYS = [1000, 2000, 4000];

export function HecEntryForm({
  weekOf,
  initialHunger,
  initialEnergy,
  initialCravings,
  onSaved,
}: HecEntryFormProps) {
  const [hunger, setHunger] = useState(initialHunger ?? 5);
  const [energy, setEnergy] = useState(initialEnergy ?? 5);
  const [cravings, setCravings] = useState(initialCravings ?? 5);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  const total = hunger + energy + cravings;
  const hasExisting =
    initialHunger !== undefined &&
    initialEnergy !== undefined &&
    initialCravings !== undefined;

  useEffect(() => {
    setHunger(initialHunger ?? 5);
    setEnergy(initialEnergy ?? 5);
    setCravings(initialCravings ?? 5);
    setError(null);
    setRetryCount(0);
  }, [weekOf, initialHunger, initialEnergy, initialCravings]);

  const saveAssessment = useCallback(
    async (attempt: number = 0): Promise<boolean> => {
      try {
        const res = await fetch("/api/tracking/weekly-assessment", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            week_of: weekOf,
            hunger,
            energy,
            cravings,
          }),
        });

        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(
            data.error ?? data.errors?.[0]?.message ?? "Failed to save",
          );
        }

        return true;
      } catch (err) {
        if (attempt < MAX_RETRIES - 1) {
          await new Promise((resolve) =>
            setTimeout(resolve, RETRY_DELAYS[attempt]),
          );
          return saveAssessment(attempt + 1);
        }
        throw err;
      }
    },
    [weekOf, hunger, energy, cravings],
  );

  async function handleSave() {
    setIsSaving(true);
    setError(null);
    setRetryCount(0);

    try {
      await saveAssessment(0);
      onSaved();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to save. Please try again.",
      );
      setRetryCount((c) => c + 1);
    } finally {
      setIsSaving(false);
    }
  }

  async function handleRetry() {
    setIsSaving(true);
    setError(null);

    try {
      await saveAssessment(0);
      setRetryCount(0);
      onSaved();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to save. Please try again.",
      );
      setRetryCount((c) => c + 1);
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>
            {hasExisting ? "Edit HEC Scores" : "Log HEC Scores"}
          </CardTitle>
          <div className="flex items-center gap-3">
            <span className="text-2xl font-bold">{total}/30</span>
            <HecStatusBadge total={total} />
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        <HecScoreSlider
          label="Hunger"
          description="How well-managed is your hunger?"
          lowLabel="1 - Starving all the time"
          highLabel="10 - Slight hunger before meals"
          value={hunger}
          onChange={setHunger}
          disabled={isSaving}
        />
        <HecScoreSlider
          label="Energy"
          description="How are your energy levels?"
          lowLabel="1 - Exhausted"
          highLabel="10 - Energizer bunny"
          value={energy}
          onChange={setEnergy}
          disabled={isSaving}
        />
        <HecScoreSlider
          label="Cravings"
          description="How well-managed are your cravings?"
          lowLabel="1 - Intense cravings"
          highLabel="10 - Rarely have cravings"
          value={cravings}
          onChange={setCravings}
          disabled={isSaving}
        />
      </CardContent>
      <CardFooter className="flex-col gap-3">
        {error && (
          <div
            className="w-full rounded-md border border-destructive/50 bg-destructive/10 px-4 py-3 text-sm text-destructive"
            role="alert"
          >
            {error}
          </div>
        )}
        <div className="flex w-full items-center justify-end gap-2">
          {error && retryCount > 0 && (
            <Button
              variant="outline"
              onClick={handleRetry}
              disabled={isSaving}
            >
              {isSaving ? (
                <Loader2 className="mr-2 size-4 animate-spin" />
              ) : (
                <RotateCcw className="mr-2 size-4" />
              )}
              Retry
            </Button>
          )}
          <Button onClick={handleSave} disabled={isSaving}>
            {isSaving ? (
              <Loader2 className="mr-2 size-4 animate-spin" />
            ) : (
              <Save className="mr-2 size-4" />
            )}
            {hasExisting ? "Update" : "Save"} Scores
          </Button>
        </div>
      </CardFooter>
    </Card>
  );
}
