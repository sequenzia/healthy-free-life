"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  Bell,
  BellOff,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  Filter,
  Loader2,
  TrendingDown,
  UserX,
  AlertTriangle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type AlertSubtype = "inactive" | "hec_decline" | "stuck_scenario" | "unknown";

interface AdminAlert {
  id: string;
  userId: string;
  title: string;
  body: string;
  isRead: boolean;
  createdAt: string;
  subtype: AlertSubtype;
  affectedUserId: string | null;
  affectedUserName: string | null;
  affectedUserStatus: "invited" | "active" | "inactive" | null;
}

type SubtypeFilter = "all" | "inactive" | "hec_decline" | "stuck_scenario";

const SUBTYPE_LABELS: Record<SubtypeFilter, string> = {
  all: "All Types",
  inactive: "Inactive (7+ days)",
  hec_decline: "HEC Decline",
  stuck_scenario: "Stuck Scenario",
};

const SUBTYPE_ICONS: Record<AlertSubtype, React.ReactNode> = {
  inactive: <Clock className="size-4 text-amber-500" />,
  hec_decline: <TrendingDown className="size-4 text-red-500" />,
  stuck_scenario: <AlertTriangle className="size-4 text-orange-500" />,
  unknown: <Bell className="size-4 text-muted-foreground" />,
};

const SUBTYPE_BADGE_VARIANT: Record<AlertSubtype, "default" | "secondary" | "destructive" | "outline"> = {
  inactive: "secondary",
  hec_decline: "destructive",
  stuck_scenario: "default",
  unknown: "outline",
};

export default function AdminAlertsPage() {
  const router = useRouter();

  // Alerts list state
  const [alerts, setAlerts] = useState<AdminAlert[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [pageSize] = useState(20);
  const [isLoading, setIsLoading] = useState(true);
  const [subtypeFilter, setSubtypeFilter] = useState<SubtypeFilter>("all");
  const [includeRead, setIncludeRead] = useState(true);

  // Dismissal state
  const [isDismissing, setIsDismissing] = useState<string | null>(null);
  const [isDismissingAll, setIsDismissingAll] = useState(false);

  // Message state
  const [message, setMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Fetch alerts
  const fetchAlerts = useCallback(async () => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        pageSize: pageSize.toString(),
        subtype: subtypeFilter,
        includeRead: includeRead.toString(),
      });

      const res = await fetch(`/api/admin/alerts?${params.toString()}`);
      const data = await res.json();

      if (!res.ok) {
        setMessage({ type: "error", text: data.error ?? "Failed to load alerts" });
        return;
      }

      setAlerts(data.alerts ?? []);
      setTotal(data.total ?? 0);
      setTotalPages(data.totalPages ?? 1);
    } catch {
      setMessage({ type: "error", text: "Failed to load alerts" });
    } finally {
      setIsLoading(false);
    }
  }, [page, pageSize, subtypeFilter, includeRead]);

  useEffect(() => {
    fetchAlerts();
  }, [fetchAlerts]);

  // Dismiss single alert
  async function handleDismiss(alertId: string) {
    setIsDismissing(alertId);
    setMessage(null);

    try {
      const res = await fetch("/api/admin/alerts", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ alertId }),
      });

      if (!res.ok) {
        const data = await res.json();
        setMessage({ type: "error", text: data.error ?? "Failed to dismiss alert" });
        return;
      }

      // Optimistic update
      setAlerts((prev) =>
        prev.map((a) => (a.id === alertId ? { ...a, isRead: true } : a)),
      );
      setMessage({ type: "success", text: "Alert dismissed" });
    } catch {
      setMessage({ type: "error", text: "Failed to dismiss alert" });
    } finally {
      setIsDismissing(null);
    }
  }

  // Dismiss all alerts
  async function handleDismissAll() {
    setIsDismissingAll(true);
    setMessage(null);

    try {
      const res = await fetch("/api/admin/alerts", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "dismiss_all" }),
      });

      const data = await res.json();

      if (!res.ok) {
        setMessage({ type: "error", text: data.error ?? "Failed to dismiss alerts" });
        return;
      }

      setMessage({
        type: "success",
        text: `${data.dismissed} alert${data.dismissed !== 1 ? "s" : ""} dismissed`,
      });
      fetchAlerts();
    } catch {
      setMessage({ type: "error", text: "Failed to dismiss alerts" });
    } finally {
      setIsDismissingAll(false);
    }
  }

  // Navigate to user profile
  function navigateToUser(userId: string) {
    router.push(`/admin/users?userId=${userId}`);
  }

  const unreadCount = alerts.filter((a) => !a.isRead).length;
  const hasUnread = unreadCount > 0 || (!includeRead && total > 0);

  function formatDate(dateStr: string): string {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffHours < 1) return "Just now";
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  }

  function getSubtypeLabel(subtype: AlertSubtype): string {
    switch (subtype) {
      case "inactive":
        return "Inactive";
      case "hec_decline":
        return "HEC Decline";
      case "stuck_scenario":
        return "Stuck Scenario";
      default:
        return "Alert";
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Alerts</h1>
          <p className="mt-1 text-muted-foreground">
            Review automated alerts for at-risk users and system notifications.
          </p>
        </div>
        {hasUnread && (
          <Button
            variant="outline"
            onClick={handleDismissAll}
            disabled={isDismissingAll}
          >
            {isDismissingAll ? (
              <Loader2 className="mr-2 size-4 animate-spin" />
            ) : (
              <BellOff className="mr-2 size-4" />
            )}
            Dismiss All
          </Button>
        )}
      </div>

      {/* Status message */}
      {message && (
        <div
          className={`rounded-md border px-4 py-3 text-sm ${
            message.type === "success"
              ? "border-green-200 bg-green-50 text-green-800 dark:border-green-900 dark:bg-green-900/20 dark:text-green-400"
              : "border-destructive/50 bg-destructive/10 text-destructive"
          }`}
          role="alert"
        >
          {message.text}
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2">
          <Filter className="size-4 text-muted-foreground" />
          <Select
            value={subtypeFilter}
            onValueChange={(v) => {
              setSubtypeFilter(v as SubtypeFilter);
              setPage(1);
            }}
          >
            <SelectTrigger className="w-[200px]">
              <SelectValue placeholder="Filter by type" />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(SUBTYPE_LABELS).map(([value, label]) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex rounded-lg border border-border p-1">
          <button
            type="button"
            onClick={() => {
              setIncludeRead(true);
              setPage(1);
            }}
            className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
              includeRead
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            All
          </button>
          <button
            type="button"
            onClick={() => {
              setIncludeRead(false);
              setPage(1);
            }}
            className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
              !includeRead
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Unread Only
          </button>
        </div>

        <span className="text-sm text-muted-foreground">
          {total} alert{total !== 1 ? "s" : ""}
        </span>
      </div>

      {/* Alerts list */}
      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="size-6 animate-spin text-muted-foreground" />
        </div>
      ) : alerts.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <CheckCircle2 className="mb-3 size-12 text-green-500" />
          <h3 className="text-lg font-semibold">All Clear</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            {subtypeFilter !== "all" || !includeRead
              ? "No alerts matching your current filters."
              : "No automated alerts at this time. All users are on track."}
          </p>
        </div>
      ) : (
        <>
          <div className="space-y-3">
            {alerts.map((alert) => (
              <div
                key={alert.id}
                className={`rounded-lg border p-4 transition-colors ${
                  alert.isRead
                    ? "border-border bg-muted/30"
                    : "border-primary/20 bg-card shadow-sm"
                }`}
              >
                <div className="flex items-start gap-4">
                  {/* Icon */}
                  <div className="mt-0.5 shrink-0">
                    {SUBTYPE_ICONS[alert.subtype]}
                  </div>

                  {/* Content */}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <h3
                        className={`text-sm font-semibold ${
                          alert.isRead ? "text-muted-foreground" : "text-foreground"
                        }`}
                      >
                        {alert.title}
                      </h3>
                      <Badge variant={SUBTYPE_BADGE_VARIANT[alert.subtype]}>
                        {getSubtypeLabel(alert.subtype)}
                      </Badge>
                      {!alert.isRead && (
                        <span className="size-2 rounded-full bg-primary" />
                      )}
                      {alert.affectedUserStatus === "inactive" && (
                        <Badge variant="outline" className="text-xs">
                          <UserX className="mr-1 size-3" />
                          Deactivated
                        </Badge>
                      )}
                    </div>

                    <p
                      className={`mt-1 text-sm ${
                        alert.isRead ? "text-muted-foreground" : "text-foreground/80"
                      }`}
                    >
                      {alert.body}
                    </p>

                    <div className="mt-2 flex items-center gap-3 text-xs text-muted-foreground">
                      <span>{formatDate(alert.createdAt)}</span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex shrink-0 items-center gap-2">
                    {alert.affectedUserId && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => navigateToUser(alert.affectedUserId!)}
                        title="View user profile"
                      >
                        <ExternalLink className="mr-1 size-3.5" />
                        View User
                      </Button>
                    )}
                    {!alert.isRead && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDismiss(alert.id)}
                        disabled={isDismissing === alert.id}
                        title="Dismiss alert"
                      >
                        {isDismissing === alert.id ? (
                          <Loader2 className="size-4 animate-spin" />
                        ) : (
                          <BellOff className="size-4" />
                        )}
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">
                Page {page} of {totalPages} ({total} total)
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                >
                  <ChevronLeft className="mr-1 size-4" />
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                  <ChevronRight className="ml-1 size-4" />
                </Button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
