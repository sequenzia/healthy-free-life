"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Bell,
  BookOpen,
  ChevronRight,
  Clock,
  Loader2,
  Mail,
  Send,
  Shield,
  User,
  UserX,
  Activity,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

import { HecTrendCard } from "@/components/dashboard/hec-trend-card";
import { MeasurementTrendCard } from "@/components/dashboard/measurement-trend-card";
import { VitalityRadarCard } from "@/components/dashboard/vitality-radar-card";
import { VitalityTrendCard } from "@/components/dashboard/vitality-trend-card";
import { MealComplianceCalendar } from "@/components/dashboard/meal-compliance-calendar";
import { AimScenarioBadge } from "@/components/dashboard/aim-scenario-badge";
import { WeekSummaryCard } from "@/components/dashboard/week-summary-card";

import type { DashboardData } from "@/lib/tracking/dashboard";
import type { CourseProgress, ModuleWithStatus } from "@/lib/course";
import type { UserProfile } from "@/lib/admin";

interface TimelineEvent {
  type: "assessment" | "measurement" | "meal" | "notification";
  date: string;
  summary: string;
}

interface AdminUserData {
  profile: UserProfile;
  dashboard: DashboardData;
  courseProgress: CourseProgress;
  courseModules: ModuleWithStatus[];
  timeline: TimelineEvent[];
}

function StatusBadge({ status }: { status: string }) {
  const variants: Record<
    string,
    "default" | "secondary" | "destructive" | "outline"
  > = {
    active: "default",
    invited: "secondary",
    inactive: "destructive",
  };
  return (
    <Badge variant={variants[status] ?? "outline"}>
      {status.charAt(0).toUpperCase() + status.slice(1)}
    </Badge>
  );
}

function TimelineIcon({ type }: { type: TimelineEvent["type"] }) {
  switch (type) {
    case "assessment":
      return <Activity className="size-4 text-blue-500" />;
    case "measurement":
      return <User className="size-4 text-green-500" />;
    case "meal":
      return <Clock className="size-4 text-orange-500" />;
    case "notification":
      return <Bell className="size-4 text-purple-500" />;
  }
}

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function formatDateShort(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export default function AdminUserProfilePage() {
  const params = useParams();
  const router = useRouter();
  const userId = params.id as string;

  const [data, setData] = useState<AdminUserData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Notification dialog
  const [showNotifyDialog, setShowNotifyDialog] = useState(false);
  const [notifyTitle, setNotifyTitle] = useState("");
  const [notifyBody, setNotifyBody] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [message, setMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const fetchUserData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/users/${userId}`);
      if (!res.ok) {
        const errData = await res.json().catch(() => null);
        throw new Error(
          errData?.error?.message ?? errData?.error ?? "Failed to load user",
        );
      }
      const json = await res.json();
      setData(json);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load user data",
      );
    } finally {
      setIsLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    fetchUserData();
  }, [fetchUserData]);

  async function handleSendNotification(e: React.FormEvent) {
    e.preventDefault();
    setIsSending(true);
    setMessage(null);

    try {
      const res = await fetch(`/api/admin/users/${userId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "send_notification",
          title: notifyTitle,
          body: notifyBody,
        }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => null);
        throw new Error(errData?.error ?? "Failed to send notification");
      }

      setMessage({ type: "success", text: "Notification sent successfully" });
      setNotifyTitle("");
      setNotifyBody("");
      setShowNotifyDialog(false);
      fetchUserData();
    } catch (err) {
      setMessage({
        type: "error",
        text:
          err instanceof Error ? err.message : "Failed to send notification",
      });
    } finally {
      setIsSending(false);
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-24" role="status">
        <Loader2 className="size-8 animate-spin text-muted-foreground" />
        <span className="sr-only">Loading user profile...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-4">
        <Button variant="ghost" size="sm" asChild>
          <Link href="/admin/users">
            <ArrowLeft className="mr-2 size-4" />
            Back to Users
          </Link>
        </Button>
        <div
          className="flex flex-col items-center justify-center py-24 gap-4"
          role="alert"
        >
          <UserX className="size-12 text-muted-foreground" />
          <p className="text-sm text-destructive">{error}</p>
          <Button variant="outline" onClick={() => router.push("/admin/users")}>
            Return to User List
          </Button>
        </div>
      </div>
    );
  }

  if (!data) return null;

  const { profile, dashboard, courseProgress, courseModules, timeline } = data;

  return (
    <div className="space-y-6">
      {/* Back link */}
      <Button variant="ghost" size="sm" asChild>
        <Link href="/admin/users">
          <ArrowLeft className="mr-2 size-4" />
          Back to Users
        </Link>
      </Button>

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

      {/* User Info Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-4">
          <div className="flex size-16 items-center justify-center rounded-full bg-muted text-2xl font-bold text-muted-foreground">
            {profile.name?.charAt(0).toUpperCase() ?? "?"}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight">
                {profile.name}
              </h1>
              <StatusBadge status={profile.status} />
              {profile.role === "admin" && (
                <Badge variant="outline" className="gap-1">
                  <Shield className="size-3" />
                  Admin
                </Badge>
              )}
            </div>
            <p className="mt-1 text-sm text-muted-foreground flex items-center gap-1">
              <Mail className="size-3" />
              {profile.email}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
              {profile.cohortName && (
                <span className="rounded bg-muted px-2 py-0.5">
                  {profile.cohortName}
                </span>
              )}
              {profile.eatingPlan && (
                <span>Plan: {profile.eatingPlan.replace(/_/g, "-")}</span>
              )}
              {profile.enrolledAt && (
                <span>Enrolled: {formatDateShort(profile.enrolledAt)}</span>
              )}
              <span>Joined: {formatDateShort(profile.createdAt)}</span>
            </div>
          </div>
        </div>

        {/* Admin Actions */}
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setNotifyTitle("");
              setNotifyBody("");
              setShowNotifyDialog(true);
            }}
          >
            <Send className="mr-2 size-4" />
            Send Notification
          </Button>
        </div>
      </div>

      {/* AIM Scenario Badge */}
      {dashboard.current_scenario && (
        <AimScenarioBadge scenario={dashboard.current_scenario} />
      )}

      {/* Main Content Tabs */}
      <Tabs defaultValue="dashboard">
        <TabsList>
          <TabsTrigger value="dashboard">Dashboard</TabsTrigger>
          <TabsTrigger value="timeline">Timeline</TabsTrigger>
          <TabsTrigger value="course">Course Progress</TabsTrigger>
        </TabsList>

        {/* Dashboard Tab */}
        <TabsContent value="dashboard" className="space-y-6 mt-6">
          {/* Summary + Compliance */}
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            <WeekSummaryCard
              latestAssessment={dashboard.latest_assessment}
              mealCompliance={dashboard.meal_compliance}
              currentScenario={dashboard.current_scenario}
              hecTrend={dashboard.hec_trend}
              measurementTrend={dashboard.measurement_trend}
            />
            <AimScenarioBadge scenario={dashboard.current_scenario} />
            <MealComplianceCalendar data={dashboard.meal_compliance} />
          </div>

          {/* Charts */}
          <div className="grid gap-6 lg:grid-cols-2">
            <HecTrendCard data={dashboard.hec_trend} />
            <MeasurementTrendCard data={dashboard.measurement_trend} />
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <VitalityRadarCard data={dashboard.vitality_latest} />
            <VitalityTrendCard data={dashboard.vitality_trend} />
          </div>
        </TabsContent>

        {/* Timeline Tab */}
        <TabsContent value="timeline" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Tracking Timeline</CardTitle>
              <CardDescription>
                Recent tracking activity for {profile.name}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {timeline.length === 0 ? (
                <div
                  className="flex flex-col items-center justify-center py-12 text-center"
                  role="status"
                >
                  <Clock className="mb-3 size-10 text-muted-foreground" />
                  <p className="text-sm text-muted-foreground">
                    No tracking activity yet.
                  </p>
                </div>
              ) : (
                <div className="space-y-0">
                  {timeline.map((event, i) => (
                    <div
                      key={`${event.type}-${event.date}-${i}`}
                      className="flex items-start gap-3 border-l-2 border-muted pb-4 pl-4 last:border-l-0 last:pb-0"
                    >
                      <div className="mt-0.5">
                        <TimelineIcon type={event.type} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm">{event.summary}</p>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {formatDate(event.date)}
                        </p>
                      </div>
                      <Badge variant="outline" className="text-xs shrink-0">
                        {event.type}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Course Progress Tab */}
        <TabsContent value="course" className="space-y-6 mt-6">
          {/* Progress Summary */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BookOpen className="size-5" />
                Course Progress
              </CardTitle>
              <CardDescription>
                Overall module completion for {profile.name}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {courseProgress.totalModules === 0 ? (
                <div
                  className="flex flex-col items-center justify-center py-8 text-center"
                  role="status"
                >
                  <BookOpen className="mb-3 size-10 text-muted-foreground" />
                  <p className="text-sm text-muted-foreground">
                    No modules available yet.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Progress bar */}
                  <div>
                    <div className="flex items-center justify-between text-sm mb-2">
                      <span className="font-medium">
                        {courseProgress.completionPercentage}% Complete
                      </span>
                      <span className="text-muted-foreground">
                        {courseProgress.completedModules} /{" "}
                        {courseProgress.totalModules} modules
                      </span>
                    </div>
                    <div className="h-3 w-full rounded-full bg-muted overflow-hidden">
                      <div
                        className="h-full rounded-full bg-primary transition-all duration-500"
                        style={{
                          width: `${courseProgress.completionPercentage}%`,
                        }}
                      />
                    </div>
                  </div>

                  {/* Stats grid */}
                  <div className="grid grid-cols-3 gap-4 text-center">
                    <div className="rounded-lg border p-3">
                      <p className="text-2xl font-bold">
                        {courseProgress.totalModules}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Available
                      </p>
                    </div>
                    <div className="rounded-lg border p-3">
                      <p className="text-2xl font-bold">
                        {courseProgress.viewedModules}
                      </p>
                      <p className="text-xs text-muted-foreground">Viewed</p>
                    </div>
                    <div className="rounded-lg border p-3">
                      <p className="text-2xl font-bold">
                        {courseProgress.completedModules}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Completed
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Module List */}
          {courseModules.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Module Details</CardTitle>
                <CardDescription>
                  Individual module status and progress
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {courseModules.map((mod) => (
                    <div
                      key={mod.id}
                      className="flex items-center gap-3 rounded-lg border p-3"
                    >
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-medium truncate">
                            {mod.title}
                          </p>
                          <Badge
                            variant="outline"
                            className="text-xs shrink-0"
                          >
                            {mod.phase}
                          </Badge>
                          {!mod.isPublished && (
                            <Badge variant="secondary" className="text-xs">
                              Unpublished
                            </Badge>
                          )}
                        </div>
                        {mod.description && (
                          <p className="mt-0.5 text-xs text-muted-foreground truncate">
                            {mod.description}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {!mod.isUnlocked ? (
                          <Badge variant="secondary" className="text-xs">
                            Locked
                          </Badge>
                        ) : mod.completedAt ? (
                          <Badge className="text-xs bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400 border-green-200 dark:border-green-800">
                            Completed
                          </Badge>
                        ) : mod.viewedAt ? (
                          <Badge className="text-xs bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400 border-yellow-200 dark:border-yellow-800">
                            Viewed
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="text-xs">
                            Not started
                          </Badge>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>

      {/* Send Notification Dialog */}
      <Dialog
        open={showNotifyDialog}
        onOpenChange={(open) => {
          setShowNotifyDialog(open);
          if (!open) {
            setNotifyTitle("");
            setNotifyBody("");
          }
        }}
      >
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Send Notification</DialogTitle>
            <DialogDescription>
              Send a notification to {profile.name}. This will appear in their
              notification inbox.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSendNotification} className="space-y-4">
            <div>
              <label
                htmlFor="notify-title"
                className="mb-1.5 block text-sm font-medium"
              >
                Title
              </label>
              <Input
                id="notify-title"
                value={notifyTitle}
                onChange={(e) => setNotifyTitle(e.target.value)}
                placeholder="Notification title..."
                required
              />
            </div>
            <div>
              <label
                htmlFor="notify-body"
                className="mb-1.5 block text-sm font-medium"
              >
                Message
              </label>
              <Textarea
                id="notify-body"
                value={notifyBody}
                onChange={(e) => setNotifyBody(e.target.value)}
                placeholder="Write your message..."
                rows={4}
                required
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowNotifyDialog(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSending}>
                {isSending && (
                  <Loader2 className="mr-2 size-4 animate-spin" />
                )}
                Send Notification
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
