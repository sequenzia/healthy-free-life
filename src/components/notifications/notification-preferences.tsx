"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import type { NotificationPreferences as Prefs } from "@/types/notification";

const DAYS_OF_WEEK = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

const HOURS = Array.from({ length: 24 }, (_, i) => i);

export function NotificationPreferences() {
  const [prefs, setPrefs] = useState<Prefs | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const fetchPreferences = useCallback(async () => {
    try {
      const response = await fetch("/api/notifications/preferences");
      if (response.ok) {
        const data = (await response.json()) as Prefs;
        setPrefs(data);
      }
    } catch {
      setError("Failed to load preferences");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPreferences();
  }, [fetchPreferences]);

  const savePreferences = async () => {
    if (!prefs) return;

    setIsSaving(true);
    setError(null);
    setSuccess(false);

    try {
      const response = await fetch("/api/notifications/preferences", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          emailReminders: prefs.emailReminders,
          weeklyReminderDay: prefs.weeklyReminderDay,
          weeklyReminderHour: prefs.weeklyReminderHour,
          weeklyReminderMinute: prefs.weeklyReminderMinute,
          timezone: prefs.timezone,
        }),
      });

      if (response.ok) {
        setSuccess(true);
        setTimeout(() => setSuccess(false), 3000);
      } else {
        const data = (await response.json()) as { error?: string };
        setError(data.error ?? "Failed to save preferences");
      }
    } catch {
      setError("Failed to save preferences");
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center py-8">
        <Loader2 className="size-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!prefs) {
    return (
      <p className="text-sm text-muted-foreground">
        Unable to load notification preferences.
      </p>
    );
  }

  function formatHour(hour: number): string {
    if (hour === 0) return "12:00 AM";
    if (hour === 12) return "12:00 PM";
    if (hour < 12) return `${hour}:00 AM`;
    return `${hour - 12}:00 PM`;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <Label htmlFor="email-reminders" className="text-sm font-medium">
            Email Reminders
          </Label>
          <p className="text-xs text-muted-foreground">
            Receive notification emails for reminders and updates
          </p>
        </div>
        <Switch
          id="email-reminders"
          checked={prefs.emailReminders}
          onCheckedChange={(checked) =>
            setPrefs({ ...prefs, emailReminders: checked })
          }
        />
      </div>

      <div className="space-y-3">
        <div>
          <Label className="text-sm font-medium">
            Weekly Assessment Reminder
          </Label>
          <p className="text-xs text-muted-foreground">
            Choose when to receive your weekly assessment reminder
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label htmlFor="reminder-day" className="text-xs text-muted-foreground">
              Day
            </Label>
            <select
              id="reminder-day"
              value={prefs.weeklyReminderDay}
              onChange={(e) =>
                setPrefs({
                  ...prefs,
                  weeklyReminderDay: parseInt(e.target.value, 10),
                })
              }
              className="mt-1 block w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/50"
            >
              {DAYS_OF_WEEK.map((day, idx) => (
                <option key={day} value={idx}>
                  {day}
                </option>
              ))}
            </select>
          </div>

          <div>
            <Label htmlFor="reminder-hour" className="text-xs text-muted-foreground">
              Time
            </Label>
            <select
              id="reminder-hour"
              value={prefs.weeklyReminderHour}
              onChange={(e) =>
                setPrefs({
                  ...prefs,
                  weeklyReminderHour: parseInt(e.target.value, 10),
                })
              }
              className="mt-1 block w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/50"
            >
              {HOURS.map((hour) => (
                <option key={hour} value={hour}>
                  {formatHour(hour)}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {error && (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      )}

      {success && (
        <p className="text-sm text-green-600" role="status">
          Preferences saved successfully
        </p>
      )}

      <Button
        onClick={savePreferences}
        disabled={isSaving}
        size="sm"
      >
        {isSaving && (
          <Loader2 className="mr-1 size-3 animate-spin" aria-hidden="true" />
        )}
        Save Preferences
      </Button>
    </div>
  );
}
