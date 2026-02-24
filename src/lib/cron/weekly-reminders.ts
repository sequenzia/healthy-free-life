import { and, eq, gt } from "drizzle-orm";

import { db } from "@/db";
import { notifications } from "@/db/schema/notification";
import { notificationPreferences } from "@/db/schema/notification-preferences";
import { users } from "@/db/schema/user";
import { weeklyAssessments } from "@/db/schema/weekly-assessment";

export interface WeeklyReminderResult {
  sent: number;
  skipped: number;
  errors: number;
}

/**
 * Get the start of the current ISO week (Monday at midnight UTC).
 */
export function getCurrentWeekStart(now: Date = new Date()): string {
  const d = new Date(now);
  const day = d.getUTCDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setUTCDate(d.getUTCDate() + diff);
  return d.toISOString().split("T")[0];
}

/**
 * Send weekly tracking reminders to active users who haven't logged
 * their assessment for the current week.
 *
 * Skips users who:
 * - Are not active
 * - Have already logged an assessment this week
 * - Have email reminders disabled
 * - Already received a reminder notification this week (idempotent)
 */
export async function sendWeeklyReminders(
  now: Date = new Date(),
): Promise<WeeklyReminderResult> {
  const currentWeek = getCurrentWeekStart(now);
  let sent = 0;
  let skipped = 0;
  let errors = 0;

  // Get active users
  const activeUsers = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
    })
    .from(users)
    .where(eq(users.status, "active"));

  if (activeUsers.length === 0) {
    return { sent: 0, skipped: 0, errors: 0 };
  }

  // Find users who already have an assessment this week
  const existingAssessments = await db
    .select({ userId: weeklyAssessments.userId })
    .from(weeklyAssessments)
    .where(
      and(
        eq(weeklyAssessments.weekOf, currentWeek),
      ),
    );

  const assessedUserIds = new Set(existingAssessments.map((a) => a.userId));

  // Find users who have email reminders disabled
  const disabledPrefs = await db
    .select({ userId: notificationPreferences.userId })
    .from(notificationPreferences)
    .where(eq(notificationPreferences.emailReminders, false));

  const disabledUserIds = new Set(disabledPrefs.map((p) => p.userId));

  // Find users who already received a reminder this week (idempotent)
  const weekStart = new Date(currentWeek + "T00:00:00Z");
  const existingReminders = await db
    .select({ userId: notifications.userId })
    .from(notifications)
    .where(
      and(
        eq(notifications.type, "reminder"),
        gt(notifications.createdAt, weekStart),
      ),
    );

  const remindedUserIds = new Set(existingReminders.map((r) => r.userId));

  // Filter to users who need reminders
  const usersToRemind = activeUsers.filter(
    (u) =>
      !assessedUserIds.has(u.id) &&
      !disabledUserIds.has(u.id) &&
      !remindedUserIds.has(u.id),
  );

  // Create reminder notifications
  for (const user of usersToRemind) {
    try {
      await db.insert(notifications).values({
        userId: user.id,
        type: "reminder",
        title: "Weekly Assessment Reminder",
        body: "Time to complete your weekly HEC assessment and body measurements. Consistent tracking is key to your progress!",
      });
      sent++;
    } catch (err) {
      console.error(
        `[cron:weekly-reminders] Failed to create reminder for user ${user.id}:`,
        err,
      );
      errors++;
    }
  }

  skipped = activeUsers.length - usersToRemind.length;

  return { sent, skipped, errors };
}
