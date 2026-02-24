"use client";

import {
  Bell,
  BookOpen,
  Clock,
  MessageSquare,
  AlertTriangle,
  type LucideIcon,
} from "lucide-react";

import type { NotificationType } from "@/types/notification";

const typeIconMap: Record<NotificationType, LucideIcon> = {
  reminder: Clock,
  module_unlock: BookOpen,
  coach_message: MessageSquare,
  alert: AlertTriangle,
};

const typeColorMap: Record<NotificationType, string> = {
  reminder: "text-blue-500",
  module_unlock: "text-green-500",
  coach_message: "text-purple-500",
  alert: "text-amber-500",
};

export function NotificationTypeIcon({
  type,
  className,
}: {
  type: NotificationType;
  className?: string;
}) {
  const Icon = typeIconMap[type] ?? Bell;
  const colorClass = typeColorMap[type] ?? "text-muted-foreground";

  return <Icon className={`size-4 ${colorClass} ${className ?? ""}`} aria-hidden="true" />;
}
