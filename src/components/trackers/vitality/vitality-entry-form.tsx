"use client";

import { useState, useEffect, useCallback } from "react";
import { Loader2, Save, RotateCcw, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { VitalityScoreSlider } from "./vitality-score-slider";
import { VitalityStatusBadge } from "./vitality-status-badge";

export interface VitalityScores {
  sleep: number | null;
  mood: number | null;
  skin: number | null;
  digestion: number | null;
  pain: number | null;
  stressManagement: number | null;
}

interface VitalityEntryFormProps {
  weekOf: string;
  initialScores?: VitalityScores;
  /** Whether HEC scores exist for this week */
  hasHecData: boolean;
  onSaved: () => void;
}

const MAX_RETRIES = 3;
const RETRY_DELAYS = [1000, 2000, 4000];

const VITALITY_CATEGORIES = [
  {
    key: "sleep" as const,
    label: "Sleep",
    description: "How well are you sleeping?",
    lowLabel: "1 - Very poor sleep",
    highLabel: "10 - Deep, restful sleep",
    invertColor: false,
  },
  {
    key: "mood" as const,
    label: "Mood",
    description: "How is your overall mood?",
    lowLabel: "1 - Very low mood",
    highLabel: "10 - Consistently positive",
    invertColor: false,
  },
  {
    key: "skin" as const,
    label: "Skin",
    description: "How does your skin look and feel?",
    lowLabel: "1 - Breakouts/irritation",
    highLabel: "10 - Clear and healthy",
    invertColor: false,
  },
  {
    key: "digestion" as const,
    label: "Digestion",
    description: "How is your digestive comfort?",
    lowLabel: "1 - Very uncomfortable",
    highLabel: "10 - Smooth and comfortable",
    invertColor: false,
  },
  {
    key: "pain" as const,
    label: "Pain",
    description: "Rate your pain level this week",
    lowLabel: "1 - Severe pain",
    highLabel: "10 - Pain-free",
    invertColor: true,
  },
  {
    key: "stressManagement" as const,
    label: "Stress Management",
    description: "How well are you managing stress?",
    lowLabel: "1 - Overwhelmed",
    highLabel: "10 - Calm and in control",
    invertColor: false,
  },
] as const;

type ScoreKey = (typeof VITALITY_CATEGORIES)[number]["key"];

export function VitalityEntryForm({
  weekOf,
  initialScores,
  hasHecData,
  onSaved,
}: VitalityEntryFormProps) {
  const [scores, setScores] = useState<Record<ScoreKey, number>>({
    sleep: initialScores?.sleep ?? 5,
    mood: initialScores?.mood ?? 5,
    skin: initialScores?.skin ?? 5,
    digestion: initialScores?.digestion ?? 5,
    pain: initialScores?.pain ?? 5,
    stressManagement: initialScores?.stressManagement ?? 5,
  });
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  const hasExisting = initialScores !== undefined && Object.values(initialScores).some((v) => v !== null);

  const total = Object.values(scores).reduce((sum, v) => sum + v, 0);

  useEffect(() => {
    setScores({
      sleep: initialScores?.sleep ?? 5,
      mood: initialScores?.mood ?? 5,
      skin: initialScores?.skin ?? 5,
      digestion: initialScores?.digestion ?? 5,
      pain: initialScores?.pain ?? 5,
      stressManagement: initialScores?.stressManagement ?? 5,
    });
    setError(null);
    setWarning(null);
    setRetryCount(0);
  }, [weekOf, initialScores]);

  function handleScoreChange(key: ScoreKey, value: number) {
    setScores((prev) => ({ ...prev, [key]: value }));
  }

  const saveVitality = useCallback(
    async (attempt: number = 0): Promise<boolean> => {
      try {
        const res = await fetch("/api/tracking/weekly-assessment", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            week_of: weekOf,
            // HEC scores are required by the API; send defaults if no HEC data exists
            hunger: 5,
            energy: 5,
            cravings: 5,
            sleep: scores.sleep,
            mood: scores.mood,
            skin: scores.skin,
            digestion: scores.digestion,
            pain: scores.pain,
            stress_management: scores.stressManagement,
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
          return saveVitality(attempt + 1);
        }
        throw err;
      }
    },
    [weekOf, scores],
  );

  async function handleSave() {
    setIsSaving(true);
    setError(null);
    setWarning(null);
    setRetryCount(0);

    if (!hasHecData) {
      setWarning(
        "No HEC scores logged for this week. Vitality scores will be saved with default HEC values.",
      );
    }

    try {
      await saveVitality(0);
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
      await saveVitality(0);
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
            {hasExisting ? "Edit Vitality Scores" : "Log Vitality Scores"}
          </CardTitle>
          <div className="flex items-center gap-3">
            <span className="text-2xl font-bold">{total}/60</span>
            <VitalityStatusBadge total={total} />
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {!hasHecData && (
          <div
            className="flex items-start gap-2 rounded-md border border-yellow-200 bg-yellow-50 px-4 py-3 text-sm text-yellow-800 dark:border-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400"
            role="status"
          >
            <AlertTriangle className="mt-0.5 size-4 shrink-0" />
            <span>
              No HEC scores recorded for this week. Log your HEC scores first
              for a complete weekly assessment.
            </span>
          </div>
        )}
        {VITALITY_CATEGORIES.map((cat) => (
          <VitalityScoreSlider
            key={cat.key}
            label={cat.label}
            description={cat.description}
            lowLabel={cat.lowLabel}
            highLabel={cat.highLabel}
            value={scores[cat.key]}
            onChange={(v) => handleScoreChange(cat.key, v)}
            disabled={isSaving}
            invertColor={cat.invertColor}
          />
        ))}
      </CardContent>
      <CardFooter className="flex-col gap-3">
        {warning && !error && (
          <div
            className="flex w-full items-start gap-2 rounded-md border border-yellow-200 bg-yellow-50 px-4 py-3 text-sm text-yellow-800 dark:border-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400"
            role="status"
          >
            <AlertTriangle className="mt-0.5 size-4 shrink-0" />
            <span>{warning}</span>
          </div>
        )}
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
