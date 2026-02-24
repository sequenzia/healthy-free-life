"use client";

import Link from "next/link";
import {
  Lock,
  Play,
  Eye,
  CheckCircle2,
  Calendar,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export interface ModuleCardData {
  id: string;
  title: string;
  description: string | null;
  phase: "prepare" | "reboot";
  isUnlocked: boolean;
  unlockDate: string | null;
  hasVideo: boolean;
  viewedAt: string | null;
  completedAt: string | null;
}

type ModuleStatus = "locked" | "unlocked" | "viewed" | "completed";

function getModuleStatus(module: ModuleCardData): ModuleStatus {
  if (!module.isUnlocked) return "locked";
  if (module.completedAt) return "completed";
  if (module.viewedAt) return "viewed";
  return "unlocked";
}

const statusConfig: Record<
  ModuleStatus,
  { label: string; variant: "default" | "secondary" | "outline" | "destructive"; icon: React.ComponentType<{ className?: string }> }
> = {
  locked: { label: "Locked", variant: "secondary", icon: Lock },
  unlocked: { label: "New", variant: "default", icon: Play },
  viewed: { label: "In Progress", variant: "outline", icon: Eye },
  completed: { label: "Completed", variant: "secondary", icon: CheckCircle2 },
};

function formatUnlockDate(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function ModuleCard({ module }: { module: ModuleCardData }) {
  const status = getModuleStatus(module);
  const config = statusConfig[status];
  const StatusIcon = config.icon;
  const isLocked = status === "locked";
  const isCompleted = status === "completed";

  const cardContent = (
    <Card
      className={
        isLocked
          ? "opacity-60 transition-opacity"
          : "transition-shadow hover:shadow-md"
      }
    >
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between gap-2">
          <CardTitle className="text-base leading-snug">{module.title}</CardTitle>
          <Badge
            variant={config.variant}
            className={
              isCompleted
                ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400"
                : undefined
            }
          >
            <StatusIcon className="size-3" />
            {config.label}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="pt-0">
        {module.description && (
          <p className="line-clamp-2 text-sm text-muted-foreground">
            {module.description}
          </p>
        )}
        <div className="mt-3 flex items-center gap-3 text-xs text-muted-foreground">
          {module.hasVideo && (
            <span className="flex items-center gap-1">
              <Play className="size-3" aria-hidden="true" />
              Video
            </span>
          )}
          {isLocked && module.unlockDate && (
            <span className="flex items-center gap-1">
              <Calendar className="size-3" aria-hidden="true" />
              Unlocks {formatUnlockDate(module.unlockDate)}
            </span>
          )}
        </div>
      </CardContent>
    </Card>
  );

  if (isLocked) {
    return <div aria-label={`${module.title} - locked`}>{cardContent}</div>;
  }

  return (
    <Link
      href={`/course/${module.id}`}
      className="block rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      aria-label={`${module.title} - ${config.label}`}
    >
      {cardContent}
    </Link>
  );
}
