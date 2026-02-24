"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const DAYS_OF_WEEK = [
  { value: "0", label: "Sunday" },
  { value: "1", label: "Monday" },
  { value: "2", label: "Tuesday" },
  { value: "3", label: "Wednesday" },
  { value: "4", label: "Thursday" },
  { value: "5", label: "Friday" },
  { value: "6", label: "Saturday" },
];

const REMINDER_TIMES = [
  { value: "06:00", label: "6:00 AM" },
  { value: "07:00", label: "7:00 AM" },
  { value: "08:00", label: "8:00 AM" },
  { value: "09:00", label: "9:00 AM" },
  { value: "10:00", label: "10:00 AM" },
  { value: "12:00", label: "12:00 PM" },
  { value: "14:00", label: "2:00 PM" },
  { value: "16:00", label: "4:00 PM" },
  { value: "18:00", label: "6:00 PM" },
  { value: "20:00", label: "8:00 PM" },
];

interface NotificationPreferencesProps {
  emailReminders: boolean;
  reminderDay: string;
  reminderTime: string;
  onSave: (preferences: {
    emailReminders: boolean;
    reminderDay: string;
    reminderTime: string;
  }) => Promise<void>;
}

export function NotificationPreferences({
  emailReminders: initialEmailReminders,
  reminderDay: initialReminderDay,
  reminderTime: initialReminderTime,
  onSave,
}: NotificationPreferencesProps) {
  const [emailReminders, setEmailReminders] = useState(initialEmailReminders);
  const [reminderDay, setReminderDay] = useState(initialReminderDay);
  const [reminderTime, setReminderTime] = useState(initialReminderTime);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleToggle(checked: boolean) {
    const prev = emailReminders;
    setEmailReminders(checked);
    setIsSaving(true);
    setError(null);

    try {
      await onSave({ emailReminders: checked, reminderDay, reminderTime });
    } catch {
      setEmailReminders(prev);
      setError("Failed to save preferences. Please try again.");
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDayChange(value: string) {
    const prev = reminderDay;
    setReminderDay(value);
    setIsSaving(true);
    setError(null);

    try {
      await onSave({ emailReminders, reminderDay: value, reminderTime });
    } catch {
      setReminderDay(prev);
      setError("Failed to save preferences. Please try again.");
    } finally {
      setIsSaving(false);
    }
  }

  async function handleTimeChange(value: string) {
    const prev = reminderTime;
    setReminderTime(value);
    setIsSaving(true);
    setError(null);

    try {
      await onSave({ emailReminders, reminderDay, reminderTime: value });
    } catch {
      setReminderTime(prev);
      setError("Failed to save preferences. Please try again.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <CardTitle>Notification Preferences</CardTitle>
          {isSaving && (
            <Loader2
              className="size-4 animate-spin text-muted-foreground"
              data-testid="notification-saving"
            />
          )}
        </div>
        <CardDescription>
          Configure how and when you receive reminders about your weekly
          assessment.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="space-y-0.5">
            <Label htmlFor="email-reminders">Email Reminders</Label>
            <p className="text-sm text-muted-foreground">
              Receive email reminders for your weekly assessment.
            </p>
          </div>
          <Switch
            id="email-reminders"
            checked={emailReminders}
            onCheckedChange={handleToggle}
            disabled={isSaving}
            data-testid="email-reminders-toggle"
          />
        </div>

        {emailReminders && (
          <div className="space-y-4 rounded-lg border p-4">
            <div className="space-y-2">
              <Label htmlFor="reminder-day">Reminder Day</Label>
              <Select
                value={reminderDay}
                onValueChange={handleDayChange}
                disabled={isSaving}
              >
                <SelectTrigger id="reminder-day" data-testid="reminder-day-select">
                  <SelectValue placeholder="Select day" />
                </SelectTrigger>
                <SelectContent>
                  {DAYS_OF_WEEK.map((day) => (
                    <SelectItem key={day.value} value={day.value}>
                      {day.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="reminder-time">Reminder Time</Label>
              <Select
                value={reminderTime}
                onValueChange={handleTimeChange}
                disabled={isSaving}
              >
                <SelectTrigger id="reminder-time" data-testid="reminder-time-select">
                  <SelectValue placeholder="Select time" />
                </SelectTrigger>
                <SelectContent>
                  {REMINDER_TIMES.map((time) => (
                    <SelectItem key={time.value} value={time.value}>
                      {time.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        )}

        {error && (
          <p className="text-sm text-destructive" data-testid="notification-error">
            {error}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
