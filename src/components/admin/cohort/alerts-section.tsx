"use client";

import { AlertTriangle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface Alert {
  userId: string;
  userName: string;
  type: string;
  message: string;
  createdAt: string;
}

interface AlertsSectionProps {
  alerts: Alert[];
}

function formatRelativeTime(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffHours / 24);

  if (diffDays > 0) {
    return `${diffDays}d ago`;
  }
  if (diffHours > 0) {
    return `${diffHours}h ago`;
  }
  return "Just now";
}

export function AlertsSection({ alerts }: AlertsSectionProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <AlertTriangle className="size-4 text-destructive" />
          Active Alerts
          {alerts.length > 0 && (
            <Badge variant="destructive" className="ml-1">
              {alerts.length}
            </Badge>
          )}
        </CardTitle>
        <CardDescription>
          Unread alert notifications for cohort users
        </CardDescription>
      </CardHeader>
      <CardContent>
        {alerts.length === 0 ? (
          <div className="flex items-center justify-center py-8" role="status">
            <p className="text-sm text-muted-foreground">
              No active alerts. All users are on track.
            </p>
          </div>
        ) : (
          <div className="space-y-3 max-h-[400px] overflow-y-auto">
            {alerts.map((alert, index) => (
              <div
                key={`${alert.userId}-${index}`}
                className="flex items-start gap-3 rounded-lg border p-3"
              >
                <AlertTriangle className="mt-0.5 size-4 shrink-0 text-destructive" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <a
                      href={`/admin/users?search=${encodeURIComponent(alert.userName)}`}
                      className="text-sm font-medium hover:underline"
                    >
                      {alert.userName}
                    </a>
                    <span className="text-xs text-muted-foreground">
                      {formatRelativeTime(alert.createdAt)}
                    </span>
                  </div>
                  <p className="mt-0.5 text-sm text-muted-foreground">
                    {alert.message}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
