"use client";

import { useState } from "react";
import { Loader2, AlertCircle } from "lucide-react";

import { ProfileInfo } from "./profile-info";
import { EatingPlanSelector } from "./eating-plan-selector";
import { NotificationPreferences } from "./notification-preferences";

type EatingPlan = "3_2_1" | "4_2_2" | "3_3";

interface UserProfile {
  id: string;
  name: string;
  email: string;
  eatingPlan: EatingPlan;
  enrolledAt: string | null;
  status: string;
  cohortId: string | null;
  createdAt: string;
}

interface ProfilePageClientProps {
  initialUser: UserProfile;
  initialPreferences: {
    emailReminders: boolean;
    reminderDay: string;
    reminderTime: string;
  };
}

async function updateProfile(data: Record<string, unknown>): Promise<UserProfile> {
  const response = await fetch("/api/profile", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({ error: "Unknown error" }));
    throw new Error(err.error || "Failed to save");
  }

  const result = await response.json();
  return result.user;
}

export function ProfilePageClient({
  initialUser,
  initialPreferences,
}: ProfilePageClientProps) {
  const [user, setUser] = useState(initialUser);
  const [globalError, setGlobalError] = useState<string | null>(null);

  async function handleNameSave(name: string) {
    setGlobalError(null);
    const updated = await updateProfile({ name });
    setUser((prev) => ({ ...prev, ...updated }));
  }

  async function handlePlanChange(plan: EatingPlan) {
    setGlobalError(null);
    const updated = await updateProfile({ eatingPlan: plan });
    setUser((prev) => ({ ...prev, ...updated }));
  }

  async function handleNotificationSave(preferences: {
    emailReminders: boolean;
    reminderDay: string;
    reminderTime: string;
  }) {
    setGlobalError(null);
    await updateProfile(preferences);
  }

  if (!user) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {globalError && (
        <div className="flex items-center gap-2 rounded-lg border border-destructive/50 bg-destructive/10 p-4 text-destructive">
          <AlertCircle className="size-4 shrink-0" />
          <p className="text-sm">{globalError}</p>
        </div>
      )}

      <ProfileInfo
        name={user.name}
        email={user.email}
        enrolledAt={user.enrolledAt}
        status={user.status}
        onNameSave={handleNameSave}
      />

      <EatingPlanSelector
        currentPlan={user.eatingPlan}
        onPlanChange={handlePlanChange}
      />

      <NotificationPreferences
        emailReminders={initialPreferences.emailReminders}
        reminderDay={initialPreferences.reminderDay}
        reminderTime={initialPreferences.reminderTime}
        onSave={handleNotificationSave}
      />
    </div>
  );
}
