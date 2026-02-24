"use client";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface VitalityStatusBadgeProps {
  total: number;
  className?: string;
}

function getStatusInfo(total: number): {
  label: string;
  colorClass: string;
} {
  if (total >= 42) {
    return {
      label: "Thriving",
      colorClass:
        "bg-green-100 text-green-800 border-green-200 dark:bg-green-900/30 dark:text-green-400 dark:border-green-800",
    };
  }
  if (total >= 30) {
    return {
      label: "Balanced",
      colorClass:
        "bg-yellow-100 text-yellow-800 border-yellow-200 dark:bg-yellow-900/30 dark:text-yellow-400 dark:border-yellow-800",
    };
  }
  return {
    label: "Needs Attention",
    colorClass:
      "bg-red-100 text-red-800 border-red-200 dark:bg-red-900/30 dark:text-red-400 dark:border-red-800",
  };
}

export function VitalityStatusBadge({
  total,
  className,
}: VitalityStatusBadgeProps) {
  const { label, colorClass } = getStatusInfo(total);

  return (
    <Badge variant="outline" className={cn(colorClass, className)}>
      {label}
    </Badge>
  );
}
