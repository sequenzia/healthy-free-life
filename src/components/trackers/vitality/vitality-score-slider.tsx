"use client";

import { Slider } from "@/components/ui/slider";
import { cn } from "@/lib/utils";

interface VitalityScoreSliderProps {
  label: string;
  description: string;
  lowLabel: string;
  highLabel: string;
  value: number;
  onChange: (value: number) => void;
  disabled?: boolean;
  /** When true, the color scale is inverted: low values show green (pain-free), high values show red */
  invertColor?: boolean;
}

export function VitalityScoreSlider({
  label,
  description,
  lowLabel,
  highLabel,
  value,
  onChange,
  disabled = false,
  invertColor = false,
}: VitalityScoreSliderProps) {
  const effectiveValue = invertColor ? 11 - value : value;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <span className="text-sm font-medium">{label}</span>
          <p className="text-xs text-muted-foreground">{description}</p>
        </div>
        <span
          className={cn(
            "flex size-10 items-center justify-center rounded-lg text-lg font-bold",
            effectiveValue <= 3
              ? "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400"
              : effectiveValue <= 6
                ? "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400"
                : "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
          )}
        >
          {value}
        </span>
      </div>
      <Slider
        min={1}
        max={10}
        step={1}
        value={[value]}
        onValueChange={([v]) => onChange(v)}
        disabled={disabled}
        aria-label={`${label} score`}
      />
      <div className="flex justify-between text-xs text-muted-foreground">
        <span>{lowLabel}</span>
        <span>{highLabel}</span>
      </div>
    </div>
  );
}
