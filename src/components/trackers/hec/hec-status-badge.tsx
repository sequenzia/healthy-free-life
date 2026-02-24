"use client";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface HecStatusBadgeProps {
  total: number;
  className?: string;
}

function getStatusInfo(total: number): {
  label: string;
  variant: "default" | "secondary" | "destructive";
  colorClass: string;
} {
  if (total >= 21) {
    return {
      label: "Great",
      variant: "default",
      colorClass:
        "bg-green-100 text-green-800 border-green-200 dark:bg-green-900/30 dark:text-green-400 dark:border-green-800",
    };
  }
  if (total >= 15) {
    return {
      label: "Good",
      variant: "secondary",
      colorClass:
        "bg-yellow-100 text-yellow-800 border-yellow-200 dark:bg-yellow-900/30 dark:text-yellow-400 dark:border-yellow-800",
    };
  }
  return {
    label: "Out of Check",
    variant: "destructive",
    colorClass:
      "bg-red-100 text-red-800 border-red-200 dark:bg-red-900/30 dark:text-red-400 dark:border-red-800",
  };
}

export function HecStatusBadge({ total, className }: HecStatusBadgeProps) {
  const { label, colorClass } = getStatusInfo(total);

  return (
    <Badge variant="outline" className={cn(colorClass, className)}>
      {label}
    </Badge>
  );
}
