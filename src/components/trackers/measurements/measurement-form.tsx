"use client";

import { useState, useMemo, useCallback } from "react";
import { AlertTriangleIcon, Loader2Icon, SaveIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";

import type {
  BodyMeasurementResponse,
  MeasurementValidationWarning,
} from "@/lib/tracking/body-measurement";

/** All inch-contributing measurement fields with display labels. */
const INCH_FIELDS = [
  { key: "bust", label: "Bust" },
  { key: "waist", label: "Waist" },
  { key: "hips", label: "Hips" },
  { key: "chest", label: "Chest" },
  { key: "upper_arm_left", label: "Upper Arm (L)" },
  { key: "upper_arm_right", label: "Upper Arm (R)" },
  { key: "thigh_left", label: "Thigh (L)" },
  { key: "thigh_right", label: "Thigh (R)" },
] as const;

type FieldKey =
  | "weight"
  | (typeof INCH_FIELDS)[number]["key"];

interface MeasurementFormProps {
  weekOf: string;
  existingData: BodyMeasurementResponse | null;
  onSave: (
    weekOf: string,
    data: Record<string, number | null>,
  ) => Promise<{
    success: boolean;
    warnings?: MeasurementValidationWarning[];
    error?: string;
  }>;
}

export function MeasurementForm({
  weekOf,
  existingData,
  onSave,
}: MeasurementFormProps) {
  const [values, setValues] = useState<Record<FieldKey, string>>(() =>
    buildInitialValues(existingData),
  );
  const [saving, setSaving] = useState(false);
  const [warnings, setWarnings] = useState<MeasurementValidationWarning[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [savedMessage, setSavedMessage] = useState(false);

  // Reset form when weekOf or existingData changes
  const dataKey = existingData?.id ?? "";
  const [prevKey, setPrevKey] = useState(`${weekOf}:${dataKey}`);
  if (`${weekOf}:${dataKey}` !== prevKey) {
    setPrevKey(`${weekOf}:${dataKey}`);
    setValues(buildInitialValues(existingData));
    setWarnings([]);
    setError(null);
    setSavedMessage(false);
  }

  const totalInches = useMemo(() => {
    let sum = 0;
    let hasAny = false;
    for (const field of INCH_FIELDS) {
      const v = parseFloat(values[field.key]);
      if (!isNaN(v) && v > 0) {
        sum += v;
        hasAny = true;
      }
    }
    return hasAny ? Math.round(sum * 10) / 10 : null;
  }, [values]);

  const clientWarnings = useMemo(() => {
    const w: { field: string; message: string }[] = [];
    for (const key of [
      "weight",
      ...INCH_FIELDS.map((f) => f.key),
    ] as FieldKey[]) {
      const v = parseFloat(values[key]);
      if (!isNaN(v) && v > 500) {
        w.push({
          field: key,
          message: "This seems unusually high. Please verify your entry.",
        });
      }
    }
    return w;
  }, [values]);

  const handleChange = useCallback((field: FieldKey, raw: string) => {
    setValues((prev) => ({ ...prev, [field]: raw }));
    setSavedMessage(false);
  }, []);

  const handleSave = async () => {
    setError(null);
    setWarnings([]);
    setSavedMessage(false);

    // Build payload: only include non-empty fields
    const payload: Record<string, number | null> = {};
    let hasZero = false;
    for (const key of [
      "weight",
      ...INCH_FIELDS.map((f) => f.key),
    ] as FieldKey[]) {
      const raw = values[key].trim();
      if (raw === "") continue;
      const v = parseFloat(raw);
      if (isNaN(v)) {
        setError(`Invalid value for ${fieldLabel(key)}`);
        return;
      }
      if (v === 0) {
        hasZero = true;
        setError(
          `${fieldLabel(key)} cannot be zero. Leave blank to skip.`,
        );
        return;
      }
      if (v < 0) {
        setError(`${fieldLabel(key)} must be a positive number.`);
        return;
      }
      payload[key] = v;
    }

    if (hasZero) return;

    if (Object.keys(payload).length === 0) {
      setError("Enter at least one measurement.");
      return;
    }

    setSaving(true);
    try {
      const result = await onSave(weekOf, payload);
      if (result.success) {
        setSavedMessage(true);
        if (result.warnings && result.warnings.length > 0) {
          setWarnings(result.warnings);
        }
      } else {
        setError(result.error ?? "Failed to save. Please try again.");
      }
    } catch {
      setError("Failed to save. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span>Log Measurements</span>
          {totalInches !== null && (
            <Badge variant="secondary" className="text-sm">
              Total: {totalInches} in
            </Badge>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Weight field */}
        <div className="space-y-2">
          <Label htmlFor="weight">Weight (lbs)</Label>
          <Input
            id="weight"
            type="number"
            step="0.1"
            min="0"
            placeholder="e.g. 165.5"
            value={values.weight}
            onChange={(e) => handleChange("weight", e.target.value)}
          />
        </div>

        {/* Measurement fields in grid */}
        <div className="space-y-2">
          <Label className="text-muted-foreground text-xs uppercase tracking-wider">
            Measurements (inches)
          </Label>
          <div className="grid grid-cols-2 gap-3">
            {INCH_FIELDS.map((field) => (
              <div key={field.key} className="space-y-1">
                <Label htmlFor={field.key} className="text-xs">
                  {field.label}
                </Label>
                <Input
                  id={field.key}
                  type="number"
                  step="0.1"
                  min="0"
                  placeholder="--"
                  value={values[field.key]}
                  onChange={(e) =>
                    handleChange(field.key, e.target.value)
                  }
                />
              </div>
            ))}
          </div>
        </div>

        {/* Client-side warnings */}
        {clientWarnings.length > 0 && (
          <div className="rounded-md border border-yellow-200 bg-yellow-50 p-3 dark:border-yellow-900 dark:bg-yellow-950">
            {clientWarnings.map((w) => (
              <p
                key={w.field}
                className="flex items-center gap-2 text-sm text-yellow-800 dark:text-yellow-200"
              >
                <AlertTriangleIcon className="size-4 shrink-0" />
                {fieldLabel(w.field)}: {w.message}
              </p>
            ))}
          </div>
        )}

        {/* Server warnings */}
        {warnings.length > 0 && (
          <div className="rounded-md border border-yellow-200 bg-yellow-50 p-3 dark:border-yellow-900 dark:bg-yellow-950">
            {warnings.map((w, i) => (
              <p
                key={i}
                className="flex items-center gap-2 text-sm text-yellow-800 dark:text-yellow-200"
              >
                <AlertTriangleIcon className="size-4 shrink-0" />
                {fieldLabel(w.field)}: {w.message}
              </p>
            ))}
          </div>
        )}

        {/* Error */}
        {error && (
          <p className="text-sm text-destructive">{error}</p>
        )}

        {/* Success */}
        {savedMessage && !error && (
          <p className="text-sm text-green-600 dark:text-green-400">
            Measurements saved successfully.
          </p>
        )}

        {/* Save button */}
        <Button onClick={handleSave} disabled={saving} className="w-full">
          {saving ? (
            <Loader2Icon className="size-4 animate-spin" />
          ) : (
            <SaveIcon className="size-4" />
          )}
          {saving ? "Saving..." : "Save Measurements"}
        </Button>
      </CardContent>
    </Card>
  );
}

function buildInitialValues(
  data: BodyMeasurementResponse | null,
): Record<FieldKey, string> {
  return {
    weight: data?.weight != null ? String(data.weight) : "",
    bust: data?.bust != null ? String(data.bust) : "",
    waist: data?.waist != null ? String(data.waist) : "",
    hips: data?.hips != null ? String(data.hips) : "",
    chest: data?.chest != null ? String(data.chest) : "",
    upper_arm_left:
      data?.upper_arm_left != null ? String(data.upper_arm_left) : "",
    upper_arm_right:
      data?.upper_arm_right != null ? String(data.upper_arm_right) : "",
    thigh_left: data?.thigh_left != null ? String(data.thigh_left) : "",
    thigh_right: data?.thigh_right != null ? String(data.thigh_right) : "",
  };
}

function fieldLabel(key: string): string {
  const labels: Record<string, string> = {
    weight: "Weight",
    bust: "Bust",
    waist: "Waist",
    hips: "Hips",
    chest: "Chest",
    upper_arm_left: "Upper Arm (L)",
    upper_arm_right: "Upper Arm (R)",
    thigh_left: "Thigh (L)",
    thigh_right: "Thigh (R)",
  };
  return labels[key] ?? key;
}
