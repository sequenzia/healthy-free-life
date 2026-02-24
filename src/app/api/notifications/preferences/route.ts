import { NextRequest, NextResponse } from "next/server";

import { auth } from "@/auth";
import {
  getNotificationPreferences,
  upsertNotificationPreferences,
} from "@/lib/notifications";

export async function GET(): Promise<NextResponse> {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const prefs = await getNotificationPreferences(session.user.id);

  if (!prefs) {
    return NextResponse.json({
      emailReminders: true,
      weeklyReminderDay: 1,
      weeklyReminderHour: 9,
      weeklyReminderMinute: 0,
      timezone: "America/New_York",
    });
  }

  return NextResponse.json({
    emailReminders: prefs.emailReminders,
    weeklyReminderDay: prefs.weeklyReminderDay,
    weeklyReminderHour: prefs.weeklyReminderHour,
    weeklyReminderMinute: prefs.weeklyReminderMinute,
    timezone: prefs.timezone,
  });
}

export async function PUT(request: NextRequest): Promise<NextResponse> {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json()) as Record<string, unknown>;

  const updates: {
    emailReminders?: boolean;
    weeklyReminderDay?: number;
    weeklyReminderHour?: number;
    weeklyReminderMinute?: number;
    timezone?: string;
  } = {};

  if (typeof body.emailReminders === "boolean") {
    updates.emailReminders = body.emailReminders;
  }

  if (typeof body.weeklyReminderDay === "number") {
    const day = body.weeklyReminderDay;
    if (day < 0 || day > 6 || !Number.isInteger(day)) {
      return NextResponse.json(
        { error: "weeklyReminderDay must be an integer between 0 and 6" },
        { status: 400 },
      );
    }
    updates.weeklyReminderDay = day;
  }

  if (typeof body.weeklyReminderHour === "number") {
    const hour = body.weeklyReminderHour;
    if (hour < 0 || hour > 23 || !Number.isInteger(hour)) {
      return NextResponse.json(
        { error: "weeklyReminderHour must be an integer between 0 and 23" },
        { status: 400 },
      );
    }
    updates.weeklyReminderHour = hour;
  }

  if (typeof body.weeklyReminderMinute === "number") {
    const minute = body.weeklyReminderMinute;
    if (minute < 0 || minute > 59 || !Number.isInteger(minute)) {
      return NextResponse.json(
        { error: "weeklyReminderMinute must be an integer between 0 and 59" },
        { status: 400 },
      );
    }
    updates.weeklyReminderMinute = minute;
  }

  if (typeof body.timezone === "string") {
    updates.timezone = body.timezone;
  }

  if (Object.keys(updates).length === 0) {
    return NextResponse.json(
      { error: "No valid fields provided" },
      { status: 400 },
    );
  }

  const prefs = await upsertNotificationPreferences(
    session.user.id,
    updates,
  );

  return NextResponse.json({
    emailReminders: prefs.emailReminders,
    weeklyReminderDay: prefs.weeklyReminderDay,
    weeklyReminderHour: prefs.weeklyReminderHour,
    weeklyReminderMinute: prefs.weeklyReminderMinute,
    timezone: prefs.timezone,
  });
}
