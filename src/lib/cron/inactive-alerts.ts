import { and, eq, sql } from "drizzle-orm";

import { db } from "@/db";
import { notifications } from "@/db/schema/notification";
import { users } from "@/db/schema/user";
import { weeklyAssessments } from "@/db/schema/weekly-assessment";

export interface InactiveAlertResult {
  alerts: number;
  skipped: number;
  errors: number;
}

/**
 * Detect users who have been inactive for 7+ days and alert the coach.
 *
 * A user is "inactive" if:
 * - They are active (status = 'active')
 * - Their most recent weekly assessment is older than 7 days
 *
 * Skips users who:
 * - Are not active (inactive or invited)
 * - Already have an inactive alert notification in the last 7 days (idempotent)
 */
export async function sendInactiveAlerts(
  now: Date = new Date(),
): Promise<InactiveAlertResult> {
  let alerts = 0;
  let skipped = 0;
  let errors = 0;

  const sevenDaysAgo = new Date(now);
  sevenDaysAgo.setUTCDate(sevenDaysAgo.getUTCDate() - 7);

  // Get all active users
  const activeUsers = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
    })
    .from(users)
    .where(eq(users.status, "active"));

  if (activeUsers.length === 0) {
    return { alerts: 0, skipped: 0, errors: 0 };
  }

  // Get admin users (coaches) to receive alerts
  const adminUsers = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.role, "admin"));

  if (adminUsers.length === 0) {
    console.warn("[cron:inactive-alerts] No admin users found to receive alerts");
    return { alerts: 0, skipped: activeUsers.length, errors: 0 };
  }

  // For each active user, check their most recent assessment
  for (const user of activeUsers) {
    try {
      // Get the most recent assessment for this user
      const [latestAssessment] = await db
        .select({ createdAt: weeklyAssessments.createdAt })
        .from(weeklyAssessments)
        .where(eq(weeklyAssessments.userId, user.id))
        .orderBy(sql`${weeklyAssessments.createdAt} DESC`)
        .limit(1);

      // If the user has never logged or last logged > 7 days ago
      const isInactive =
        !latestAssessment ||
        latestAssessment.createdAt < sevenDaysAgo;

      if (!isInactive) {
        skipped++;
        continue;
      }

      // Check if we already sent an inactive alert for this user in the last 7 days (idempotent)
      const [existingAlert] = await db
        .select({ id: notifications.id })
        .from(notifications)
        .where(
          and(
            eq(notifications.type, "alert"),
            eq(
              notifications.title,
              `Inactive user: ${user.name}`,
            ),
            sql`${notifications.createdAt} > ${sevenDaysAgo}`,
          ),
        )
        .limit(1);

      if (existingAlert) {
        skipped++;
        continue;
      }

      // Send alert to all admin users
      for (const admin of adminUsers) {
        await db.insert(notifications).values({
          userId: admin.id,
          type: "alert",
          title: `Inactive user: ${user.name}`,
          body: `${user.name} (${user.email}) has not logged any tracking data for 7+ days. Consider reaching out.`,
        });
      }
      alerts++;
    } catch (err) {
      console.error(
        `[cron:inactive-alerts] Failed to process user ${user.id}:`,
        err,
      );
      errors++;
    }
  }

  return { alerts, skipped, errors };
}
